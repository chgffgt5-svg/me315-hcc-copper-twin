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
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { FactoryScene3D } from '../components/FactoryScene3D';
import { HydrostaticScene3D } from '../components/HydrostaticScene3D';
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
  { id: 'boring', num: 'S6', label: 'ID Bore', desc: 'CNC boring bar shaves inner 3.0 mm dross skin', durationSec: 6.5, inspectKey: 'stage_s6' },
  { id: 'hydro', num: 'S7', label: 'Hydro Test', desc: 'ASTM B88 hydrostatic water pressure inspection', durationSec: 6.5, inspectKey: 'stage_s7' },
];

const TOUR_CAPTIONS = [
  '1/4 · Retracting De Lavaud pouring launder feeding 1170 °C UNS C12200 copper into the spinning mold mouth',
  '2/4 · FLIR Thermal close-up — OD → ID directional solidification driven by the external water-spray jacket',
  '3/4 · Stage 6 CNC inner boring bar shaving the 3.0 mm low-density inner dross layer to ASTM B88 bore',
  '4/4 · Final ASTM B88 Hydrostatic Pressure Test station — verifying zero porosity leakage under water pressure',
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
  const [speed, setSpeed] = useState<number>(1);
  const [flirMode, setFlirMode] = useState<boolean>(false);
  const [cutaway, setCutaway] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');

  // Feature 1: Live Split-Screen Curtain (Golden 75 G Left vs Comparison Run Right, defaults to 40 G Low!)
  const [splitMode, setSplitMode] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [compRpm, setCompRpm] = useState<number>(() => Math.round(rpmForGfactor(40, DEFAULT_INPUTS.doFinMm + 2 * DEFAULT_INPUTS.allowOdMm)));
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  // Feature 3: 1-Click Cinematic Auto Demo Tour (4 macro steps)
  const [tourStep, setTourStep] = useState<number | null>(null);

  const currentStage = STAGES[stageIdx];
  const isHydroStage = currentStage.id === 'hydro';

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

  // Stop Auto Demo Tour immediately on any user camera drag/touch
  const abortAutoTour = useCallback(() => {
    setTourStep((prev) => (prev !== null ? null : prev));
  }, []);

  // Main cycle animation tick (auto-cycles S1..S6; S7 Hydro stays interactive when selected unless in Auto Tour)
  useEffect(() => {
    if (!playing || isHydroStage) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.06, (now - prev) / 1000);
      prev = now;
      setStageProgress((p) => {
        const next = p + (dt * speed) / STAGES[stageIdx].durationSec;
        if (next >= 1) {
          // Cycle through S1..S6 seamlessly (keep S7 interactive on demand)
          setStageIdx((s) => (s + 1) % 6);
          return 0;
        }
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, stageIdx, isHydroStage]);

  // Auto Demo Tour 4-step choreography (5.8s per macro viewpoint)
  useEffect(() => {
    if (tourStep === null) return;
    if (tourStep === 0) {
      setSplitMode(false);
      setStageIdx(2); // S3 Pour
      setStageProgress(0.35);
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 1) {
      setStageIdx(3); // S4 Solidify + Cooling Jacket
      setStageProgress(0.38);
      setFlirMode(true);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 2) {
      setStageIdx(5); // S6 CNC Boring Bar
      setStageProgress(0.32);
      setFlirMode(false);
      setCutaway(true);
      setPlaying(true);
    } else if (tourStep === 3) {
      setStageIdx(6); // S7 Hydrostatic Pressure Test Station
      setFlirMode(false);
      onHydroPressureChange(28);
    }

    const timer = window.setTimeout(() => {
      setTourStep((prev) => {
        if (prev === null) return null;
        return prev >= 3 ? null : prev + 1;
      });
    }, 5800);
    return () => window.clearTimeout(timer);
  }, [tourStep, onHydroPressureChange]);

  const toggleSplitMode = () => {
    abortAutoTour();
    setSplitMode((prev) => {
      const next = !prev;
      if (next) {
        // Default right side immediately to 40 G Low (~815 RPM) so Raining & porosity appear right away!
        setCompRpm(Math.round(rpmForGfactor(40, calc.doCastMm)));
        setSplitPercent(50);
        if (isHydroStage || stageIdx < 2) {
          setStageIdx(2);
          setStageProgress(0.62);
        }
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
    abortAutoTour();
    if (idx === 6) setSplitMode(false);
    setStageIdx(idx);
    setStageProgress(idx === 2 || idx === 3 || idx === 5 ? 0.35 : 0.08);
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
              onInspectPart={onInspect}
              onUserInteract={abortAutoTour}
            />
          ) : (
            <FactoryScene3D
              inputs={inputs}
              calc={calc}
              stage={currentStage.id}
              stageProgress={stageProgress}
              playing={playing}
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
              onInspectPart={onInspect}
              onUserInteract={abortAutoTour}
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
                onClick={abortAutoTour}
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
              <button
                className={`glass-btn ${tourStep !== null ? 'active' : ''}`}
                data-inspect="auto_tour"
                onClick={() => setTourStep((t) => (t === null ? 0 : null))}
                title="1-Click Cinematic Auto Demo Tour across 4 macro viewpoints"
              >
                <Sparkles size={13} /> {tourStep !== null ? 'Stop Tour' : 'Auto Demo Tour'}
              </button>

              {!isHydroStage && (
                <>
                  <button
                    className={`glass-btn ${splitMode ? 'active' : ''}`}
                    data-inspect="split_curtain"
                    onClick={toggleSplitMode}
                    title="Compare Golden Reference (75 G) vs Comparison Run (40 G Low) side-by-side"
                  >
                    <Columns2 size={13} /> Split-Screen
                  </button>
                  <button
                    className={`glass-btn ${flirMode ? 'active' : ''}`}
                    data-inspect="flir_mode"
                    onClick={() => setFlirMode((f) => !f)}
                    title="Toggle FLIR Ironbow thermal imaging"
                  >
                    <Flame size={13} /> FLIR
                  </button>
                  <button
                    className={`glass-btn ${cutaway ? 'active' : ''}`}
                    data-inspect="cutaway_view"
                    onClick={() => setCutaway((c) => !c)}
                    title="Toggle longitudinal cutaway"
                  >
                    <Scissors size={13} /> Cutaway
                  </button>
                  <select
                    aria-label="Camera preset"
                    className="dock-select"
                    data-inspect="camera_preset"
                    value={cameraPreset}
                    onChange={(e) => {
                      abortAutoTour();
                      setCameraPreset(e.target.value as CameraPreset);
                    }}
                  >
                    <option value="iso">Cam: Isometric</option>
                    <option value="cutaway">Cam: Side Cut</option>
                    <option value="bore">Cam: Bore Front</option>
                    <option value="launder">Cam: Launder</option>
                  </select>
                </>
              )}
            </div>
          </div>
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
                  if (isHydroStage) setStageIdx(2);
                  setPlaying((p) => !p);
                }}
              >
                {playing && !isHydroStage ? <Pause size={13} /> : <Play size={13} />}
                {playing && !isHydroStage ? 'Pause' : 'Play'}
              </button>
              <button
                className="glass-btn"
                data-inspect="stage_s1"
                onClick={() => {
                  abortAutoTour();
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
            <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Gauge size={13} /> ASTM B88 Section 13 · Hydrostatic Water Pressure Test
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
              onChange={(e) => onHydroPressureChange(Number(e.target.value))}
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
                className={`btn-sm ${hydroTubeMode === 'ref75' ? 'btn-active' : 'btn-subtle'}`}
                onClick={() => onHydroTubeModeChange('ref75')}
              >
                Reference Tube (75 G)
              </button>
              <button
                className={`btn-sm ${hydroTubeMode === 'comp40' ? 'btn-danger' : 'btn-subtle'}`}
                onClick={() => {
                  onHydroTubeModeChange('comp40');
                  if (hydroPressureBar < 16) onHydroPressureChange(25);
                }}
              >
                Comparison Tube (40 G Low)
              </button>
              <button
                className={`btn-sm ${hydroTubeMode === 'live' ? 'btn-primary' : 'btn-subtle'}`}
                onClick={() => onHydroTubeModeChange('live')}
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

            <div className="demo-pills">
              <button
                className={`btn-sm ${calc.defects.raining ? 'btn-danger' : 'btn-subtle'}`}
                data-inspect="defect_raining"
                onClick={() => {
                  abortAutoTour();
                  setSplitMode(false);
                  onPatchInputs({ rpm: 815, dSpoutMm: 22 });
                  setStageIdx(2);
                  setStageProgress(0.62);
                  setCutaway(true);
                }}
              >
                Raining (40 G)
              </button>
              <button
                className={`btn-sm ${calc.defects.hotTearing ? 'btn-danger' : 'btn-subtle'}`}
                data-inspect="defect_tearing"
                onClick={() => {
                  abortAutoTour();
                  setSplitMode(false);
                  onPatchInputs({ rpm: 1440, dSpoutMm: 22 });
                  setStageIdx(3);
                  setStageProgress(0.55);
                  setCutaway(true);
                }}
              >
                Hot Tear (1440 RPM)
              </button>
              <button
                className={`btn-sm ${calc.defects.coldShut ? 'btn-danger' : 'btn-subtle'}`}
                data-inspect="defect_coldshut"
                onClick={() => {
                  abortAutoTour();
                  setSplitMode(false);
                  onPatchInputs({ rpm: 1116, dSpoutMm: 10 });
                  setStageIdx(2);
                  setStageProgress(0.8);
                  setFlirMode(true);
                  setCutaway(true);
                }}
              >
                Cold Shut (Ø10)
              </button>
              <button
                className="btn-sm btn-active"
                data-inspect="stage_s6"
                onClick={() => {
                  abortAutoTour();
                  setSplitMode(false);
                  onResetDefaults();
                  setStageIdx(5);
                  setStageProgress(0.45);
                  setCutaway(true);
                }}
              >
                <Camera size={13} /> Stage 6 Boring
              </button>
              <button
                className={`btn-sm ${isHydroStage ? 'btn-primary' : 'btn-subtle'}`}
                data-inspect="hydro_test"
                onClick={() => {
                  abortAutoTour();
                  setSplitMode(false);
                  setStageIdx(6);
                }}
              >
                <Gauge size={13} /> S7 Hydro Test
              </button>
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
