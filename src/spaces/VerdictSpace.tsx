import React from 'react';
import { AlertTriangle, CheckCircle2, FileCheck2, FileDown, XCircle } from 'lucide-react';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface VerdictSpaceProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onExportPdf: () => void;
  onOpenMtr: () => void;
  onInspect: (key: string) => void;
}

export const VerdictSpace: React.FC<VerdictSpaceProps> = ({ inputs, calc, onExportPdf, onOpenMtr, onInspect }) => {
  const maxTime = Math.max(calc.tSolidS, calc.tPourS) * 1.15;
  const bannerStatus = calc.hasCriticalDefect ? 'bad' : calc.suitable ? 'ok' : 'warn';

  return (
    <section aria-label="Engineering Verdict and Report" className="deck-stack">
      <div className="space-header">
        <div className="space-title-group">
          <div className="eyebrow">05 · Executive Assessment &amp; Citations</div>
          <h2>Engineering Verdict, Sensitivity &amp; Standards Register</h2>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button className="btn-sm btn-active" data-inspect="mtr_report" onClick={onOpenMtr}>
            <FileCheck2 size={14} /> Mill Test Report (MTR)
          </button>
          <button className="btn-primary btn-sm" data-inspect="pdf_export" onClick={onExportPdf}>
            <FileDown size={14} /> Print / Save A4 Report PDF
          </button>
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={`verdict-banner ${bannerStatus}`}
        data-inspect="verdict_banner"
        onClick={() => onInspect('verdict_banner')}
        style={{ cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {bannerStatus === 'ok' && <CheckCircle2 size={24} color="var(--good)" />}
          {bannerStatus === 'warn' && <AlertTriangle size={24} color="var(--warn)" />}
          {bannerStatus === 'bad' && <XCircle size={24} color="var(--bad)" />}
          <div>
            <strong style={{ fontSize: '1.05rem', display: 'block', letterSpacing: '-0.01em' }}>
              {bannerStatus === 'ok'
                ? 'HCC Process Design Is Suitable for Production'
                : bannerStatus === 'bad'
                  ? 'Critical Casting Defect Detected — Process Unsuitable'
                  : 'Process Margin Warning — Review Allowances or Geometry'}
            </strong>
            <span style={{ fontSize: '0.83rem', color: 'var(--ink-dim)' }}>
              {calc.alloy.name} · GF_ID = {calc.gfId.toFixed(1)} G · GF_OD = {calc.gfOd.toFixed(1)} G · t_pour ={' '}
              {calc.tPourS.toFixed(1)} s vs T_s = {calc.tSolidS.toFixed(1)} s · OEE = {calc.economics.oeePct.toFixed(1)}%
            </span>
          </div>
        </div>
        <div className="mono" style={{ fontWeight: 650, fontSize: '0.9rem' }}>
          Safety Factor T_s / t_pour = {calc.safetyFactorFill.toFixed(2)}×
        </div>
      </div>

      <div className="two-col">
        <div className="surface-card" data-inspect="t_solid" onClick={() => onInspect('t_solid')} style={{ cursor: 'pointer' }}>
          <div className="surface-head">
            <div>
              <div className="eyebrow">Thermal Safety Window</div>
              <h3 style={{ marginTop: '0.18rem' }}>Fill Time vs. Solidification Time</h3>
            </div>
          </div>
          <div className="bar-row">
            <span>Solidification Time T_s</span>
            <div className="bar-track">
              <div className="bar-fill copper" style={{ width: `${(calc.tSolidS / maxTime) * 100}%` }} />
            </div>
            <span className="mono" style={{ textAlign: 'right' }}>{calc.tSolidS.toFixed(1)} s</span>
          </div>
          <div className="bar-row">
            <span>Actual Fill Time t_pour</span>
            <div className="bar-track">
              <div
                className={`bar-fill ${calc.defects.coldShut ? 'bad' : 'good'}`}
                style={{ width: `${(calc.tPourS / maxTime) * 100}%` }}
              />
            </div>
            <span className="mono" style={{ textAlign: 'right' }}>{calc.tPourS.toFixed(1)} s</span>
          </div>
          <div className="bar-row">
            <span>Recommended Max (0.75 T_s)</span>
            <div className="bar-track">
              <div className="bar-fill muted" style={{ width: `${((calc.tSolidS * 0.75) / maxTime) * 100}%` }} />
            </div>
            <span className="mono" style={{ textAlign: 'right' }}>{(calc.tSolidS * 0.75).toFixed(1)} s</span>
          </div>
          <p className="hint-text">
            Retracting De Lavaud launder traverses {inputs.lengthMm} mm at {calc.launderRetractSpeedMmS.toFixed(0)} mm/s, completing axial distribution{' '}
            {calc.tSolidS > calc.tPourS
              ? `${(calc.tSolidS - calc.tPourS).toFixed(1)} s before directional freezing completes.`
              : `too late — freezing begins ${(calc.tPourS - calc.tSolidS).toFixed(1)} s before pour finishes.`}
          </p>
        </div>

        <div className="surface-card">
          <div className="surface-head">
            <div>
              <div className="eyebrow">Corrective Envelopes</div>
              <h3 style={{ marginTop: '0.18rem' }}>What-If Sensitivity Analysis</h3>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Parameter / Risk</th>
                  <th>Safe Envelope</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="clickable" onClick={() => onInspect('rpm')}>
                  <td>Mold Speed (Anti-Raining)</td>
                  <td className="mono">N ≥ {Math.ceil(calc.rpmFor60GId)} RPM</td>
                  <td style={{ color: calc.defects.raining ? 'var(--bad)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.raining ? 'Raise RPM' : 'Met'}
                  </td>
                </tr>
                <tr className="clickable" onClick={() => onInspect('gf_od')}>
                  <td>Mold Speed (Anti-Hot Tear)</td>
                  <td className="mono">N ≤ {Math.floor(calc.rpmFor100GOd)} RPM</td>
                  <td style={{ color: calc.defects.hotTearing ? 'var(--bad)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.hotTearing ? 'Lower RPM' : 'Met'}
                  </td>
                </tr>
                <tr className="clickable" onClick={() => onInspect('t_pour')}>
                  <td>Pouring Rate (Anti-Cold Shut)</td>
                  <td className="mono">Q &gt; {(calc.vLiqReqCm3 / calc.tSolidS).toFixed(0)} cm³/s</td>
                  <td style={{ color: calc.defects.coldShut ? 'var(--bad)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.coldShut ? 'Widen Spout' : 'Met'}
                  </td>
                </tr>
                <tr className="clickable" onClick={() => onInspect('allow_id')}>
                  <td>Bore Dross Allowance</td>
                  <td className="mono">a_ID ≥ 3.0 mm radial</td>
                  <td style={{ color: calc.defects.drossMarginWarn ? 'var(--warn)' : 'var(--good)', fontWeight: 650 }}>
                    {calc.defects.drossMarginWarn ? 'Increase a_ID' : 'Met'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Authoritative References Register */}
      <div className="surface-card">
        <div className="surface-head">
          <div>
            <div className="eyebrow">Zero Arbitrary Inputs</div>
            <h3 style={{ marginTop: '0.18rem' }}>Verified Assumptions &amp; Authoritative Handbook References</h3>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Adopted Value / Equation</th>
                <th>Authoritative Reference</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Material (UNS C12200)</strong></td>
                <td>Cu ≥ 99.90%, P 0.015–0.040%, ρ_s = 8.94 g/cm³, T_m = 1083 °C, k = 339 W/(m·K)</td>
                <td>ASTM B88 / B75 · Copper Development Association (CDA)</td>
              </tr>
              <tr>
                <td><strong>Target Tube Size</strong></td>
                <td>ASTM B88 Nominal 4&Prime; Solar Header OD = 104.78 mm (4.125 in), L = 1000 mm, t_fin = 5.0 mm</td>
                <td>ASTM B88 Seamless Copper Water Tube · ICS Solar Collector Spec</td>
              </tr>
              <tr>
                <td><strong>Shrinkage &amp; Allowances</strong></td>
                <td>Solidification 4.5% + Solid 7.5% (ρ_s/ρ_l = 1.115), Linear α = 2.1%; a_OD = 1.5 mm, a_ID = 3.0 mm</td>
                <td>Groover Table 10.1 · ASM Handbook Vol. 15 (Centrifugal Casting)</td>
              </tr>
              <tr>
                <td><strong>Rotation &amp; G-Factor</strong></td>
                <td>GF = 60–80 G horizontal; N = (30/π)√(2g·GF/D_o) → 1116 RPM (GF_OD = 75 G, GF_ID = 61.8 G)</td>
                <td>Groover, Fundamentals of Modern Manufacturing, Ch. 11 (Eq. 11.2–11.3)</td>
              </tr>
              <tr>
                <td><strong>Thermal &amp; Solidification</strong></td>
                <td>T_pour = 1170 °C (ΔT = 87 °C), H13 mold preheat 220 °C + 0.5 mm zircon wash (h_i = 1500 W/m²·K)</td>
                <td>ASM Handbook Vol. 15 · Chvorinov (1940) + Campbell Interfacial Model</td>
              </tr>
              <tr>
                <td><strong>Melting Energy &amp; Flow</strong></td>
                <td>Groover Eq. 10.1 (0.182 kWh/kg theo ÷ η = 65% = 0.280 kWh/kg); Bernoulli spout flow (C_d = 0.80)</td>
                <td>Groover Ch. 10 (Eq. 10.1) · ASM Handbook Vol. 15 · ISO 22400 (OEE)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
