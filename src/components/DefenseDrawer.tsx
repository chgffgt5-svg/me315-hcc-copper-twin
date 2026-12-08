import React, { useState } from 'react';
import { BookMarked, HelpCircle, ShieldCheck, X } from 'lucide-react';
import { INSPECTOR_KNOWLEDGE, PROFESSOR_QA } from '../data/inspectorKnowledge';
import { ComputedProcess, ProcessInputs } from '../engine/types';

interface DefenseDrawerProps {
  open: boolean;
  selectedKey: string;
  inputs: ProcessInputs;
  calc: ComputedProcess;
  onSelectKey: (key: string) => void;
  onClose: () => void;
}

export const DefenseDrawer: React.FC<DefenseDrawerProps> = ({
  open,
  selectedKey,
  inputs,
  calc,
  onSelectKey,
  onClose,
}) => {
  const [tab, setTab] = useState<'charter' | 'qa'>('charter');
  if (!open) return null;

  const entry = INSPECTOR_KNOWLEDGE[selectedKey] ?? INSPECTOR_KNOWLEDGE.rpm;
  const allEntries = Object.values(INSPECTOR_KNOWLEDGE);

  return (
    <aside className="defense-drawer" aria-label="وضع الشرح والمناقشة السري">
      <div className="defense-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--copper-bright)', fontSize: '0.8rem', fontWeight: 700 }}>
            <ShieldCheck size={16} /> وضع الشرح والمناقشة السري (ME315)
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-dim)', marginTop: '0.18rem' }}>
            المس أي مربع أو زر أو شريط أو جزء 3D في الشاشة لعرض شرحه فوراً · Esc للإغلاق
          </div>
        </div>
        <button className="btn-icon" onClick={onClose} aria-label="إغلاق الوضع السري">
          <X size={15} />
        </button>
      </div>

      <div className="defense-tabs">
        <button
          className={`btn-sm ${tab === 'charter' ? 'btn-primary' : 'btn-subtle'}`}
          style={{ flex: 1 }}
          onClick={() => setTab('charter')}
        >
          <BookMarked size={14} /> شرح العنصر ({allEntries.length})
        </button>
        <button
          className={`btn-sm ${tab === 'qa' ? 'btn-primary' : 'btn-subtle'}`}
          style={{ flex: 1 }}
          onClick={() => setTab('qa')}
        >
          <HelpCircle size={14} /> أسئلة الدكتور ({PROFESSOR_QA.length})
        </button>
      </div>

      {tab === 'charter' ? (
        <div className="defense-body">
          <label style={{ fontSize: '0.78rem', color: 'var(--ink-dim)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <span>تبديل سريع لأي مربع أو زر أو جزء 3D ({allEntries.length} عنصر مغطى 100%):</span>
            <select value={entry.key} onChange={(e) => onSelectKey(e.target.value)}>
              {allEntries.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.enTitle}
                </option>
              ))}
            </select>
          </label>

          <div className="term-box">ترجمة المصطلح: {entry.arTerm}</div>

          <div className="defense-block">
            <h4>1. ما هو هذا المربع / العنصر؟</h4>
            <p>{entry.arWhat}</p>
          </div>

          <div className="defense-block">
            <h4>2. ما وظيفته في خط الإنتاج؟</h4>
            <p>{entry.arWhy}</p>
          </div>

          <div className="defense-block">
            <h4>3. على ماذا يعتمد / ما قانونه؟</h4>
            <p style={{ marginBottom: '0.45rem' }}>{entry.arDependsOn}</p>
            <div className="ltr-code" style={{ marginBottom: '0.35rem', color: 'var(--copper-bright)', fontWeight: 700 }}>
              {entry.liveValue(inputs, calc)}
            </div>
            <div className="ltr-code" style={{ marginBottom: '0.35rem' }}>
              {entry.enFormula}
            </div>
            <div className="ltr-code" style={{ color: 'var(--ink-dim)' }}>
              {entry.liveSubstitution(inputs, calc)}
            </div>
          </div>

          <div className="defense-block">
            <h4>4. ماذا يحدث لو غيّرناه؟</h4>
            <p>{entry.arWhatIf}</p>
          </div>

          <div className="defense-block">
            <h4>المرجع الرسمي والنطاق القياسي</h4>
            <div className="ltr-code" style={{ marginBottom: '0.3rem' }}>
              {entry.enRange}
            </div>
            <div className="ltr-code" style={{ color: 'var(--copper-bright)' }}>
              Ref: {entry.enReference}
            </div>
          </div>
        </div>
      ) : (
        <div className="defense-body">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-dim)' }}>
            أقوى {PROFESSOR_QA.length} أسئلة متوقعة في مناقشة ME315 مع الإجابة النموذجية والمرجع:
          </div>
          {PROFESSOR_QA.map((q, idx) => (
            <details key={q.id} className="qa-card" open={idx === 0}>
              <summary>
                <span style={{ color: 'var(--copper-bright)', marginLeft: '0.4rem' }}>س{idx + 1}:</span>
                {q.questionAr}
              </summary>
              <p>{q.answerAr}</p>
              <div className="ltr-code" style={{ marginTop: '0.45rem', fontSize: '0.73rem', color: 'var(--copper-bright)' }}>
                {q.reference}
              </div>
            </details>
          ))}
        </div>
      )}
    </aside>
  );
};
