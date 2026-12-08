import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { INSPECTOR_KNOWLEDGE } from '../data/inspectorKnowledge';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface ReferencePopoverProps {
  inspectKey: string | null;
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onClose: () => void;
}

export const ReferencePopover: React.FC<ReferencePopoverProps> = ({
  inspectKey,
  inputs,
  calc,
  onClose,
}) => {
  if (!inspectKey) return null;
  const entry = INSPECTOR_KNOWLEDGE[inspectKey];
  if (!entry) return null;

  return (
    <div className="ref-popover-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={entry.enTitle}>
      <div className="ref-popover" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--copper-bright)' }}>
              <BookOpen size={13} /> Standards &amp; Formula Reference
            </div>
            <h3 style={{ margin: '0.28rem 0 0', fontSize: '1.08rem', fontWeight: 650 }}>{entry.enTitle}</h3>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close reference">
            <X size={15} />
          </button>
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: '9px', padding: '0.68rem 0.85rem' }}>
            <div className="eyebrow">Live Dashboard Value</div>
            <div className="mono" style={{ fontSize: '1.08rem', fontWeight: 650, color: 'var(--ink)', marginTop: '0.18rem' }}>
              {entry.liveValue(inputs, calc)}
            </div>
          </div>

          <div>
            <div className="eyebrow">Standard Industrial Range</div>
            <div style={{ fontSize: '0.88rem', marginTop: '0.2rem', color: 'var(--ink)' }}>{entry.enRange}</div>
          </div>

          <div>
            <div className="eyebrow">Governing Equation &amp; Live Substitution</div>
            <div className="eq-formula">{entry.enFormula}</div>
            <div className="eq-sub">{entry.liveSubstitution(inputs, calc)}</div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.65rem', fontSize: '0.8rem', color: 'var(--ink-dim)' }}>
            <strong>Authoritative Source:</strong> {entry.enReference}
          </div>
        </div>
      </div>
    </div>
  );
};
