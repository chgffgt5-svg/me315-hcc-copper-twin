import React, { useEffect, useRef, useState } from 'react';
import {
  FileCheck2,
  FileDown,
  GitCompareArrows,
  Menu,
  Palette,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ComputedProcess, SpaceId, ThemeId } from '../engine/types';

export type SecretTriggerMode = 'single' | 'double';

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
  // Secret Mode state driven by the discreet '.' button after PDF
  secretEnabled: boolean;
  secretTrigger: SecretTriggerMode;
  onSetSecretEnabled: (enabled: boolean) => void;
  onSetSecretTrigger: (mode: SecretTriggerMode) => void;
  onOpenSecretDrawer: () => void;
  calc: ComputedProcess;
}

const SPACES: { id: SpaceId; num: string; label: string; sub: string; inspect: string }[] = [
  { id: 'factory', num: '01', label: 'Factory Line 3D', sub: 'Live De Lavaud HCC & Hydro Test', inspect: 'part_mold' },
  { id: 'cad', num: '02', label: 'Tube CAD & Grain', sub: 'Specimen Cutaway & Microstructure', inspect: 'do_fin' },
  { id: 'solver', num: '03', label: 'Equation Solver', sub: '4 Core Laws & Suitability Gates', inspect: 'rpm' },
  { id: 'alloys', num: '04', label: 'Alloy Directory', sub: 'UNS C12200 vs Casting Alloys', inspect: 'alloy' },
  { id: 'verdict', num: '05', label: 'Verdict & Report', sub: 'Executive Summary & A4 PDF', inspect: 'verdict_banner' },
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
  secretEnabled,
  secretTrigger,
  onSetSecretEnabled,
  onSetSecretTrigger,
  onOpenSecretDrawer,
  calc,
}) => {
  const [navOpen, setNavOpen] = useState(false);
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [dotMenuOpen, setDotMenuOpen] = useState(false);
  const dotClicksRef = useRef<number[]>([]);
  const dotWrapRef = useRef<HTMLDivElement | null>(null);

  const activeSpaceObj = SPACES.find((s) => s.id === activeSpace) ?? SPACES[0];

  // Close dot menu when clicking outside
  useEffect(() => {
    if (!dotMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dotWrapRef.current && !dotWrapRef.current.contains(e.target as Node)) {
        setDotMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [dotMenuOpen]);

  // Discreet '.' button logic:
  // - Before unlock: requires 3 rapid clicks to activate Secret Mode & open option menu (Single vs Double Click).
  // - Once unlocked: a single click on '.' toggles the compact ON/OFF + mode menu cleanly!
  const handleSecretDotClick = () => {
    if (secretUnlocked || secretEnabled) {
      setDotMenuOpen((o) => !o);
      return;
    }
    const now = Date.now();
    dotClicksRef.current = dotClicksRef.current.filter((t) => now - t < 1100);
    dotClicksRef.current.push(now);
    if (dotClicksRef.current.length >= 3) {
      dotClicksRef.current = [];
      setSecretUnlocked(true);
      onSetSecretEnabled(true);
      setDotMenuOpen(true);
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
            <button
              className="btn-icon"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation menu"
              title="Open Engineering Spaces Menu"
              style={{ width: 36, height: 36, minHeight: 36 }}
            >
              <Menu size={18} />
            </button>

            <div
              className="brand-emblem"
              onClick={() => setNavOpen(true)}
              title="ME315 HCC Copper Digital Twin"
              role="button"
              tabIndex={0}
              aria-label="ME315 HCC Emblem"
              onKeyDown={(e) => {
                if (e.key === 'Enter') setNavOpen(true);
              }}
            >
              HCC
            </div>
            <div className="brand-title" data-inspect="alloy">
              <h1>ME315 · Horizontal Centrifugal Casting</h1>
              <p>
                <span className="mono" style={{ color: 'var(--copper-bright)' }}>{activeSpaceObj.num}</span>{' '}
                {activeSpaceObj.label} · {calc.alloy.name} · ASTM B88 4&Prime;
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

            {/* Discreet '.' Secret Defense Trigger right after PDF */}
            <div className="secret-dot-wrap" ref={dotWrapRef}>
              <button
                className={`secret-dot-btn ${secretEnabled ? 'armed' : ''}`}
                onClick={handleSecretDotClick}
                aria-label="Inspector point"
                title="."
              >
                .
              </button>

              {dotMenuOpen && (
                <div className="secret-dot-menu" role="menu" aria-label="إعدادات الوضع السري">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.82rem', color: 'var(--copper-bright)' }}>الوضع السري (ME315)</strong>
                    <button
                      className={`btn-sm ${secretEnabled ? 'btn-primary' : 'btn-subtle'}`}
                      onClick={() => onSetSecretEnabled(!secretEnabled)}
                      style={{ minHeight: 26, padding: '0.15rem 0.55rem', fontSize: '0.74rem' }}
                    >
                      {secretEnabled ? 'ON · نشط' : 'OFF · متوقف'}
                    </button>
                  </div>

                  <div style={{ fontSize: '0.73rem', color: 'var(--ink-dim)' }}>طريقة فتح شرح أي عنصر:</div>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      className={`btn-sm ${secretTrigger === 'double' ? 'btn-active' : 'btn-subtle'}`}
                      style={{ flex: 1, fontSize: '0.74rem' }}
                      onClick={() => {
                        onSetSecretTrigger('double');
                        onSetSecretEnabled(true);
                      }}
                    >
                      ضغطتين (موصى به)
                    </button>
                    <button
                      className={`btn-sm ${secretTrigger === 'single' ? 'btn-active' : 'btn-subtle'}`}
                      style={{ flex: 1, fontSize: '0.74rem' }}
                      onClick={() => {
                        onSetSecretTrigger('single');
                        onSetSecretEnabled(true);
                      }}
                    >
                      ضغطة واحدة
                    </button>
                  </div>

                  <button
                    className="btn-sm btn-subtle"
                    style={{ width: '100%', fontSize: '0.75rem' }}
                    onClick={() => {
                      onSetSecretEnabled(true);
                      onOpenSecretDrawer();
                      setDotMenuOpen(false);
                    }}
                  >
                    فتح درج الشرح والأسئلة الآن
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Clean Slide-Out Navigation Drawer (☰) for the 5 Engineering Spaces */}
      {navOpen && (
        <>
          <div className="nav-drawer-backdrop no-print" onClick={() => setNavOpen(false)} />
          <aside className="nav-drawer no-print" aria-label="Engineering Spaces Navigation">
            <div className="nav-drawer-head">
              <div>
                <div className="eyebrow" style={{ color: 'var(--copper-bright)' }}>ME315 Digital Twin</div>
                <strong style={{ fontSize: '0.96rem' }}>Engineering Spaces</strong>
              </div>
              <button className="btn-icon" onClick={() => setNavOpen(false)} aria-label="Close navigation menu">
                <X size={16} />
              </button>
            </div>

            {SPACES.map((sp) => (
              <button
                key={sp.id}
                role="tab"
                aria-selected={activeSpace === sp.id}
                className="nav-drawer-item"
                data-inspect={sp.inspect}
                onClick={() => {
                  onSelectSpace(sp.id);
                  setNavOpen(false);
                }}
              >
                <span className="tab-num mono">{sp.num}</span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}>
                  <span>{sp.label}</span>
                  <small style={{ fontSize: '0.71rem', color: 'var(--ink-muted)', fontWeight: 400 }}>{sp.sub}</small>
                </span>
              </button>
            ))}

            <div style={{ marginTop: 'auto', paddingTop: '0.8rem', borderTop: '1px solid var(--border)', fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
              UNS C12200 DHP Copper · ASTM B88 4&Prime; · ASM Handbook Vol. 15 · Groover Ch. 10 &amp; 11
            </div>
          </aside>
        </>
      )}
    </>
  );
};
