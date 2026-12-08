import React from 'react';
import { Award, CheckCircle2, FileCheck2, Printer, X, XCircle } from 'lucide-react';
import { ComputedProcess, HydrostaticTestResult, ProcessInputs } from '../engine/types';

interface MillTestReportModalProps {
  open: boolean;
  inputs: ProcessInputs;
  calc: ComputedProcess;
  hydroResult: HydrostaticTestResult;
  hydroSourceLabel: string;
  onClose: () => void;
}

export const MillTestReportModal: React.FC<MillTestReportModalProps> = ({
  open,
  inputs,
  calc,
  hydroResult,
  hydroSourceLabel,
  onClose,
}) => {
  if (!open) return null;

  const approved = calc.suitable && hydroResult.status === 'PASS';
  const lotNo = `HCC-${calc.alloy.id}-${Math.round(inputs.rpm)}-${Math.round(inputs.doFinMm)}`;
  const certDate = new Date().toISOString().slice(0, 10);

  const handlePrintMtr = () => {
    document.body.classList.add('mtr-print-only');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('mtr-print-only'), 300);
    }, 100);
  };

  return (
    <div
      className="modal-backdrop mtr-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Official Mill Test Report (MTR)"
    >
      <div className="modal-box mtr-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '860px' }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid var(--border-strong)', paddingBottom: '0.9rem', marginBottom: '1rem' }}>
          <div>
            <div className="eyebrow" style={{ color: 'var(--copper-bright)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <FileCheck2 size={14} /> EN 10204 3.1 · Official Factory Mill Test Report (MTR)
            </div>
            <h2 style={{ margin: '0.25rem 0 0', fontSize: '1.22rem', letterSpacing: '-0.02em' }}>
              Solar Collector Copper Header Pipe — Quality Inspection Certificate
            </h2>
            <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-dim)', marginTop: '0.25rem' }}>
              Cert No: MTR-ME315-2026-0418 &nbsp;|&nbsp; Heat / Lot: {lotNo} &nbsp;|&nbsp; Date: {certDate}
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '0.45rem', flexShrink: 0 }}>
            <button className="btn-primary btn-sm" onClick={handlePrintMtr}>
              <Printer size={14} /> Print / Save PDF
            </button>
            <button className="btn-icon" onClick={onClose} aria-label="Close Mill Test Report">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Material & Process Summary Grid */}
        <div className="two-col" style={{ gap: '1rem', marginBottom: '1rem' }}>
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.85rem 1rem' }}>
            <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>1. Material &amp; Chemistry Specification</div>
            <table className="data-table">
              <tbody>
                <tr><td>Standard</td><td className="num">ASTM B88 / B75</td></tr>
                <tr><td>Alloy Designation</td><td className="num"><strong>{calc.alloy.uns}</strong></td></tr>
                <tr><td>Chemical Analysis</td><td className="num">{calc.alloy.composition}</td></tr>
                <tr><td>Solid Density ρ_s</td><td className="num">{calc.alloy.rhoSolid.toFixed(2)} g/cm³</td></tr>
                <tr><td>Thermal Conductivity k</td><td className="num">{calc.alloy.kThermal} W/(m·K)</td></tr>
              </tbody>
            </table>
          </div>

          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.85rem 1rem' }}>
            <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>2. Dimensional &amp; Mass Verification</div>
            <table className="data-table">
              <tbody>
                <tr><td>Finished OD × ID</td><td className="num">Ø{inputs.doFinMm.toFixed(2)} × Ø{calc.diFinMm.toFixed(2)} mm</td></tr>
                <tr><td>Finished Wall × Length</td><td className="num">{inputs.tFinMm.toFixed(1)} mm × {inputs.lengthMm.toFixed(0)} mm</td></tr>
                <tr><td>As-Cast Bore / ID Allowance</td><td className="num">Ø{calc.diCastMm.toFixed(2)} mm (+{inputs.allowIdMm.toFixed(1)} mm)</td></tr>
                <tr><td>Cold H13 Mold Bore</td><td className="num">Ø{calc.dMoldColdMm.toFixed(2)} mm</td></tr>
                <tr><td>Net Machined / Charge Mass</td><td className="num"><strong>{calc.mFinKg.toFixed(2)} kg</strong> / {calc.mPourKg.toFixed(2)} kg</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Process Telemetry & Hydrostatic Test Results */}
        <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.85rem 1rem', marginBottom: '1rem' }}>
          <div className="eyebrow" style={{ marginBottom: '0.5rem' }}>3. HCC Casting Telemetry &amp; ASTM B88 Hydrostatic Proof Test</div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Inspection Parameter</th>
                  <th>Specification / Criterion</th>
                  <th className="num">Measured Run Value</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Mold Rotation &amp; G-Factor</td>
                  <td>GF_OD 60–80 G · GF_ID ≥ 60 G (Groover)</td>
                  <td className="num">{Math.round(inputs.rpm)} RPM · {calc.gfOd.toFixed(1)} G / {calc.gfId.toFixed(1)} G</td>
                  <td style={{ color: calc.defects.raining || calc.defects.hotTearing ? 'var(--bad)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.raining ? 'FAIL (Raining)' : calc.defects.hotTearing ? 'FAIL (Hot Tear)' : 'PASS'}
                  </td>
                </tr>
                <tr>
                  <td>Solidification &amp; Pour Window</td>
                  <td>t_pour &lt; T_s · Pour {calc.alloy.tPourRange} °C</td>
                  <td className="num">t_pour {calc.tPourS.toFixed(1)} s vs T_s {calc.tSolidS.toFixed(1)} s ({inputs.tPourC} °C)</td>
                  <td style={{ color: calc.defects.coldShut ? 'var(--bad)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.coldShut ? 'FAIL (Cold Shut)' : 'PASS'}
                  </td>
                </tr>
                <tr>
                  <td>Cooling Water Jacket Flow</td>
                  <td>Directional OD → ID Quench (10–120 L/min)</td>
                  <td className="num">{calc.coolingWaterFlowLpm.toFixed(0)} L/min ({calc.radialHeatFluxKwM2.toFixed(0)} kW/m²)</td>
                  <td style={{ color: 'var(--good)', fontWeight: 650 }}>VERIFIED</td>
                </tr>
                <tr>
                  <td>ID Boring Dross Removal</td>
                  <td>a_ID ≥ 3.0 mm radial (ASM Vol. 15)</td>
                  <td className="num">{inputs.allowIdMm.toFixed(1)} mm ID / {inputs.allowOdMm.toFixed(1)} mm OD</td>
                  <td style={{ color: calc.defects.drossMarginWarn ? 'var(--warn)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.drossMarginWarn ? 'CAUTION' : 'PASS'}
                  </td>
                </tr>
                <tr>
                  <td><strong>Hydrostatic Pressure Test ({hydroSourceLabel})</strong></td>
                  <td>ASTM B88 Proof ≥ {hydroResult.astmProofBar.toFixed(0)} Bar (Zero Leakage)</td>
                  <td className="num">
                    Applied {hydroResult.appliedBar.toFixed(1)} Bar · Held {hydroResult.effectiveBar.toFixed(1)} Bar
                  </td>
                  <td style={{ color: hydroResult.status === 'PASS' ? 'var(--good)' : 'var(--bad)', fontWeight: 700 }}>
                    {hydroResult.status === 'PASS' ? 'PASS' : 'REJECT'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Official QA Approval / Rejection Stamp */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            padding: '0.95rem 1.15rem',
            borderRadius: '10px',
            border: `1.5px solid ${approved ? 'var(--good)' : 'var(--bad)'}`,
            background: approved ? 'var(--good-soft)' : 'var(--bad-soft)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            {approved ? <CheckCircle2 size={26} color="var(--good)" /> : <XCircle size={26} color="var(--bad)" />}
            <div>
              <div style={{ fontWeight: 750, fontSize: '0.96rem', color: approved ? 'var(--good)' : 'var(--bad)' }}>
                {approved
                  ? 'QA DISPOSITION: RELEASED FOR SHIPMENT (CONFORMS TO ASTM B88)'
                  : 'QA DISPOSITION: LOT REJECTED — QUARANTINE / REMELT REQUIRED'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-dim)', marginTop: '0.15rem' }}>
                {hydroResult.reason}
              </div>
            </div>
          </div>

          <div
            className="mono"
            style={{
              border: `2px solid ${approved ? 'var(--good)' : 'var(--bad)'}`,
              borderRadius: '8px',
              padding: '0.45rem 0.85rem',
              textAlign: 'center',
              color: approved ? 'var(--good)' : 'var(--bad)',
              fontWeight: 800,
              fontSize: '0.82rem',
              letterSpacing: '0.08em',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Award size={14} /> {approved ? 'QA APPROVED' : 'QA REJECTED'}
            </div>
            <div style={{ fontSize: '0.66rem', opacity: 0.85, marginTop: '0.12rem' }}>ME315 FOUNDRY QA · {certDate}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
