import React, { useRef } from 'react';
import { FileCheck2, FileDown, GitCompareArrows, Palette, ZoomIn, ZoomOut } from 'lucide-react';
import { ComputedProcess, SpaceId, ThemeId } from '../engine/types';

interface HeaderBarProps {
  activeSpace: SpaceId;
  onSelectSpace: (space: SpaceId) => void;
  theme: ThemeId;
  onCycleTheme: () => void;
  fontScale: number;
  onFontScale: (pct: number) => void;
  onExportPdf: () => void;
  onOpenCompare: () => void;
  onOpenMtr: () => void;
  onToggleSecretDefense: () => void;
  calc: ComputedProcess;
}

const SPACES: { id: SpaceId; num: string; label: string; inspect: string }[] = [
  { id: 'factory', num: '01', label: 'Factory Line 3D', inspect: 'part_mold' },
  { id: 'cad', num: '02', label: 'Tube CAD & Grain', inspect: 'do_fin' },
  { id: 'solver', num: '03', label: 'Equation Solver', inspect: 'rpm' },
  { id: 'alloys', num: '04', label: 'Alloy Directory', inspect: 'alloy' },
  { id: 'verdict', num: '05', label: 'Verdict & Report', inspect: 'verdict_banner' },
];

const THEME_LABELS: Record<ThemeId, string> = {
  dark: 'Obsidian',
  light: 'Ivory',
  blue: 'Blueprint',
};

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeSpace,
  onSelectSpace,
  theme,
  onCycleTheme,
  fontScale,
  onFontScale,
  onExportPdf,
  onOpenCompare,
  onOpenMtr,
  onToggleSecretDefense,
  calc,
}) => {
  const clickTimestamps = useRef<number[]>([]);

  const handleEmblemClick = () => {
    const now = Date.now();
    clickTimestamps.current = clickTimestamps.current.filter((t) => now - t < 900);
    clickTimestamps.current.push(now);
    if (clickTimestamps.current.length >= 3) {
      clickTimestamps.current = [];
      onToggleSecretDefense();
    }
  };

  const pillClass = calc.hasCriticalDefect ? 'bad' : calc.suitable ? 'ok' : 'warn';
  const pillText = calc.hasCriticalDefect
    ? 'Defect Alarm'
    : calc.suitable
      ? 'Nominal'
      : 'Margin Caution';

  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand-wrap">
            <div
              className="brand-emblem"
              onClick={handleEmblemClick}
              title="ME315 HCC Copper Digital Twin"
              role="button"
              tabIndex={0}
              aria-label="ME315 HCC Emblem"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEmblemClick();
              }}
            >
              HCC
            </div>
            <div className="brand-title" data-inspect="alloy">
              <h1>ME315 · Horizontal Centrifugal Casting</h1>
              <p>
                {calc.alloy.name} · {calc.alloy.uns} · ASTM B88 4&Prime; Solar Header
              </p>
            </div>
          </div>

          <div className="header-tools">
            <span className={`status-pill ${pillClass}`} data-inspect="verdict_banner" aria-live="polite">
              <span className="dot" />
              {pillText}
            </span>

            <button
              className="btn-sm"
              data-inspect="mtr_report"
              onClick={onOpenMtr}
              title="Open Official Mill Test Report (ASTM B88 / EN 10204 3.1)"
            >
              <FileCheck2 size={14} /> MTR
            </button>

            <button
              className="btn-sm"
              data-inspect="process_compare"
              onClick={onOpenCompare}
              title="Compare HCC vs Continuous Casting vs Sand Casting"
            >
              <GitCompareArrows size={14} /> Compare
            </button>

            <div className="text-scale-group" role="group" aria-label="Text size">
              <button onClick={() => onFontScale(fontScale - 10)} aria-label="Decrease text size">
                <ZoomOut size={13} />
              </button>
              <span className="text-scale-val mono">{fontScale}%</span>
              <button onClick={() => onFontScale(fontScale + 10)} aria-label="Increase text size">
                <ZoomIn size={13} />
              </button>
            </div>

            <button className="btn-sm" data-inspect="theme_switch" onClick={onCycleTheme} title="Switch visual theme">
              <Palette size={14} /> {THEME_LABELS[theme]}
            </button>

            <button
              className="btn-primary btn-sm"
              data-inspect="pdf_export"
              onClick={onExportPdf}
              title="Print or Save A4 Engineering Report"
            >
              <FileDown size={14} /> PDF
            </button>
          </div>
        </div>
      </header>

      <nav className="nav-strip no-print" role="tablist" aria-label="Engineering Spaces">
        <div className="nav-inner">
          <div className="tab-list">
            {SPACES.map((sp) => (
              <button
                key={sp.id}
                role="tab"
                aria-selected={activeSpace === sp.id}
                className="tab-btn"
                data-inspect={sp.inspect}
                onClick={() => onSelectSpace(sp.id)}
              >
                <span className="tab-num">{sp.num}</span> {sp.label}
              </button>
            ))}
          </div>
          <span className="nav-hint">Click any figure or 3D assembly for handbook formula</span>
        </div>
      </nav>
    </>
  );
};
