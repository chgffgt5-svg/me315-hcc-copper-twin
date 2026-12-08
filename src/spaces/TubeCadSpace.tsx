import React, { useState } from 'react';
import { Layers, Scissors } from 'lucide-react';
import { MicrostructureCard } from '../components/MicrostructureCard';
import { TubeSpecimen3D } from '../components/TubeSpecimen3D';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface TubeCadSpaceProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onInspect: (key: string) => void;
}

export const TubeCadSpace: React.FC<TubeCadSpaceProps> = ({ inputs, calc, onInspect }) => {
  const [machinedView, setMachinedView] = useState(false);
  const [sectionCut, setSectionCut] = useState(true);

  return (
    <section aria-label="Tube CAD and Metallurgy" className="deck-stack">
      <div className="space-header">
        <div className="space-title-group">
          <div className="eyebrow">02 · Specimen Geometry &amp; Metallurgy</div>
          <h2>ASTM B88 4&Prime; Copper Header Specimen</h2>
          <div className="space-sub">
            Toggle As-Cast vs. Machined Finished to inspect the 3.0 mm inner bore dross skin removed in Stage 6
          </div>
        </div>
      </div>

      {/* Hero Specimen Viewport with Floating Glass Controls */}
      <div className="hero-stage specimen">
        <TubeSpecimen3D
          inputs={inputs}
          calc={calc}
          machinedView={machinedView}
          sectionCut={sectionCut}
          onInspectPart={onInspect}
        />

        <div className="hud-top">
          <div className="glass-pill mono">
            {machinedView
              ? `MACHINED · Ø${inputs.doFinMm.toFixed(2)} × ${inputs.tFinMm.toFixed(1)} mm`
              : `AS-CAST · Ø${calc.doCastMm.toFixed(2)} × ${calc.tCastMm.toFixed(1)} mm`}
          </div>
          <div className="hud-group">
            <button className={`glass-btn ${!machinedView ? 'active' : ''}`} onClick={() => setMachinedView(false)}>
              <Layers size={13} /> As-Cast (Dross)
            </button>
            <button className={`glass-btn ${machinedView ? 'active' : ''}`} onClick={() => setMachinedView(true)}>
              <Layers size={13} /> Finished
            </button>
            <button className={`glass-btn ${sectionCut ? 'active' : ''}`} onClick={() => setSectionCut((s) => !s)}>
              <Scissors size={13} /> Cutaway
            </button>
          </div>
        </div>

        <div className="hud-bottom-dock">
          <div className="glass-pill mono" style={{ alignSelf: 'flex-start', pointerEvents: 'auto' }}>
            L = {inputs.lengthMm.toFixed(0)} mm · L/D = {calc.aspectRatio.toFixed(2)} · Cold H13 Bore Ø{calc.dMoldColdMm.toFixed(2)} mm
          </div>
        </div>
      </div>

      <div className="split-wide">
        {/* Dimensional Register */}
        <div className="surface-card">
          <div className="surface-head">
            <div>
              <div className="eyebrow">Standards &amp; Shrinkage Stackup</div>
              <h3 style={{ marginTop: '0.18rem' }}>Dimensional &amp; Allowance Register</h3>
            </div>
            <span className="hint-text" style={{ margin: 0 }}>Click any row for formula</span>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <tbody>
                <tr className="clickable" data-inspect="do_fin" onClick={() => onInspect('do_fin')}>
                  <td>Finished OD (ASTM B88 4&Prime; Nominal)</td>
                  <td className="num"><strong>{inputs.doFinMm.toFixed(2)} mm</strong></td>
                </tr>
                <tr className="clickable" data-inspect="t_fin" onClick={() => onInspect('t_fin')}>
                  <td>Finished Wall / Bore ID</td>
                  <td className="num">{inputs.tFinMm.toFixed(1)} mm / Ø{calc.diFinMm.toFixed(2)} mm</td>
                </tr>
                <tr className="clickable" data-inspect="allow_id" onClick={() => onInspect('allow_id')}>
                  <td>Machining Allowance (OD / ID)</td>
                  <td className="num">+{inputs.allowOdMm.toFixed(1)} mm / +{inputs.allowIdMm.toFixed(1)} mm</td>
                </tr>
                <tr className="clickable" data-inspect="t_fin" onClick={() => onInspect('t_fin')}>
                  <td>As-Cast OD × ID × Wall</td>
                  <td className="num">Ø{calc.doCastMm.toFixed(2)} × Ø{calc.diCastMm.toFixed(2)} × {calc.tCastMm.toFixed(1)} mm</td>
                </tr>
                <tr className="clickable" data-inspect="d_mold" onClick={() => onInspect('d_mold')}>
                  <td>Cold H13 Mold Bore (+{calc.alloy.linearShrinkagePct}% Cu shrink)</td>
                  <td className="num"><strong>Ø{calc.dMoldColdMm.toFixed(2)} mm</strong></td>
                </tr>
                <tr className="clickable" data-inspect="mass_pour" onClick={() => onInspect('mass_pour')}>
                  <td>As-Cast / Liquid Charge Volume</td>
                  <td className="num">{calc.vCastCm3.toFixed(0)} / {calc.vLiqReqCm3.toFixed(0)} cm³</td>
                </tr>
                <tr className="clickable" data-inspect="mass_pour" onClick={() => onInspect('mass_pour')}>
                  <td>As-Cast / Metered Pour Mass (+3%)</td>
                  <td className="num">{calc.mCastKg.toFixed(2)} / {calc.mPourKg.toFixed(2)} kg</td>
                </tr>
                <tr className="clickable" data-inspect="yield" onClick={() => onInspect('yield')}>
                  <td>Finished Tube Mass / Swarf</td>
                  <td className="num">{calc.mFinKg.toFixed(2)} kg / {calc.economics.swarfMassKg.toFixed(2)} kg</td>
                </tr>
                <tr className="clickable" data-inspect="t_solid" onClick={() => onInspect('t_solid')}>
                  <td>Chvorinov Modulus M = V / A_outer</td>
                  <td className="num">{calc.modulusCm.toFixed(3)} cm</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Radial Metallurgical Zones — Clean Hairline Divided List */}
        <div className="surface-card">
          <div className="surface-head">
            <div>
              <div className="eyebrow">Directional Solidification Profile</div>
              <h3 style={{ marginTop: '0.18rem' }}>HCC Radial Zones (OD → ID)</h3>
            </div>
          </div>
          <div className="list-divided">
            <div className="list-row" data-inspect="part_mold" onClick={() => onInspect('part_mold')}>
              <div>
                <strong style={{ fontSize: '0.86rem', color: 'var(--copper-bright)' }}>
                  01 · Outer Fine Equiaxed Chill Zone
                </strong>
                <p className="hint-text" style={{ color: 'var(--ink-dim)' }}>
                  Rapid heat extraction into the preheated H13 die refines outer grains, maximizing fatigue and water burst strength.
                </p>
              </div>
            </div>
            <div className="list-row" data-inspect="gf_od" onClick={() => onInspect('gf_od')}>
              <div>
                <strong style={{ fontSize: '0.86rem', color: 'var(--ink)' }}>
                  02 · Mid-Wall Dense Radial Columnar Zone
                </strong>
                <p className="hint-text" style={{ color: 'var(--ink-dim)' }}>
                  Continuous inward feeding under {calc.gfOd.toFixed(0)} G ({calc.centrifugalPressureKpa.toFixed(1)} kPa) prevents centerline shrinkage porosity.
                </p>
              </div>
            </div>
            <div className="list-row" data-inspect="allow_id" onClick={() => onInspect('allow_id')}>
              <div>
                <strong style={{ fontSize: '0.86rem', color: 'var(--ink)' }}>
                  03 · Inner Bore Dross Skin ({inputs.allowIdMm.toFixed(1)} mm Allowance)
                </strong>
                <p className="hint-text" style={{ color: 'var(--ink-dim)' }}>
                  Light oxides and gas bubbles migrate inward under centrifugal buoyancy, then are shaved cleanly by the Stage 6 CNC boring bar.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MicrostructureCard calc={calc} onInspect={onInspect} />
    </section>
  );
};
