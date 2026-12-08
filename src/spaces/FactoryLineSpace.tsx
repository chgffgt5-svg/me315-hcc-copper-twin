import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Columns2,
  Droplets,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FactoryScene3D, ZoomAction } from '../components/FactoryScene3D';
import { HydrostaticScene3D, HydroTestPhase } from '../components/HydrostaticScene3D';
import { TelemetryCharts } from '../components/TelemetryCharts';
import { computeHCCProcess, DEFAULT_INPUTS, evaluateHydrostaticTest, rpmForGfactor } from '../engine/physics';
import {
  CameraPreset,
  ComputedProcess,
  CycleStageId,
  HydrostaticTestResult,
  ProcessInputs,
} from '../engine/types';

export type HydroTubeMode = 'ref75' | 'comp40' | 'live';

interface FactoryLineSpaceProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  hydroPressureBar: number;
  onHydroPressureChange: (bar: number) => void;
  hydroTubeMode: HydroTubeMode;
  onHydroTubeModeChange: (mode: HydroTubeMode) => void;
  hydroResult: HydrostaticTestResult;
  onPatchInputs: (patch: Partial<ProcessInputs>) => void;
  onResetDefaults: () => void;
  onInspect: (key: string) => void;
}

const STAGES: {
  id: CycleStageId;
  num: string;
  label: string;
  desc: string;
  durationSec: number;
  inspectKey: string;
}[] = [
  { id: 'preheat', num: 'S1', label: 'Preheat', desc: 'Zircon 0.5 mm wash baked at 220 °C', durationSec: 4.5, inspectKey: 'stage_s1' },
  { id: 'spinup', num: 'S2', label: 'Spin-Up', desc: 'Mold accelerates to target RPM; launder enters', durationSec: 4.5, inspectKey: 'stage_s2' },
  { id: 'pour', num: 'S3', label: 'Pour', desc: 'De Lavaud launder retracts while pouring Cu', durationSec: 6.5, inspectKey: 'stage_s3' },
  { id: 'solidify', num: 'S4', label: 'Solidify', desc: 'OD → ID directional freeze + water spray jacket', durationSec: 7.5, inspectKey: 'stage_s4' },
  { id: 'extract', num: 'S5', label: 'Extract', desc: 'Spin-down + hydraulic push-out after 2.1% shrink', durationSec: 5.0, inspectKey: 'stage_s5' },
  { id: 'boring', num: 'S6', label: 'ID Bore', desc: 'CNC boring shaves 3.0 mm dross + 3D finished tube showcase', durationSec: 12.0, inspectKey: 'stage_s6' },
  { id: 'hydro', num: 'S7', label: 'Hydro Test', desc: 'ASTM B88 hydrostatic water pressure inspection', durationSec: 8.5, inspectKey: 'stage_s7' },
];

const TOUR_CAPTIONS = [
  '1/7 · S1 Preheat — 0.5 mm refractory zircon coating baked inside the AISI H13 steel mold at 220 °C',
  '2/7 · S2 Spin-Up — Mold accelerates on 4 drive rollers while the De Lavaud launder advances to the far end',
  '3/7 · S3 Pour — Translucent spinning mold & retracting launder distributing 1170 °C UNS C12200 copper',
  '4/7 · S4 Solidify (FLIR) — Directional OD → ID freezing driven by the 20-nozzle external water-spray jacket',
  '5/7 · S5 Extract — Mold brakes to rest and the hydraulic ram pushes out the solidified tube after 2.1% shrink',
  '6/7 · S6 ID Bore & 3D Showcase — CNC boring bar shaves inner 3.0 mm dross, then presents the finished tube',
  '7/7 · S7 Hydrostatic Test — Clamping, filling & pressurizing from 0 Bar per ASTM B88 Section 13',
];

export const FactoryLineSpace: React.FC<FactoryLineSpaceProps> = ({
  inputs,
  calc,
  hydroPressureBar,
  onHydroPressureChange,
  hydroTubeMode,
  onHydroTubeModeChange,
  hydroResult,
  onPatchInputs,
  onResetDefaults,
  onInspect,
}) => {
  const [stageIdx, setStageIdx] = useState<number>(2);
  const [stageProgress, setStageProgress] = useState<number>(0.55);
  const [playing, setPlaying] = useState<boolean>(true);
  const [frozen, setFrozen] = useState<boolean>(false);
  const [controlsOpen, setControlsOpen] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [flirMode, setFlirMode] = useState<boolean>(false);
  const [cutaway, setCutaway] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');

  const [zoomAction, setZoomAction] = useState<ZoomAction | null>(null);
  const triggerZoom = useCallback((dir: 1 | -1) => {
    setZoomAction((prev) => ({ dir, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  // Feature 1: Live Split-Screen Curtain (Golden 75 G Left vs Comparison Run Right — continuous run!)
  const [splitMode, setSplitMode] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [compRpm, setCompRpm] = useState<number>(() => Math.round(rpmForGfactor(40, DEFAULT_INPUTS.doFinMm + 2 * DEFAULT_INPUTS.allowOdMm)));
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  // Feature 3: 1-Click Cinematic Auto Demo Tour (starts at Stage 1 S1..S7 — stays active until Stop Tour is clicked!)
  const [tourStep, setTourStep] = useState<number | null>(null);

  // Feature 4: Automated S7 Hydrostatic Pressure Test Sequence (ALWAYS starts dry at 0 Bar until Run Test!)
  const [hydroTestRunning, setHydroTestRunning] = useState<boolean>(false);
  const [hydroTestPhase, setHydroTestPhase] = useState<HydroTestPhase>('idle');
  const [hydroFillFraction, setHydroFillFraction] = useState<number>(0);
  const [hydroLeakIntensity, setHydroLeakIntensity] = useState<number>(0);
  const hydroElapsedRef = useRef<number>(0);

  const currentStage = STAGES[stageIdx];
  const isHydroStage = currentStage.id === 'hydro';
  const isS6Showcase = currentStage.id === 'boring' && stageProgress >= 0.62 && !splitMode;

  // Golden Reference (permanently locked at 75 G / 1116 RPM) & Comparison Run (adjustable, defaults to 40 G ~815 RPM)
  const refInputs = useMemo<ProcessInputs>(() => ({ ...inputs, rpm: Math.round(rpmForGfactor(75, calc.doCastMm)), dSpoutMm: 22 }), [inputs, calc.doCastMm]);
  const refCalc = useMemo(() => computeHCCProcess(refInputs), [refInputs]);

  const compInputs = useMemo<ProcessInputs>(() => ({ ...inputs, rpm: compRpm }), [inputs, compRpm]);
  const compCalc = useMemo(() => computeHCCProcess(compInputs), [compInputs]);

  // Hydrostatic tube preview calculation (for status readout inside Hydro bar)
  const hydroTubeInputs = useMemo<ProcessInputs>(() => {
    if (hydroTubeMode === 'ref75') return refInputs;
    if (hydroTubeMode === 'comp40') return { ...inputs, rpm: Math.round(rpmForGfactor(40, calc.doCastMm)) };
    return inputs;
  }, [hydroTubeMode, refInputs, inputs, calc.doCastMm]);
  const hydroTubeCalc = useMemo(() => computeHCCProcess(hydroTubeInputs), [hydroTubeInputs]);
  const liveHydroEval = useMemo(
    () => evaluateHydrostaticTest(hydroTubeInputs, hydroTubeCalc, hydroPressureBar),
    [hydroTubeInputs, hydroTubeCalc, hydroPressureBar]
  );

  // Auto Demo Tour stops ONLY when its own Stop Tour / X button is clicked
  const stopAutoTour = useCallback(() => {
    setTourStep(null);
  }, []);

  // Reset S7 Hydrostatic Station cleanly to pre-test 0 Bar dry state whenever entering S7 manually
  const resetHydroPreTest = useCallback(() => {
    hydroElapsedRef.current = 0;
    setHydroTestRunning(false);
    setHydroTestPhase('idle');
    setHydroFillFraction(0);
    setHydroLeakIntensity(0);
    onHydroPressureChange(0);
  }, [onHydroPressureChange]);

  const startHydroTest = useCallback(() => {
    setFrozen(false);
    hydroElapsedRef.current = 0;
    onHydroPressureChange(0);
    setHydroFillFraction(0);
    setHydroLeakIntensity(0);
    setHydroTestPhase('clamping');
    setHydroTestRunning(true);
  }, [onHydroPressureChange]);

  // Automated S7 Hydrostatic Test choreography (~8.4s): Clamping -> Filling -> Pressurizing -> Hold / Progressive Leak
  useEffect(() => {
    if (!hydroTestRunning || !isHydroStage || frozen) return;
    let raf = 0;
    let prev = performance.now();
    let leakStartT: number | null = null;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      hydroElapsedRef.current += dt;
      const t = hydroElapsedRef.current;

      if (t < 1.2) {
        // Phase 1: Hydraulic end-caps clamp & seal onto copper tube ends
        setHydroTestPhase('clamping');
        setHydroFillFraction(0);
        setHydroLeakIntensity(0);
        onHydroPressureChange(0);
      } else if (t < 2.8) {
        // Phase 2: Water fills the bore visibly from left manifold to right cap
        const f = Math.min(1, (t - 1.2) / 1.6);
        setHydroTestPhase('filling');
        setHydroFillFraction(f);
        setHydroLeakIntensity(0);
        onHydroPressureChange(Math.round(f * 2));
      } else if (t < 6.0) {
        // Phase 3: Pressurize smoothly 2 -> 30 Bar while camera focuses on the 0-50 Bar gauge
        const k = Math.min(1, (t - 2.8) / 3.2);
        const bar = Math.round(2 + k * 28);
        setHydroFillFraction(1);
        onHydroPressureChange(bar);
        const evalNow = evaluateHydrostaticTest(hydroTubeInputs, hydroTubeCalc, bar);
        if (evalNow.leaking) {
          if (leakStartT === null) leakStartT = t;
          setHydroTestPhase('leaking');
          setHydroLeakIntensity(Math.min(1, (t - leakStartT) / 1.6));
        } else {
          setHydroTestPhase('pressurizing');
          setHydroLeakIntensity(0);
        }
      } else if (t < 8.4) {
        // Phase 4: Hold at 30 Bar (PASS) or sustain full progressive water leak arcs (FAIL)
        setHydroFillFraction(1);
        onHydroPressureChange(30);
        const evalNow = evaluateHydrostaticTest(hydroTubeInputs, hydroTubeCalc, 30);
        if (evalNow.leaking) {
          if (leakStartT === null) leakStartT = t;
          setHydroTestPhase('leaking');
          setHydroLeakIntensity(Math.min(1, (t - leakStartT) / 1.6));
        } else {
          setHydroTestPhase('holding');
          setHydroLeakIntensity(0);
        }
      } else {
        setHydroTestRunning(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hydroTestRunning, isHydroStage, frozen, hydroTubeInputs, hydroTubeCalc, onHydroPressureChange]);

  // Smooth leak intensity ramp when user drags pressure slider manually into leak zone
  useEffect(() => {
    if (hydroTestRunning || !isHydroStage) return;
    if (!liveHydroEval.leaking) {
      setHydroLeakIntensity(0);
      setHydroTestPhase(hydroPressureBar > 0 ? 'holding' : 'idle');
      setHydroFillFraction(hydroPressureBar > 0 ? 1 : 0);
      return;
    }
    setHydroTestPhase('leaking');
    setHydroFillFraction(1);
    let raf = 0;
    let prev = performance.now();
    const ramp = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      setHydroLeakIntensity((cur) => {
        if (cur >= 1) return 1;
        raf = requestAnimationFrame(ramp);
        return Math.min(1, cur + dt / 1.4);
      });
    };
    raf = requestAnimationFrame(ramp);
    return () => cancelAnimationFrame(raf);
  }, [hydroTestRunning, isHydroStage, liveHydroEval.leaking, hydroPressureBar]);

  // Main cycle animation tick (auto-cycles S1..S6; when Auto Tour is active, advances tourStep cleanly 0..5 -> 6!)
  useEffect(() => {
    if (!playing || frozen || isHydroStage) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.06, (now - prev) / 1000);
      prev = now;
      setStageProgress((p) => {
        const next = p + (dt * speed) / STAGES[stageIdx].durationSec;
        if (next >= 1) {
          if (tourStep !== null) {
            setTourStep((t) => (t === null ? null : (t + 1) % 7));
          } else {
            // Cycle through S1..S6 seamlessly (keep S7 interactive on demand)
            setStageIdx((s) => (s + 1) % 6);
          }
          return 0;
        }
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, frozen, speed, stageIdx, isHydroStage, tourStep]);

  // Auto Demo Tour 7-stage full factory choreography — ALWAYS starts from S1 Preheat!
  useEffect(() => {
    if (tourStep === null) return;
    setSplitMode(false);
    setStageIdx(tourStep);
    setStageProgress(0);

    if (tourStep === 0) {
      // S1 Preheat
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 1) {
      // S2 Spin-Up
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 2) {
      // S3 Pour (translucent mold + front-side pour camera)
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 3) {
      // S4 Solidify + Cooling Jacket (FLIR)
      setFlirMode(true);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 4) {
      // S5 Extract
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 5) {
      // S6 CNC Boring Bar + Post-Boring 3D Product Showcase Reveal
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 6) {
      // S7 Hydrostatic Pressure Test Station — starts from 0 Bar and runs animated sequence!
      setFlirMode(false);
      startHydroTest();
      const timer = window.setTimeout(() => {
        setTourStep((prev) => (prev === 6 ? 0 : prev));
      }, 9200);
      return () => window.clearTimeout(timer);
    }
  }, [tourStep, startHydroTest]);

  const toggleSplitMode = () => {
    setSplitMode((prev) => {
      const next = !prev;
      if (next) {
        // Default right side to 40 G Low (~815 RPM) running continuously so final defective casting is clearly visible!
        setCompRpm(Math.round(rpmForGfactor(40, calc.doCastMm)));
        setSplitPercent(50);
        if (isHydroStage || stageIdx < 2) {
          setStageIdx(2);
          setStageProgress(0.2);
        }
        setPlaying(true);
        setFrozen(false);
        setCutaway(true);
      }
      return next;
    });
  };

  // Draggable vertical curtain pointer events (desktop mouse + mobile touch)
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = heroStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    setSplitPercent(Math.max(4, Math.min(96, pct)));
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingSplitRef.current) return;
      updateSplitFromClientX(e.clientX);
    };
    const onUp = () => {
      draggingSplitRef.current = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [updateSplitFromClientX]);

  const jumpStage = (idx: number) => {
    if (idx === 6) {
      setSplitMode(false);
      resetHydroPreTest();
    } else {
      setHydroTestRunning(false);
    }
    setStageIdx(idx);
    setStageProgress(idx === 2 || idx === 3 ? 0.25 : 0.05);
  };

  const activeDefectAlarm = isHydroStage
    ? liveHydroEval.leaking
      ? {
          key: 'hydro_test',
          text:
            liveHydroEval.status === 'FAIL_POROSITY'
              ? `FAIL — Porosity Leakage (${liveHydroEval.effectiveBar.toFixed(1)} Bar held)`
              : `FAIL — Crack Leak (${liveHydroEval.effectiveBar.toFixed(1)} Bar held)`,
        }
      : null
    : calc.defects.raining
      ? { key: 'defect_raining', text: `Raining Defect · GF_ID ${calc.gfId.toFixed(1)} G < 60 G` }
      : calc.defects.hotTearing
        ? { key: 'defect_tearing', text: `Hot Tearing · GF_OD ${calc.gfOd.toFixed(1)} G > 100 G` }
        : calc.defects.coldShut
          ? { key: 'defect_coldshut', text: `Cold Shut · t_pour ${calc.tPourS.toFixed(1)}s ≥ T_s ${calc.tSolidS.toFixed(1)}s` }
          : null;

  const stageDurationLabel = (i: number) => {
    if (i === 0) return `${calc.cycle.preheatCoatS.toFixed(0)}s`;
    if (i === 1) return `${calc.cycle.spinUpS.toFixed(0)}s`;
    if (i === 2) return `${calc.tPourS.toFixed(1)}s`;
    if (i === 3) return `${calc.tSolidS.toFixed(1)}s`;
    if (i === 4) return `${calc.cycle.extractS.toFixed(0)}s`;
    if (i === 5) return `${calc.cycle.boringS.toFixed(0)}s`;
    return `${hydroPressureBar} Bar`;
  };

  return (
    <section aria-label="Live HCC Factory Line" className="deck-stack">
      {/* HERO 3D CANVAS WITH FLOATING FROSTED-GLASS HUD & DOCK */}
      <div className="hero-mobile-wrap">
        <div className="hero-stage" ref={heroStageRef}>
          {isHydroStage ? (
            <HydrostaticScene3D
              calc={hydroTubeCalc}
              hydroResult={liveHydroEval}
              frozen={frozen}
              testRunning={hydroTestRunning}
              testPhase={hydroTestPhase}
              fillFraction={hydroFillFraction}
              leakIntensity={hydroLeakIntensity}
              zoomAction={zoomAction}
              onInspectPart={onInspect}
            />
          ) : (
            <FactoryScene3D
              inputs={inputs}
              calc={calc}
              stage={currentStage.id}
              stageProgress={stageProgress}
              playing={playing}
              frozen={frozen}
              flirMode={flirMode}
              cutaway={cutaway}
              cameraPreset={cameraPreset}
              splitMode={splitMode}
              splitPercent={splitPercent}
              refInputs={refInputs}
              refCalc={refCalc}
              compInputs={compInputs}
              compCalc={compCalc}
              tourStep={tourStep}
              zoomAction={zoomAction}
              onInspectPart={onInspect}
            />
          )}

          {/* Feature 1: Draggable Split-Screen Curtain Overlay */}
          {splitMode && !isHydroStage && (
            <div className="split-curtain-overlay">
              <div className="split-label-left" data-inspect="split_curtain">
                Golden Reference · 75.0 G ({Math.round(refInputs.rpm)} RPM) · Dense
              </div>
              <div className="split-label-right" data-inspect="split_curtain">
                Comparison · {compCalc.gfOd.toFixed(1)} G ({Math.round(compInputs.rpm)} RPM) ·{' '}
                {compCalc.defects.raining ? 'RAINING' : compCalc.defects.hotTearing ? 'HOT TEAR' : 'NOMINAL'}
              </div>
              <div
                className="split-curtain-line"
                style={{ left: `${splitPercent}%` }}
                data-inspect="split_curtain"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  draggingSplitRef.current = true;
                  updateSplitFromClientX(e.clientX);
                }}
                role="slider"
                aria-label="Split-screen comparison curtain position"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPercent)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(4, p - 5));
                  if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(96, p + 5));
                }}
              >
                <div className="split-curtain-handle">⇄</div>
              </div>
            </div>
          )}

          {/* Feature 3: Cinematic Auto Tour Caption */}
          {tourStep !== null && (
            <div className="tour-caption-pill" data-inspect="auto_tour">
              <Sparkles size={14} color="var(--copper-bright)" />
              <span>{TOUR_CAPTIONS[tourStep]}</span>
              <button
                className="btn-icon"
                style={{ width: 24, height: 24, minHeight: 24, border: 'none' }}
                onClick={stopAutoTour}
                aria-label="Stop Auto Demo Tour"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* Top Floating Glass HUD */}
          <div className="hud-top" onPointerDown={(e) => e.stopPropagation()}>
            <div className="hud-group">
              <div className="glass-pill mono" data-inspect={currentStage.inspectKey}>
                <span style={{ color: 'var(--copper-bright)', fontWeight: 700 }}>{currentStage.num}</span>
                <span>{currentStage.label}</span>
                <span style={{ opacity: 0.45 }}>·</span>
                {isHydroStage ? (
                  <span>
                    {liveHydroEval.effectiveBar.toFixed(1)} Bar ({liveHydroEval.status === 'PASS' ? 'PASS' : 'LEAK'})
                  </span>
                ) : (
                  <>
                    <span>{Math.round(inputs.rpm)} RPM</span>
                    <span style={{ opacity: 0.45 }}>·</span>
                    <span>{calc.gfOd.toFixed(1)} G</span>
                  </>
                )}
              </div>
              {activeDefectAlarm && (
                <button
                  className="glass-alarm"
                  data-inspect={activeDefectAlarm.key}
                  onClick={() => onInspect(activeDefectAlarm.key)}
                  title="Inspect defect physics & remedy"
                >
                  <AlertTriangle size={13} /> {activeDefectAlarm.text}
                </button>
              )}
            </div>

            <div className="hud-group">
              {isS6Showcase && (
                <button
                  className={`glass-btn ${cutaway ? 'active' : ''}`}
                  data-inspect="cutaway_view"
                  onClick={() => setCutaway((c) => !c)}
                  title="Toggle finished tube showcase between Full 360° Solid and Cutaway Interior view"
                >
                  <Scissors size={13} /> {cutaway ? 'Interior Cut' : 'Full Tube'}
                </button>
              )}

              <button
                className={`glass-btn ${tourStep !== null ? 'active' : ''}`}
                data-inspect="auto_tour"
                onClick={() => {
                  setFrozen(false);
                  setTourStep((t) => (t === null ? 0 : null));
                }}
                title="1-Click Cinematic Auto Demo Tour (stays active until clicked again)"
              >
                <Sparkles size={13} /> {tourStep !== null ? 'Stop Tour' : 'Auto Tour'}
              </button>

              <button
                className={`glass-btn ${controlsOpen ? 'active' : ''}`}
                data-inspect="camera_preset"
                onClick={() => setControlsOpen((o) => !o)}
                title="Open unified 3D view, camera, comparison & defect controls"
              >
                <SlidersHorizontal size={13} /> Controls
              </button>
            </div>
          </div>

          {/* Unified Floating Controls Panel (Decluttered View, Camera & Scenario Hub) */}
          {controlsOpen && (
            <div className="controls-popover" onPointerDown={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="eyebrow" style={{ color: 'var(--copper-bright)' }}>3D View &amp; Scenario Controls</span>
                <button
                  className="btn-icon"
                  style={{ width: 24, height: 24, minHeight: 24 }}
                  onClick={() => setControlsOpen(false)}
                  aria-label="Close Controls panel"
                >
                  <X size={13} />
                </button>
              </div>

              {!isHydroStage && (
                <>
                  <div className="controls-popover-section">
                    <span className="eyebrow">Visual Modes</span>
                    <div className="controls-popover-row">
                      <button
                        className={`glass-btn ${splitMode ? 'active' : ''}`}
                        data-inspect="split_curtain"
                        onClick={() => {
                          toggleSplitMode();
                          setControlsOpen(false);
                        }}
                      >
                        <Columns2 size={13} /> Split-Screen
                      </button>
                      <button
                        className={`glass-btn ${flirMode ? 'active' : ''}`}
                        data-inspect="flir_mode"
                        onClick={() => setFlirMode((f) => !f)}
                      >
                        <Flame size={13} /> FLIR Thermal
                      </button>
                      <button
                        className={`glass-btn ${cutaway ? 'active' : ''}`}
                        data-inspect="cutaway_view"
                        onClick={() => setCutaway((c) => !c)}
                      >
                        <Scissors size={13} /> Cutaway
                      </button>
                    </div>
                  </div>

                  <div className="controls-popover-section">
                    <span className="eyebrow">Camera Viewpoint</span>
                    <div className="controls-popover-row" data-inspect="camera_preset">
                      {(
                        [
                          ['iso', 'Isometric'],
                          ['cutaway', 'Side Cut'],
                          ['bore', 'Bore Front'],
                          ['launder', 'Launder'],
                        ] as [CameraPreset, string][]
                      ).map(([id, lbl]) => (
                        <button
                          key={id}
                          className={`glass-btn ${cameraPreset === id ? 'active' : ''}`}
                          onClick={() => setCameraPreset(id)}
                        >
                          <Camera size={12} /> {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="controls-popover-section">
                <span className="eyebrow">Camera Zoom (Always Free)</span>
                <div className="controls-popover-row">
                  <button
                    className="glass-btn"
                    data-inspect="camera_preset"
                    onClick={() => triggerZoom(1)}
                    title="Zoom closer into the 3D scene (works during Auto Tour & Freeze)"
                  >
                    <ZoomIn size={13} /> Zoom In (+)
                  </button>
                  <button
                    className="glass-btn"
                    data-inspect="camera_preset"
                    onClick={() => triggerZoom(-1)}
                    title="Zoom further out from the 3D scene (works during Auto Tour & Freeze)"
                  >
                    <ZoomOut size={13} /> Zoom Out (−)
                  </button>
                </div>
              </div>

              <div className="controls-popover-section">
                <span className="eyebrow">Quick Defect &amp; Station Demos</span>
                <div className="controls-popover-row">
                  <button
                    className={`glass-btn ${calc.defects.raining ? 'active' : ''}`}
                    data-inspect="defect_raining"
                    onClick={() => {
                      setFrozen(false);
                      setSplitMode(false);
                      onPatchInputs({ rpm: 815, dSpoutMm: 22 });
                      setStageIdx(2);
                      setStageProgress(0.62);
                      setCutaway(true);
                      setControlsOpen(false);
                    }}
                  >
                    Raining (40 G)
                  </button>
                  <button
                    className={`glass-btn ${calc.defects.hotTearing ? 'active' : ''}`}
                    data-inspect="defect_tearing"
                    onClick={() => {
                      setFrozen(false);
                      setSplitMode(false);
                      onPatchInputs({ rpm: 1440, dSpoutMm: 22 });
                      setStageIdx(3);
                      setStageProgress(0.55);
                      setCutaway(true);
                      setControlsOpen(false);
                    }}
                  >
                    Hot Tear (1440)
                  </button>
                  <button
                    className={`glass-btn ${calc.defects.coldShut ? 'active' : ''}`}
                    data-inspect="defect_coldshut"
                    onClick={() => {
                      setFrozen(false);
                      setSplitMode(false);
                      onPatchInputs({ rpm: 1116, dSpoutMm: 10 });
                      setStageIdx(2);
                      setStageProgress(0.8);
                      setFlirMode(true);
                      setCutaway(true);
                      setControlsOpen(false);
                    }}
                  >
                    Cold Shut (Ø10)
                  </button>
                  <button
                    className="glass-btn"
                    data-inspect="stage_s6"
                    onClick={() => {
                      setFrozen(false);
                      setSplitMode(false);
                      onResetDefaults();
                      setStageIdx(5);
                      setStageProgress(0.45);
                      setCutaway(true);
                      setControlsOpen(false);
                    }}
                  >
                    S6 Boring
                  </button>
                  <button
                    className={`glass-btn ${isHydroStage ? 'active' : ''}`}
                    data-inspect="hydro_test"
                    onClick={() => {
                      setFrozen(false);
                      setSplitMode(false);
                      resetHydroPreTest();
                      setStageIdx(6);
                      setControlsOpen(false);
                    }}
                  >
                    <Gauge size={12} /> S7 Hydro Test
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Floating Glass Playback & 7-Stage Stepper Dock */}
        <div className="hud-bottom-dock">
          {flirMode && !isHydroStage && (
            <div className="flir-pill" data-inspect="flir_mode">
              <span>200°C</span>
              <div className="flir-bar" />
              <span>{inputs.tPourC}°C</span>
            </div>
          )}

          <div className="dock-bar">
            <div className="dock-transport">
              <button
                className="btn-primary btn-sm"
                data-inspect="stage_s3"
                onClick={() => {
                  setFrozen(false);
                  if (isHydroStage) setStageIdx(2);
                  setPlaying((p) => !p);
                }}
              >
                {playing && !frozen && !isHydroStage ? <Pause size={13} /> : <Play size={13} />}
                {playing && !frozen && !isHydroStage ? 'Pause' : 'Play'}
              </button>
              <button
                className={`glass-btn ${frozen ? 'active' : ''}`}
                data-inspect="cutaway_view"
                onClick={() => setFrozen((f) => !f)}
                title="Full Freeze — stop all machine motion so you can zoom and inspect inside freely"
              >
                <Snowflake size={13} /> {frozen ? 'Frozen' : 'Freeze'}
              </button>
              <button
                className="glass-btn"
                data-inspect="stage_s1"
                onClick={() => {
                  setFrozen(false);
                  setSplitMode(false);
                  setStageIdx(0);
                  setStageProgress(0);
                  setPlaying(true);
                }}
                aria-label="Restart cycle"
                title="Restart full casting cycle"
              >
                <RotateCcw size={13} />
              </button>
              <select
                aria-label="Simulation speed"
                className="dock-select mono"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1.0×</option>
                <option value={2}>2.0×</option>
              </select>
            </div>

            <div className="dock-stages" role="group" aria-label="Production stages">
              {STAGES.map((st, i) => (
                <button
                  key={st.id}
                  className={`stage-step ${stageIdx === i ? 'active' : ''}`}
                  data-inspect={st.inspectKey}
                  onClick={() => jumpStage(i)}
                  title={st.desc}
                >
                  <span className="mono">{st.num}</span>
                  <span>{st.label}</span>
                  <span className="step-t">{stageDurationLabel(i)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CONTEXTUAL FEATURE BAR 1: SPLIT-SCREEN COMPARISON CURTAIN CONTROLS */}
      {splitMode && !isHydroStage && (
        <div className="feature-subbar" data-inspect="split_curtain">
          <div style={{ minWidth: '220px', flex: '1 1 260px' }}>
            <div className="eyebrow">Live Split-Screen Comparison · Right Half Controls</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
              <strong style={{ fontSize: '0.88rem' }}>Comparison Speed (Right Side)</strong>
              <span className="mono" style={{ fontSize: '0.84rem', color: compCalc.hasCriticalDefect ? 'var(--bad)' : 'var(--good)' }}>
                {Math.round(compRpm)} RPM · {compCalc.gfOd.toFixed(1)} G (ID {compCalc.gfId.toFixed(1)} G)
              </span>
            </div>
            <input
              type="range"
              className="rpm-slider"
              min={550}
              max={1600}
              step={5}
              value={compRpm}
              aria-label="Split-screen comparison RPM"
              onChange={(e) => setCompRpm(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
            <button
              className={`btn-sm ${Math.abs(compCalc.gfOd - 40) < 3 ? 'btn-danger' : 'btn-subtle'}`}
              onClick={() => setCompRpm(Math.round(rpmForGfactor(40, calc.doCastMm)))}
            >
              40 G Low (Raining)
            </button>
            <button
              className="btn-sm btn-subtle"
              onClick={() => setCompRpm(Math.round(inputs.rpm))}
            >
              Live Run RPM ({Math.round(inputs.rpm)})
            </button>
            <button
              className={`btn-sm ${compCalc.gfOd >= 120 ? 'btn-danger' : 'btn-subtle'}`}
              onClick={() => setCompRpm(Math.round(rpmForGfactor(130, calc.doCastMm)))}
            >
              130 G High (Hot Tear)
            </button>
            <button className="btn-sm" onClick={() => setSplitMode(false)}>
              Exit Split
            </button>
          </div>
        </div>
      )}

      {/* CONTEXTUAL FEATURE BAR 2: STAGE 7 HYDROSTATIC PRESSURE TEST STATION CONTROLS */}
      {isHydroStage && (
        <div className="feature-subbar" data-inspect="hydro_test">
          <div style={{ flex: '1 1 320px', minWidth: '240px' }} data-inspect="hydro_pressure">
            <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Gauge size={13} /> ASTM B88 Section 13 · Hydrostatic Water Pressure Test
              </span>
              {hydroTestRunning && (
                <span className="mono" style={{ color: 'var(--copper-bright)', fontWeight: 700 }}>
                  · PHASE: {hydroTestPhase.toUpperCase()}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '0.25rem', gap: '0.5rem' }}>
              <strong style={{ fontSize: '0.92rem' }}>
                Applied: <span className="mono">{hydroPressureBar.toFixed(0)} Bar</span> · Held:{' '}
                <span className="mono" style={{ color: liveHydroEval.leaking ? 'var(--bad)' : 'var(--good)' }}>
                  {liveHydroEval.effectiveBar.toFixed(1)} Bar
                </span>
              </strong>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-dim)' }}>
                σ_hoop = {liveHydroEval.hoopStressMpa.toFixed(1)} MPa · ASTM Proof 25 Bar
              </span>
            </div>
            <input
              type="range"
              className="rpm-slider"
              min={0}
              max={50}
              step={1}
              value={hydroPressureBar}
              aria-label="Hydrostatic test pressure in Bar"
              onChange={(e) => {
                setHydroTestRunning(false);
                onHydroPressureChange(Number(e.target.value));
              }}
            />
            <div className="slider-scale">
              <span>0 Bar</span>
              <span style={{ color: 'var(--warn)' }}>11 Bar (40G Leak)</span>
              <span style={{ color: 'var(--copper-bright)' }}>25 Bar (ASTM Proof)</span>
              <span>50 Bar</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem' }}>
              <button
                className={`btn-sm ${hydroTestRunning ? 'btn-active' : 'btn-primary'}`}
                data-inspect="hydro_test"
                onClick={() => {
                  if (hydroTestRunning) {
                    setHydroTestRunning(false);
                  } else {
                    startHydroTest();
                  }
                }}
                title="Run automated Clamping → Water Filling → Pressurizing (0→30 Bar) → Gauge & Leak inspection sequence"
              >
                {hydroTestRunning ? <Pause size={13} /> : <Play size={13} />}
                {hydroTestRunning ? 'Stop Test' : 'Run Test'}
              </button>
              <button
                className={`btn-sm ${hydroTubeMode === 'ref75' ? 'btn-active' : 'btn-subtle'}`}
                onClick={() => {
                  onHydroTubeModeChange('ref75');
                  if (!hydroTestRunning) resetHydroPreTest();
                }}
              >
                Reference Tube (75 G)
              </button>
              <button
                className={`btn-sm ${hydroTubeMode === 'comp40' ? 'btn-danger' : 'btn-subtle'}`}
                onClick={() => {
                  onHydroTubeModeChange('comp40');
                  if (!hydroTestRunning) resetHydroPreTest();
                }}
              >
                Comparison Tube (40 G Low)
              </button>
              <button
                className={`btn-sm ${hydroTubeMode === 'live' ? 'btn-primary' : 'btn-subtle'}`}
                onClick={() => {
                  onHydroTubeModeChange('live');
                  if (!hydroTestRunning) resetHydroPreTest();
                }}
              >
                Sync Live Run ({calc.gfOd.toFixed(0)} G)
              </button>
            </div>

            <div
              className={`status-pill ${hydroResult.status === 'PASS' ? 'ok' : 'bad'}`}
              style={{ fontSize: '0.74rem' }}
            >
              {hydroResult.status === 'PASS' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
              {hydroResult.status === 'PASS'
                ? 'PASS — Zero Wall Seepage'
                : hydroResult.status === 'FAIL_POROSITY'
                  ? 'FAIL — Porosity Leakage'
                  : 'FAIL — Longitudinal Crack Leak'}
            </div>
          </div>
        </div>
      )}

      {/* BAND A: LIVE RPM + COOLING JACKET CONTROLS & TELEMETRY / CHARTS */}
      <div className="split-wide">
        <div className="deck-stack">
          {/* Precision Live G-Factor + Water-Spray Cooling Jacket Control */}
          <div className="surface-card">
            <div data-inspect="rpm">
              <div className="surface-head" style={{ marginBottom: '0.6rem' }}>
                <div>
                  <div className="eyebrow">Centrifugal Dynamics · Groover Eq. 11.3</div>
                  <h3 style={{ marginTop: '0.2rem' }}>Live Mold Speed &amp; Defect Simulator</h3>
                </div>
                <button className="btn-sm" data-inspect="rpm" onClick={onResetDefaults}>
                  <RotateCcw size={13} /> Optimal 75 G
                </button>
              </div>

              <div className="rpm-control-row">
                <div className="rpm-readout">
                  {Math.round(inputs.rpm)}{' '}
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 500 }}>RPM</span>
                </div>
                <button className="btn-sm mono" data-inspect="rpm" onClick={() => onInspect('rpm')}>
                  OD {calc.gfOd.toFixed(1)} G · ID {calc.gfId.toFixed(1)} G <ArrowUpRight size={13} />
                </button>
              </div>

              <input
                type="range"
                className="rpm-slider"
                min={550}
                max={1600}
                step={5}
                value={inputs.rpm}
                aria-label="Mold rotational speed RPM"
                onChange={(e) => onPatchInputs({ rpm: Number(e.target.value) })}
              />
              <div className="slider-scale">
                <span>550 · Raining</span>
                <span>1116 · Optimal 75G</span>
                <span>1600 · Hot Tear</span>
              </div>
            </div>

            {/* Feature 4: 3D Water-Spray Cooling Jacket Flow Rate Slider */}
            <div
              data-inspect="cooling_jacket"
              style={{ marginTop: '0.95rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Droplets size={14} color="var(--info)" /> Cooling Water Jacket Flow
                </span>
                <button className="btn-sm mono" data-inspect="cooling_jacket" onClick={() => onInspect('cooling_jacket')}>
                  {calc.coolingWaterFlowLpm.toFixed(0)} L/min · {calc.radialHeatFluxKwM2.toFixed(0)} kW/m² · T_s {calc.tSolidS.toFixed(1)}s
                </button>
              </div>
              <input
                type="range"
                className="rpm-slider"
                min={10}
                max={120}
                step={5}
                value={inputs.coolingWaterFlowLpm ?? 45}
                aria-label="Cooling Water Flow L/min"
                onChange={(e) => onPatchInputs({ coolingWaterFlowLpm: Number(e.target.value) })}
              />
              <div className="slider-scale">
                <span>10 L/min (Slow Freeze)</span>
                <span>45 L/min (Nominal)</span>
                <span>120 L/min (Rapid Quench)</span>
              </div>
            </div>
          </div>

          {/* Core Process Telemetry — Clean Hairline Architectural 2x2 Strip */}
          <div className="metric-strip cols-2">
            <button
              className={`metric-cell ${calc.defects.raining ? 'fault' : ''}`}
              data-inspect="gf_id"
              onClick={() => onInspect('gf_id')}
            >
              <span className="metric-k">
                <span>Inner Bore G-Factor</span>
                <span className={`status-dot-sm ${calc.defects.raining ? 'bad' : 'ok'}`} />
              </span>
              <span className="metric-v">{calc.gfId.toFixed(1)} G</span>
              <span className="metric-sub">Free-surface limit ≥ 60 G (Groover)</span>
            </button>

            <button
              className={`metric-cell ${calc.defects.coldShut ? 'fault' : ''}`}
              data-inspect="t_solid"
              onClick={() => onInspect('t_solid')}
            >
              <span className="metric-k">
                <span>Solidification T_s</span>
                <span className={`status-dot-sm ${calc.defects.coldShut ? 'bad' : 'ok'}`} />
              </span>
              <span className="metric-v">{calc.tSolidS.toFixed(1)} s</span>
              <span className="metric-sub">
                Fill {calc.tPourS.toFixed(1)} s · Margin {calc.safetyFactorFill.toFixed(2)}×
              </span>
            </button>

            <button className="metric-cell" data-inspect="t_pour_temp" onClick={() => onInspect('t_pour_temp')}>
              <span className="metric-k">
                <span>Pour Temperature</span>
                <ArrowUpRight size={13} opacity={0.45} />
              </span>
              <span className="metric-v">{inputs.tPourC} °C</span>
              <span className="metric-sub">Superheat +{calc.superheatC.toFixed(0)} °C (ASM 60–100 °C)</span>
            </button>

            <button className="metric-cell" data-inspect="mass_pour" onClick={() => onInspect('mass_pour')}>
              <span className="metric-k">
                <span>Metered Charge Mass</span>
                <ArrowUpRight size={13} opacity={0.45} />
              </span>
              <span className="metric-v">{calc.mPourKg.toFixed(2)} kg</span>
              <span className="metric-sub">{(calc.vLiqReqCm3 / 1000).toFixed(2)} L liquid Cu (+3% reserve)</span>
            </button>
          </div>
        </div>

        {/* Right: Calm G-Factor Window & Directional Cooling Curve */}
        <TelemetryCharts inputs={inputs} calc={calc} onInspect={onInspect} />
      </div>

      {/* BAND B: FULL-WIDTH ARCHITECTURAL SHIFT ECONOMICS & OEE STRIP */}
      <div>
        <div className="surface-head" style={{ marginBottom: '0.55rem', padding: '0 0.15rem' }}>
          <span className="eyebrow">Shift Economics, Metal Yield &amp; Live OEE</span>
          <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-dim)' }}>
            Cycle {calc.cycle.totalCycleS.toFixed(0)} s · {calc.cycle.tubesPerHour.toFixed(1)} tubes/hr
          </span>
        </div>
        <div className="metric-strip economics-strip">
          <button className="metric-cell" data-inspect="yield" onClick={() => onInspect('yield')}>
            <span className="metric-k">
              <span>As-Cast Metal Yield</span>
              <span className="status-dot-sm ok" />
            </span>
            <span className="metric-v">{calc.economics.asCastYieldPct.toFixed(1)}%</span>
            <span className="metric-sub">Coreless &amp; gating-free vs ~55% sand</span>
          </button>

          <button className="metric-cell" data-inspect="yield" onClick={() => onInspect('yield')}>
            <span className="metric-k">
              <span>Net Machined Yield</span>
              <ArrowUpRight size={13} opacity={0.45} />
            </span>
            <span className="metric-v">{calc.economics.netMachinedYieldPct.toFixed(1)}%</span>
            <span className="metric-sub">{calc.economics.swarfMassKg.toFixed(2)} kg clean Cu swarf remelted</span>
          </button>

          <button className="metric-cell" data-inspect="energy" onClick={() => onInspect('energy')}>
            <span className="metric-k">
              <span>Melting Energy</span>
              <ArrowUpRight size={13} opacity={0.45} />
            </span>
            <span className="metric-v">{calc.economics.meltEnergyActualKwhPerKg.toFixed(3)} kWh/kg</span>
            <span className="metric-sub">{calc.economics.energyPerTubeKwh.toFixed(2)} kWh/tube (Groover Eq. 10.1)</span>
          </button>

          <button
            className={`metric-cell ${calc.hasCriticalDefect ? 'fault' : ''}`}
            data-inspect="oee"
            onClick={() => onInspect('oee')}
          >
            <span className="metric-k">
              <span>Live Factory OEE</span>
              <span className={`status-dot-sm ${calc.hasCriticalDefect ? 'bad' : calc.suitable ? 'ok' : 'warn'}`} />
            </span>
            <span className="metric-v">{calc.economics.oeePct.toFixed(1)}%</span>
            <span className="metric-sub">
              A {calc.economics.availabilityPct.toFixed(0)}% · P {calc.economics.performancePct.toFixed(0)}% · Q{' '}
              {calc.economics.qualityPct.toFixed(0)}%
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
