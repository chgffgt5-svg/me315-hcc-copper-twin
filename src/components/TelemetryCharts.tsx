import React from 'react';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface TelemetryChartsProps {
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onInspect: (key: string) => void;
}

export const TelemetryCharts: React.FC<TelemetryChartsProps> = ({ inputs, calc, onInspect }) => {
  const gMax = 130;
  const pct = (g: number) => `${Math.max(0, Math.min(100, (g / gMax) * 100)).toFixed(1)}%`;

  const tSpan = Math.max(calc.tSolidS * 1.45, calc.tPourS * 1.35, 22);
  const w = 420;
  const h = 170;
  const padL = 44;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const tMinC = 200;
  const tMaxC = Math.max(inputs.tPourC + 80, calc.alloy.tMelt + 180);
  const xOf = (s: number) => padL + (Math.min(tSpan, Math.max(0, s)) / tSpan) * plotW;
  const yOf = (temp: number) =>
    padT + (1 - (Math.min(tMaxC, Math.max(tMinC, temp)) - tMinC) / (tMaxC - tMinC)) * plotH;

  const ptsOd: string[] = [];
  const ptsId: string[] = [];
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tSpan;
    const tMelt = calc.alloy.tMelt;
    const tOdFreeze = calc.tSolidS * 0.18;
    let tempOd: number;
    if (t < tOdFreeze) {
      tempOd = inputs.tPourC - ((inputs.tPourC - tMelt) * t) / Math.max(0.1, tOdFreeze);
    } else {
      const k = (t - tOdFreeze) / Math.max(1, calc.tSolidS * 1.2);
      tempOd = inputs.tMoldC + (tMelt - inputs.tMoldC) * Math.exp(-0.92 * k);
    }
    let tempId: number;
    if (t < calc.tSolidS * 0.45) {
      tempId = inputs.tPourC - ((inputs.tPourC - (tMelt + 8)) * t) / Math.max(0.1, calc.tSolidS * 0.45);
    } else if (t < calc.tSolidS) {
      const k = (t - calc.tSolidS * 0.45) / Math.max(0.1, calc.tSolidS * 0.55);
      tempId = tMelt + 8 * (1 - k);
    } else {
      const k = (t - calc.tSolidS) / Math.max(1, calc.tSolidS * 0.9);
      tempId = inputs.tMoldC + 140 + (tMelt - (inputs.tMoldC + 140)) * Math.exp(-0.85 * k);
    }
    ptsOd.push(`${xOf(t).toFixed(1)},${yOf(tempOd).toFixed(1)}`);
    ptsId.push(`${xOf(t).toFixed(1)},${yOf(tempId).toFixed(1)}`);
  }

  return (
    <div className="surface-card deck-stack" style={{ gap: '1.15rem' }}>
      {/* Section 1: G-Factor Operating Envelope */}
      <div
        data-inspect="gf_od"
        onClick={() =>
          onInspect(calc.defects.raining ? 'defect_raining' : calc.defects.hotTearing ? 'defect_tearing' : 'gf_od')
        }
        style={{ cursor: 'pointer' }}
      >
        <div className="surface-head" style={{ marginBottom: '0.55rem' }}>
          <div>
            <div className="eyebrow">Safe Operating Envelope</div>
            <h3 style={{ marginTop: '0.18rem' }}>G-Factor Window (ID vs. OD)</h3>
          </div>
          <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-dim)' }}>
            ID {calc.gfId.toFixed(1)} G · OD {calc.gfOd.toFixed(1)} G
          </span>
        </div>

        <div
          style={{
            position: 'relative',
            height: '16px',
            borderRadius: '999px',
            overflow: 'hidden',
            display: 'flex',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ width: pct(60), background: 'rgba(244, 63, 94, 0.28)' }} title="Raining < 60 G" />
          <div style={{ width: `${((80 - 60) / gMax) * 100}%`, background: 'rgba(52, 211, 153, 0.36)' }} title="Optimal 60–80 G" />
          <div style={{ width: `${((100 - 80) / gMax) * 100}%`, background: 'rgba(245, 158, 11, 0.28)' }} title="Caution 80–100 G" />
          <div style={{ flex: 1, background: 'rgba(244, 63, 94, 0.38)' }} title="Hot Tearing > 100 G" />

          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: pct(calc.gfId),
              width: '3px',
              background: '#f4f4f6',
              boxShadow: '0 0 8px rgba(255,255,255,0.6)',
            }}
            title={`GF_ID = ${calc.gfId.toFixed(1)} G`}
          />
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: pct(calc.gfOd),
              width: '3px',
              background: 'var(--copper-bright)',
              boxShadow: '0 0 8px var(--copper)',
            }}
            title={`GF_OD = ${calc.gfOd.toFixed(1)} G`}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.69rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--ink-muted)',
            marginTop: '0.38rem',
          }}
        >
          <span>&lt;60G Raining</span>
          <span style={{ color: 'var(--good)' }}>60–80G Optimal</span>
          <span>80–100G</span>
          <span>&gt;100G Tear</span>
        </div>
      </div>

      {/* Hairline divider */}
      <div style={{ borderTop: '1px solid var(--border)' }} />

      {/* Section 2: Directional Solidification Thermal Curve */}
      <div
        data-inspect="t_solid"
        onClick={() => onInspect(calc.defects.coldShut ? 'defect_coldshut' : 't_solid')}
        style={{ cursor: 'pointer' }}
      >
        <div className="surface-head" style={{ marginBottom: '0.5rem' }}>
          <div>
            <div className="eyebrow">Chvorinov Thermal Front</div>
            <h3 style={{ marginTop: '0.18rem' }}>Directional Cooling (OD → ID)</h3>
          </div>
          <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--copper-bright)' }}>
            t_pour {calc.tPourS.toFixed(1)}s / T_s {calc.tSolidS.toFixed(1)}s
          </span>
        </div>

        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <line
            x1={padL}
            y1={yOf(calc.alloy.tMelt)}
            x2={w - padR}
            y2={yOf(calc.alloy.tMelt)}
            stroke="var(--ink-muted)"
            strokeDasharray="4 4"
            strokeWidth="1"
            opacity="0.7"
          />
          <text
            x={w - padR - 4}
            y={yOf(calc.alloy.tMelt) - 5}
            textAnchor="end"
            fill="var(--ink-dim)"
            fontSize="9.5"
            fontFamily="monospace"
          >
            Liquidus {calc.alloy.tMelt} °C
          </text>

          <line
            x1={xOf(calc.tPourS)}
            y1={padT}
            x2={xOf(calc.tPourS)}
            y2={h - padB}
            stroke="var(--ink-dim)"
            strokeDasharray="3 3"
            strokeWidth="1.2"
          />
          <text x={xOf(calc.tPourS) + 4} y={padT + 10} fill="var(--ink-dim)" fontSize="9.5" fontFamily="monospace">
            t_pour
          </text>

          <line
            x1={xOf(calc.tSolidS)}
            y1={padT}
            x2={xOf(calc.tSolidS)}
            y2={h - padB}
            stroke={calc.defects.coldShut ? 'var(--bad)' : 'var(--good)'}
            strokeWidth="1.5"
          />
          <text
            x={xOf(calc.tSolidS) + 4}
            y={h - padB - 6}
            fill={calc.defects.coldShut ? 'var(--bad)' : 'var(--good)'}
            fontSize="9.5"
            fontFamily="monospace"
          >
            T_s
          </text>

          <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="var(--border-strong)" strokeWidth="1" />
          <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="var(--border-strong)" strokeWidth="1" />

          <polyline fill="none" stroke="var(--ink-dim)" strokeWidth="1.8" opacity="0.85" points={ptsOd.join(' ')} />
          <polyline fill="none" stroke="var(--copper-bright)" strokeWidth="2.4" points={ptsId.join(' ')} />

          <text x={4} y={padT + 8} fill="var(--ink-muted)" fontSize="9" fontFamily="monospace">
            {Math.round(tMaxC)}°
          </text>
          <text x={4} y={h - padB} fill="var(--ink-muted)" fontSize="9" fontFamily="monospace">
            {tMinC}°
          </text>
          <text x={padL} y={h - 6} fill="var(--ink-muted)" fontSize="9" fontFamily="monospace">
            0 s
          </text>
          <text x={w - padR - 26} y={h - 6} fill="var(--ink-muted)" fontSize="9" fontFamily="monospace">
            {tSpan.toFixed(0)} s
          </text>
        </svg>

        <div style={{ display: 'flex', gap: '1.1rem', fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '0.25rem', flexWrap: 'wrap' }}>
          <span>
            <i style={{ display: 'inline-block', width: 12, height: 2.5, background: 'var(--copper-bright)', marginRight: 6, verticalAlign: 'middle' }} />
            Inner Bore (Last to Freeze)
          </span>
          <span>
            <i style={{ display: 'inline-block', width: 12, height: 2, background: 'var(--ink-dim)', marginRight: 6, verticalAlign: 'middle' }} />
            Outer Mold Wall (Chill Zone)
          </span>
        </div>
      </div>
    </div>
  );
};
