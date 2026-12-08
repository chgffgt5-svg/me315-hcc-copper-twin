import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { rpmForGfactor, validateInputs } from '../engine/physics';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface SolverSpaceProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onPatchInputs: (patch: Partial<ProcessInputs>) => void;
  onResetDefaults: () => void;
  onInspect: (key: string) => void;
}

const INPUT_FIELDS: { key: keyof ProcessInputs; label: string; unit: string; step: number; inspect: string }[] = [
  { key: 'doFinMm', label: 'Finished OD (ASTM B88)', unit: 'mm', step: 0.1, inspect: 'do_fin' },
  { key: 'tFinMm', label: 'Finished Wall Thickness', unit: 'mm', step: 0.5, inspect: 't_fin' },
  { key: 'lengthMm', label: 'Tube Length L', unit: 'mm', step: 50, inspect: 'do_fin' },
  { key: 'allowOdMm', label: 'OD Skim Allowance', unit: 'mm', step: 0.5, inspect: 'allow_id' },
  { key: 'allowIdMm', label: 'ID Dross Allowance', unit: 'mm', step: 0.5, inspect: 'allow_id' },
  { key: 'rpm', label: 'Mold Speed N', unit: 'RPM', step: 10, inspect: 'rpm' },
  { key: 'tPourC', label: 'Pouring Temperature', unit: '°C', step: 5, inspect: 't_pour_temp' },
  { key: 'tMoldC', label: 'Mold Preheat Temp', unit: '°C', step: 10, inspect: 't_mold' },
  { key: 'dSpoutMm', label: 'Spout Diameter d', unit: 'mm', step: 1, inspect: 't_pour' },
  { key: 'hHeadMm', label: 'Pour Basin Head h', unit: 'mm', step: 10, inspect: 't_pour' },
  { key: 'hInterfaceW', label: 'Coating h_i Coeff', unit: 'W/m²·K', step: 100, inspect: 't_mold' },
  { key: 'coolingWaterFlowLpm', label: 'Cooling Water Flow', unit: 'L/min', step: 5, inspect: 'cooling_jacket' },
  { key: 'etaFurnace', label: 'Furnace Efficiency η', unit: 'ratio', step: 0.05, inspect: 'energy' },
];

export const SolverSpace: React.FC<SolverSpaceProps> = ({
  inputs,
  calc,
  onPatchInputs,
  onResetDefaults,
  onInspect,
}) => {
  const [error, setError] = useState('');
  const [badKey, setBadKey] = useState<string | null>(null);

  const handleNumberChange = (key: keyof ProcessInputs, raw: string) => {
    const num = parseFloat(raw);
    if (!Number.isFinite(num)) {
      setError('Please enter a valid positive number.');
      setBadKey(key);
      return;
    }
    const candidate = { ...inputs, [key]: num };
    const err = validateInputs(candidate);
    if (err) {
      setError(err);
      setBadKey(key);
      return;
    }
    setError('');
    setBadKey(null);
    onPatchInputs({ [key]: num });
  };

  const applyTargetG = (targetG: number) => {
    const newRpm = Math.round(rpmForGfactor(targetG, calc.doCastMm));
    onPatchInputs({ rpm: newRpm });
    setError('');
    setBadKey(null);
  };

  return (
    <section aria-label="Live Equation Solver" className="deck-stack">
      <div className="space-header">
        <div className="space-title-group">
          <div className="eyebrow">03 · Real-Time Parametric Auto-Solver</div>
          <h2>Process Inputs, Suitability Gates &amp; Core Laws</h2>
          <div className="space-sub">
            Only the 4 core required ME315 laws are displayed; secondary Bernoulli flow &amp; enthalpy compute silently in the background
          </div>
        </div>
        <button
          className="btn-sm"
          onClick={() => {
            setError('');
            setBadKey(null);
            onResetDefaults();
          }}
        >
          <RotateCcw size={13} /> Reset ASTM Baseline
        </button>
      </div>

      {/* Editable Parameter Deck */}
      <div className="surface-card">
        <div className="surface-head">
          <div>
            <div className="eyebrow">Live 3D Sync</div>
            <h3 style={{ marginTop: '0.18rem' }}>Editable Engineering Parameters</h3>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button className="btn-sm btn-subtle" onClick={() => applyTargetG(65)}>GF = 65 G</button>
            <button className="btn-sm btn-active" onClick={() => applyTargetG(75)}>GF = 75 G (Optimal)</button>
            <button className="btn-sm btn-subtle" onClick={() => applyTargetG(90)}>GF = 90 G</button>
          </div>
        </div>

        <div className="input-grid">
          {INPUT_FIELDS.map((f) => (
            <label key={f.key} className="field-lbl" data-inspect={f.inspect}>
              <span>
                <span>{f.label}</span>
                <em>{f.unit}</em>
              </span>
              <input
                type="number"
                step={f.step}
                value={inputs[f.key] as number}
                className={badKey === f.key ? 'invalid' : ''}
                onChange={(e) => handleNumberChange(f.key, e.target.value)}
              />
            </label>
          ))}
        </div>
        {error && <div className="validation-msg" role="status">{error}</div>}
      </div>

      {/* Bottom 2-Column Split: 4 Suitability Gates + 4 Core Equations */}
      <div className="two-col">
        <div className="surface-card">
          <div className="surface-head">
            <div>
              <div className="eyebrow">Automated Quality Checks</div>
              <h3 style={{ marginTop: '0.18rem' }}>4 Engineering Suitability Gates</h3>
            </div>
            <span className="mono" style={{ fontSize: '0.78rem', color: calc.suitable ? 'var(--good)' : 'var(--bad)' }}>
              {calc.gates.filter((g) => g.status === 'pass').length} / {calc.gates.length} Passed
            </span>
          </div>

          <div className="list-divided">
            {calc.gates.map((gate) => (
              <div
                key={gate.id}
                className="list-row"
                data-inspect={gate.inspectorKey}
                onClick={() => onInspect(gate.inspectorKey)}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600, fontSize: '0.86rem' }}>
                    {gate.status === 'pass' && <CheckCircle2 size={15} color="var(--good)" />}
                    {gate.status === 'warn' && <AlertTriangle size={15} color="var(--warn)" />}
                    {gate.status === 'fail' && <XCircle size={15} color="var(--bad)" />}
                    <span>{gate.label}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-dim)', marginTop: '0.22rem' }}>{gate.detail}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="mono" style={{ fontWeight: 650, fontSize: '0.84rem' }}>{gate.actual}</div>
                  <div className="mono" style={{ fontSize: '0.69rem', color: 'var(--ink-muted)' }}>{gate.criterion}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card">
          <div className="surface-head">
            <div>
              <div className="eyebrow">Required ME315 Formulations</div>
              <h3 style={{ marginTop: '0.18rem' }}>4 Core Governing Equations</h3>
            </div>
            <span className="hint-text" style={{ margin: 0 }}>Click any law</span>
          </div>

          <div className="list-divided">
            <div className="eq-row" data-inspect="rpm" onClick={() => onInspect('rpm')}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                1. Rotational Speed &amp; Centrifugal G-Factor (Groover Ch. 11)
              </div>
              <div className="eq-formula">
                GF = (ω² · R) / g &nbsp;|&nbsp; N = (30 / π) · √(2 · g · GF / D_o)
              </div>
              <div className="eq-sub">
                N = {Math.round(inputs.rpm)} RPM → GF_OD = <strong>{calc.gfOd.toFixed(1)} G</strong> · GF_ID ={' '}
                <strong>{calc.gfId.toFixed(1)} G</strong>
              </div>
            </div>

            <div className="eq-row" data-inspect="t_solid" onClick={() => onInspect('t_solid')}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                2. Directional Solidification Time (Chvorinov&rsquo;s Rule)
              </div>
              <div className="eq-formula">
                T_s = C_m,eff · (V / A_outer)² &nbsp;[t_pour &lt; T_s]
              </div>
              <div className="eq-sub">
                M = {calc.modulusCm.toFixed(3)} cm · C_m,eff = {calc.cmEffSPerCm2.toFixed(1)} s/cm² →{' '}
                <strong>T_s = {calc.tSolidS.toFixed(1)} s</strong> vs t_pour = {calc.tPourS.toFixed(1)} s
              </div>
            </div>

            <div className="eq-row" data-inspect="mass_pour" onClick={() => onInspect('mass_pour')}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                3. Tube Mass &amp; Liquid Shrinkage Volume (CDA / Groover)
              </div>
              <div className="eq-formula">
                V_cast = (π/4)(D_o² − D_i²)·L &nbsp;|&nbsp; V_liq = V_cast · (ρ_s / ρ_l)
              </div>
              <div className="eq-sub">
                V_cast = {calc.vCastCm3.toFixed(0)} cm³ · m_cast = <strong>{calc.mCastKg.toFixed(2)} kg</strong> · V_liq ={' '}
                <strong>{(calc.vLiqReqCm3 / 1000).toFixed(2)} L</strong>
              </div>
            </div>

            <div className="eq-row" data-inspect="d_mold" onClick={() => onInspect('d_mold')}>
              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                4. Cold Mold Bore &amp; Linear Shrinkage Compensation
              </div>
              <div className="eq-formula">
                D_mold = D_o,cast · (1 + α_lin) &nbsp;|&nbsp; D_o,cast = D_o,fin + 2·a_OD
              </div>
              <div className="eq-sub">
                D_mold = {calc.doCastMm.toFixed(2)} × (1 + {(calc.alloy.linearShrinkagePct / 100).toFixed(3)}) ={' '}
                <strong>{calc.dMoldColdMm.toFixed(2)} mm</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
