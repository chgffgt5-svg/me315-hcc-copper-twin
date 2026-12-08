import React, { useRef } from 'react';
import { FileDown, GitCompareArrows, Palette, ZoomIn, ZoomOut } from 'lucide-react';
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
  onToggleSecretDefense: () => void;
  calc: ComputedProcess;
}

const SPACES: { id: SpaceId; num: string; label: string }[] = [
  { id: 'factory', num: '01', label: 'Factory Line 3D' },
  { id: 'cad', num: '02', label: 'Tube CAD & Grain' },
  { id: 'solver', num: '03', label: 'Equation Solver' },
  { id: 'alloys', num: '04', label: 'Alloy Directory' },
  { id: 'verdict', num: '05', label: 'Verdict & Report' },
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
            <div className="brand-title">
              <h1>ME315 · Horizontal Centrifugal Casting</h1>
              <p>
                {calc.alloy.name} · {calc.alloy.uns} · ASTM B88 4&Prime; Solar Header
              </p>
            </div>
          </div>

          <div className="header-tools">
            <span className={`status-pill ${pillClass}`} aria-live="polite">
              <span className="dot" />
              {pillText}
            </span>

            <button className="btn-sm" onClick={onOpenCompare} title="Compare HCC vs Continuous Casting vs Sand Casting">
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

            <button className="btn-sm" onClick={onCycleTheme} title="Switch visual theme">
              <Palette size={14} /> {THEME_LABELS[theme]}
            </button>

            <button className="btn-primary btn-sm" onClick={onExportPdf} title="Print or Save A4 Engineering Report">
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
