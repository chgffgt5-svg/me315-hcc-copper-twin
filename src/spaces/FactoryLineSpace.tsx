import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { FactoryScene3D } from '../components/FactoryScene3D';
import { TelemetryCharts } from '../components/TelemetryCharts';
import { CameraPreset, ComputedProcess, CycleStageId, ProcessInputs } from '../engine/types';

interface FactoryLineSpaceProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onPatchInputs: (patch: Partial<ProcessInputs>) => void;
  onResetDefaults: () => void;
  onInspect: (key: string) => void;
}

const STAGES: { id: CycleStageId; num: string; label: string; desc: string; durationSec: number }[] = [
  { id: 'preheat', num: 'S1', label: 'Preheat', desc: 'Zircon 0.5 mm wash baked at 220 °C', durationSec: 4.5 },
  { id: 'spinup', num: 'S2', label: 'Spin-Up', desc: 'Mold accelerates to target RPM; launder enters', durationSec: 4.5 },
  { id: 'pour', num: 'S3', label: 'Pour', desc: 'De Lavaud launder retracts while pouring Cu', durationSec: 6.5 },
  { id: 'solidify', num: 'S4', label: 'Solidify', desc: 'OD → ID directional freeze + water mist quench', durationSec: 7.5 },
  { id: 'extract', num: 'S5', label: 'Extract', desc: 'Spin-down + hydraulic push-out after 2.1% shrink', durationSec: 5.0 },
  { id: 'boring', num: 'S6', label: 'ID Bore', desc: 'CNC boring bar shaves inner 3.0 mm dross skin', durationSec: 6.5 },
];

export const FactoryLineSpace: React.FC<FactoryLineSpaceProps> = ({
  inputs,
  calc,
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

  const currentStage = STAGES[stageIdx];

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.06, (now - prev) / 1000);
      prev = now;
      setStageProgress((p) => {
        const next = p + (dt * speed) / STAGES[stageIdx].durationSec;
        if (next >= 1) {
          setStageIdx((s) => (s + 1) % STAGES.length);
          return 0;
        }
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, stageIdx]);

  const jumpStage = (idx: number) => {
    setStageIdx(idx);
    setStageProgress(idx === 2 || idx === 3 || idx === 5 ? 0.35 : 0.05);
  };

  const activeDefectAlarm = calc.defects.raining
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
    return `${calc.cycle.boringS.toFixed(0)}s`;
  };

  return (
    <section aria-label="Live HCC Factory Line" className="deck-stack">
      {/* HERO 3D CANVAS WITH FLOATING FROSTED-GLASS HUD & DOCK */}
      <div className="hero-mobile-wrap">
        <div className="hero-stage">
          <FactoryScene3D
            inputs={inputs}
            calc={calc}
            stage={currentStage.id}
            stageProgress={stageProgress}
            playing={playing}
            flirMode={flirMode}
            cutaway={cutaway}
            cameraPreset={cameraPreset}
            onInspectPart={onInspect}
          />

          {/* Top Floating Glass HUD */}
          <div className="hud-top">
            <div className="hud-group">
              <div className="glass-pill mono">
                <span style={{ color: 'var(--copper-bright)', fontWeight: 700 }}>{currentStage.num}</span>
                <span>{currentStage.label}</span>
                <span style={{ opacity: 0.45 }}>·</span>
                <span>{Math.round(inputs.rpm)} RPM</span>
                <span style={{ opacity: 0.45 }}>·</span>
                <span>{calc.gfOd.toFixed(1)} G</span>
              </div>
              {activeDefectAlarm && (
                <button
                  className="glass-alarm"
                  onClick={() => onInspect(activeDefectAlarm.key)}
                  title="Inspect defect physics & remedy"
                >
                  <AlertTriangle size={13} /> {activeDefectAlarm.text}
                </button>
              )}
            </div>

            <div className="hud-group">
              <button
                className={`glass-btn ${flirMode ? 'active' : ''}`}
                onClick={() => setFlirMode((f) => !f)}
                title="Toggle FLIR Ironbow thermal imaging"
              >
                <Flame size={13} /> FLIR
              </button>
              <button
                className={`glass-btn ${cutaway ? 'active' : ''}`}
                onClick={() => setCutaway((c) => !c)}
                title="Toggle longitudinal cutaway"
              >
                <Scissors size={13} /> Cutaway
              </button>
              <select
                aria-label="Camera preset"
                className="dock-select"
                value={cameraPreset}
                onChange={(e) => setCameraPreset(e.target.value as CameraPreset)}
              >
                <option value="iso">Cam: Isometric</option>
                <option value="cutaway">Cam: Side Cut</option>
                <option value="bore">Cam: Bore Front</option>
                <option value="launder">Cam: Launder</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Floating Glass Playback & 6-Stage Stepper Dock (floats over Hero on desktop; stacks cleanly below on mobile <= 640px) */}
        <div className="hud-bottom-dock">
          {flirMode && (
            <div className="flir-pill">
              <span>200°C</span>
              <div className="flir-bar" />
              <span>{inputs.tPourC}°C</span>
            </div>
          )}

          <div className="dock-bar">
            <div className="dock-transport">
              <button className="btn-primary btn-sm" onClick={() => setPlaying((p) => !p)}>
                {playing ? <Pause size={13} /> : <Play size={13} />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                className="glass-btn"
                onClick={() => {
                  setStageIdx(0);
                  setStageProgress(0);
                  setPlaying(true);
                }}
                aria-label="Restart cycle"
                title="Restart 6-stage cycle"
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

      {/* BAND A: LIVE RPM PHYSICS CONTROL + CORE TELEMETRY & CURVES */}
      <div className="split-wide">
        <div className="deck-stack">
          {/* Precision Live G-Factor Control */}
          <div className="surface-card" data-inspect="rpm">
            <div className="surface-head" style={{ marginBottom: '0.6rem' }}>
              <div>
                <div className="eyebrow">Centrifugal Dynamics · Groover Eq. 11.3</div>
                <h3 style={{ marginTop: '0.2rem' }}>Live Mold Speed &amp; Defect Simulator</h3>
              </div>
              <button className="btn-sm" onClick={onResetDefaults}>
                <RotateCcw size={13} /> Optimal 75 G
              </button>
            </div>

            <div className="rpm-control-row">
              <div className="rpm-readout">
                {Math.round(inputs.rpm)} <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 500 }}>RPM</span>
              </div>
              <button className="btn-sm mono" onClick={() => onInspect('rpm')}>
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

            <div className="demo-pills">
              <button
                className={`btn-sm ${calc.defects.raining ? 'btn-danger' : 'btn-subtle'}`}
                onClick={() => {
                  onPatchInputs({ rpm: 820, dSpoutMm: 22 });
                  setStageIdx(2);
                  setStageProgress(0.62);
                  setCutaway(true);
                }}
              >
                Raining (820 RPM)
              </button>
              <button
                className={`btn-sm ${calc.defects.hotTearing ? 'btn-danger' : 'btn-subtle'}`}
                onClick={() => {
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
                onClick={() => {
                  onPatchInputs({ rpm: 1116, dSpoutMm: 10 });
                  setStageIdx(2);
                  setStageProgress(0.8);
                  setFlirMode(true);
                  setCutaway(true);
                }}
              >
                Cold Shut (Ø10 Spout)
              </button>
              <button
                className="btn-sm btn-active"
                onClick={() => {
                  onResetDefaults();
                  setStageIdx(5);
                  setStageProgress(0.45);
                  setCutaway(true);
                }}
              >
                <Camera size={13} /> Stage 6 Boring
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
