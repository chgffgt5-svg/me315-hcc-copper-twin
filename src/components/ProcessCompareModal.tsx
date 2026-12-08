import React from 'react';
import { GitCompareArrows, X } from 'lucide-react';
import { PROCESS_COMPARISON } from '../data/processComparison';

interface ProcessCompareModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProcessCompareModal: React.FC<ProcessCompareModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="HCC vs Continuous Casting Comparison">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.8rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GitCompareArrows size={19} color="var(--copper-bright)" />
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
              Process Selection Matrix: HCC vs. Continuous Casting vs. Sand Casting
            </h2>
          </div>
          <button className="btn-sm" onClick={onClose} aria-label="Close comparison">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0 0 0.85rem', fontSize: '0.86rem', color: 'var(--ink-dim)' }}>
          Engineering justification for solar water heater UNS C12200 copper piping: <strong>Horizontal Centrifugal Casting (HCC)</strong> excels at producing thick-walled collector headers, manifolds, and hollow mother shells (Ø60–300 mm, wall ≥ 6 mm as-cast) with zero sand cores and 97% as-cast metal yield, whereas <strong>Horizontal Continuous Casting + Cold Drawing</strong> is selected for mass-producing thin-walled capillary riser tubes (Ø10–22 mm, wall &lt; 1.2 mm).
        </p>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '17%' }}>Engineering Criterion</th>
                <th style={{ width: '29%', color: 'var(--copper-bright)' }}>Horizontal Centrifugal Casting (HCC — Selected)</th>
                <th style={{ width: '28%', color: 'var(--accent)' }}>Continuous Casting + Cold Drawing</th>
                <th style={{ width: '26%' }}>Static Sand Casting (Phase 1)</th>
              </tr>
            </thead>
            <tbody>
              {PROCESS_COMPARISON.map((row) => (
                <tr key={row.criterion}>
                  <td><strong>{row.criterion}</strong></td>
                  <td>{row.hcc}</td>
                  <td>{row.continuous}</td>
                  <td style={{ color: 'var(--ink-dim)' }}>{row.sand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="hint-text" style={{ marginTop: '0.75rem' }}>
          References: ASM Handbook Vol. 15 (Casting — Centrifugal &amp; Continuous Casting of Copper Alloys); Groover, Fundamentals of Modern Manufacturing (Ch. 11); ASTM B88 / B75.
        </p>
      </div>
    </div>
  );
};
