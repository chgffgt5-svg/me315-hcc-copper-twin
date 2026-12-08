import React, { useState } from 'react';
import { Check, GitCompareArrows, Search } from 'lucide-react';
import { ALLOYS } from '../engine/alloys';
import { AlloySpec, ComputedProcess } from '../engine/types';

interface AlloySpaceProps {
  calc: ComputedProcess;
  onApplyAlloy: (alloy: AlloySpec) => void;
  onOpenCompare: () => void;
  onInspect: (key: string) => void;
}

export const AlloySpace: React.FC<AlloySpaceProps> = ({
  calc,
  onApplyAlloy,
  onOpenCompare,
  onInspect,
}) => {
  const [family, setFamily] = useState<'All' | 'Copper' | 'Aluminum' | 'Steel'>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(calc.alloy.id);

  const filtered = ALLOYS.filter((a) => {
    const famOk = family === 'All' || a.family === family;
    const q = query.trim().toLowerCase();
    const qOk = !q || `${a.name} ${a.uns} ${a.composition} ${a.use} ${a.family}`.toLowerCase().includes(q);
    return famOk && qOk;
  });

  const selected = ALLOYS.find((a) => a.id === selectedId) ?? calc.alloy;

  return (
    <section aria-label="Copper and Alloy Directory" className="deck-stack">
      <div className="space-header">
        <div className="space-title-group">
          <div className="eyebrow">04 · Material Selection Benchmark</div>
          <h2>Copper &amp; Casting Alloy Directory</h2>
          <div className="space-sub">
            Compare UNS C12200 against C11000 ETP, cast bronzes, aluminum, and steels — click any row to inspect or apply live
          </div>
        </div>
        <button className="btn-sm btn-active" onClick={onOpenCompare}>
          <GitCompareArrows size={14} /> HCC vs. Continuous Casting
        </button>
      </div>

      <div className="surface-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', marginBottom: '0.9rem' }}>
          {(['All', 'Copper', 'Aluminum', 'Steel'] as const).map((f) => (
            <button
              key={f}
              className={`btn-sm ${family === f ? 'btn-primary' : 'btn-subtle'}`}
              onClick={() => setFamily(f)}
            >
              {f} ({f === 'All' ? ALLOYS.length : ALLOYS.filter((a) => a.family === f).length})
            </button>
          ))}
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '320px', marginLeft: 'auto' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: '0.68rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
            />
            <input
              type="search"
              placeholder="Search alloy, UNS, solar use..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: '100%', paddingLeft: '2rem' }}
            />
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Family</th>
                <th>Alloy Designation</th>
                <th>Composition</th>
                <th className="num">ρ_s (g/cm³)</th>
                <th className="num">k (W/m·K)</th>
                <th className="num">Pour (°C)</th>
                <th className="num">As-Cast Mass</th>
                <th>Solar Fit</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const castMass = (calc.vCastCm3 * a.rhoSolid) / 1000;
                const isActive = a.id === calc.alloy.id;
                const isSel = a.id === selected.id;
                return (
                  <tr
                    key={a.id}
                    className={`clickable ${isSel ? 'selected' : ''}`}
                    onClick={() => setSelectedId(a.id)}
                  >
                    <td style={{ color: 'var(--ink-dim)' }}>{a.family}</td>
                    <td>
                      <strong>{a.name}</strong>
                      {isActive && (
                        <span
                          className="mono"
                          style={{
                            marginLeft: '0.45rem',
                            fontSize: '0.66rem',
                            padding: '0.1rem 0.42rem',
                            borderRadius: '999px',
                            background: 'var(--good-soft)',
                            color: 'var(--good)',
                            fontWeight: 700,
                          }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td style={{ color: 'var(--ink-dim)', fontSize: '0.78rem' }}>{a.composition}</td>
                    <td className="num">{a.rhoSolid.toFixed(2)}</td>
                    <td className="num">{a.kThermal}</td>
                    <td className="num">{a.tPourRange}</td>
                    <td className="num">{castMass.toFixed(2)} kg</td>
                    <td>
                      <span
                        className={`status-pill ${
                          a.solarSuitability === 'Selected'
                            ? 'ok'
                            : a.solarSuitability === 'Alternative'
                              ? 'warn'
                              : 'bad'
                        }`}
                        style={{ padding: '0.14rem 0.52rem', fontSize: '0.66rem' }}
                      >
                        {a.solarSuitability}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Alloy Detail Sheet */}
      <div className="surface-card two-col" data-inspect="alloy">
        <div>
          <div className="eyebrow">Selected Specification</div>
          <h3 style={{ margin: '0.2rem 0 0.75rem', fontSize: '1.08rem', color: 'var(--copper-bright)' }}>
            {selected.name}
          </h3>
          <table className="data-table">
            <tbody>
              <tr><td>Standard Designation</td><td className="num">{selected.uns}</td></tr>
              <tr><td>Solid / Liquid Density</td><td className="num">{selected.rhoSolid} / {selected.rhoLiquid} g/cm³</td></tr>
              <tr><td>Liquidus / Recommended Pour</td><td className="num">{selected.tMelt} °C / {selected.tPourRec} °C</td></tr>
              <tr><td>Thermal Conductivity k</td><td className="num"><strong>{selected.kThermal} W/(m·K)</strong></td></tr>
              <tr><td>Linear Solid Contraction α</td><td className="num">{selected.linearShrinkagePct}%</td></tr>
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.85rem' }}>
          <div>
            <p style={{ margin: '0 0 0.55rem', fontSize: '0.87rem' }}>
              <strong>Typical Use:</strong> {selected.use}
            </p>
            <p style={{ margin: '0 0 0.55rem', fontSize: '0.87rem', color: 'var(--ink-dim)' }}>
              <strong>Metallurgical Rationale:</strong> {selected.castingNote}
            </p>
            <p className="hint-text">
              <strong>Reference:</strong> {selected.reference}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button className="btn-primary btn-sm" onClick={() => onApplyAlloy(selected)}>
              <Check size={14} /> Apply {selected.id} to Live Factory
            </button>
            <button className="btn-sm" onClick={() => onInspect('alloy')}>
              Why UNS C12200?
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
