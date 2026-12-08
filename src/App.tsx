import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { DefenseDrawer } from './components/DefenseDrawer';
import { HeaderBar } from './components/HeaderBar';
import { ProcessCompareModal } from './components/ProcessCompareModal';
import { ReferencePopover } from './components/ReferencePopover';
import { computeHCCProcess, DEFAULT_INPUTS } from './engine/physics';
import { AlloySpec, ProcessInputs, SpaceId, ThemeId } from './engine/types';
import { AlloySpace } from './spaces/AlloySpace';
import { FactoryLineSpace } from './spaces/FactoryLineSpace';
import { SolverSpace } from './spaces/SolverSpace';
import { TubeCadSpace } from './spaces/TubeCadSpace';
import { VerdictSpace } from './spaces/VerdictSpace';

const THEMES: ThemeId[] = ['dark', 'light', 'blue'];

export const App: React.FC = () => {
  const [activeSpace, setActiveSpace] = useState<SpaceId>('factory');
  const [inputs, setInputs] = useState<ProcessInputs>(DEFAULT_INPUTS);
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem('me315_hcc_theme') as ThemeId | null;
      return saved && THEMES.includes(saved) ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [fontScale, setFontScale] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem('me315_hcc_fs'));
      return n >= 90 && n <= 160 ? n : 100;
    } catch {
      return 100;
    }
  });

  // Normal-mode "Why This Number?" popover
  const [refKey, setRefKey] = useState<string | null>(null);
  // Process comparison modal (HCC vs Continuous Casting)
  const [compareOpen, setCompareOpen] = useState(false);
  // Secret Arabic Defense Mode (Shift + D or triple-click brand emblem; Esc to exit)
  const [defenseOpen, setDefenseOpen] = useState(false);
  const [defenseKey, setDefenseKey] = useState<string>('rpm');

  const calc = useMemo(() => computeHCCProcess(inputs), [inputs]);

  // Apply theme & text scale to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('me315_hcc_theme', theme);
    } catch {
      /* offline private mode safe */
    }
  }, [theme]);

  useEffect(() => {
    const clamped = Math.max(90, Math.min(160, Math.round(fontScale / 5) * 5));
    document.documentElement.style.setProperty('--fs', `${(15 * clamped) / 100}px`);
    try {
      localStorage.setItem('me315_hcc_fs', String(clamped));
    } catch {
      /* ignore */
    }
  }, [fontScale]);

  useEffect(() => {
    document.body.classList.toggle('defense-mode', defenseOpen);
  }, [defenseOpen]);

  // Global keyboard shortcuts: Shift+D toggles Secret Defense Mode, Esc closes overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (!inField && e.shiftKey && (e.key === 'D' || e.key === 'd' || e.code === 'KeyD')) {
        e.preventDefault();
        setRefKey(null);
        setDefenseOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (refKey) setRefKey(null);
        else if (compareOpen) setCompareOpen(false);
        else if (defenseOpen) setDefenseOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [refKey, compareOpen, defenseOpen]);

  const handlePatchInputs = useCallback((patch: Partial<ProcessInputs>) => {
    setInputs((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetDefaults = useCallback(() => {
    setInputs(DEFAULT_INPUTS);
  }, []);

  const handleApplyAlloy = useCallback((alloy: AlloySpec) => {
    setInputs((prev) => ({
      ...prev,
      alloyId: alloy.id,
      tPourC: alloy.tPourRec,
    }));
  }, []);

  const handleInspect = useCallback(
    (key: string) => {
      if (defenseOpen) {
        setDefenseKey(key);
      } else {
        setRefKey(key);
      }
    },
    [defenseOpen]
  );

  const handleCycleTheme = useCallback(() => {
    setTheme((prev) => THEMES[(THEMES.indexOf(prev) + 1) % THEMES.length]);
  }, []);

  const handleExportPdf = useCallback(() => {
    setActiveSpace('verdict');
    setTimeout(() => window.print(), 180);
  }, []);

  return (
    <>
      <HeaderBar
        activeSpace={activeSpace}
        onSelectSpace={setActiveSpace}
        theme={theme}
        onCycleTheme={handleCycleTheme}
        fontScale={fontScale}
        onFontScale={(pct) => setFontScale(Math.max(90, Math.min(160, pct)))}
        onExportPdf={handleExportPdf}
        onOpenCompare={() => setCompareOpen(true)}
        onToggleSecretDefense={() => {
          setRefKey(null);
          setDefenseOpen((prev) => !prev);
        }}
        calc={calc}
      />

      <main className={`app-main ${defenseOpen ? 'defense-open' : ''}`}>
        {activeSpace === 'factory' && (
          <FactoryLineSpace
            inputs={inputs}
            calc={calc}
            onPatchInputs={handlePatchInputs}
            onResetDefaults={handleResetDefaults}
            onInspect={handleInspect}
          />
        )}
        {activeSpace === 'cad' && (
          <TubeCadSpace inputs={inputs} calc={calc} onInspect={handleInspect} />
        )}
        {activeSpace === 'solver' && (
          <SolverSpace
            inputs={inputs}
            calc={calc}
            onPatchInputs={handlePatchInputs}
            onResetDefaults={handleResetDefaults}
            onInspect={handleInspect}
          />
        )}
        {activeSpace === 'alloys' && (
          <AlloySpace
            calc={calc}
            onApplyAlloy={handleApplyAlloy}
            onOpenCompare={() => setCompareOpen(true)}
            onInspect={handleInspect}
          />
        )}
        {activeSpace === 'verdict' && (
          <VerdictSpace
            inputs={inputs}
            calc={calc}
            onExportPdf={handleExportPdf}
            onInspect={handleInspect}
          />
        )}

        <footer className="hint-text" style={{ textAlign: 'center', marginTop: '1.8rem' }}>
          ME315 Manufacturing Processes &amp; Engineering Materials · Horizontal Centrifugal Casting (HCC) 3D Digital Twin ·
          100% Offline Self-Contained Bundle · Verified against ASTM B88/B75, ASM Handbook Vol. 15, CDA &amp; Groover
        </footer>
      </main>

      {/* Normal-mode English "Why This Number?" Reference Popover */}
      <ReferencePopover
        inspectKey={refKey}
        inputs={inputs}
        calc={calc}
        onClose={() => setRefKey(null)}
      />

      {/* Academic HCC vs Continuous Casting Comparison Modal */}
      <ProcessCompareModal open={compareOpen} onClose={() => setCompareOpen(false)} />

      {/* Secret Arabic Defense Inspector Drawer (Shift + D or triple-click HCC emblem) */}
      <DefenseDrawer
        open={defenseOpen}
        selectedKey={defenseKey}
        inputs={inputs}
        calc={calc}
        onSelectKey={setDefenseKey}
        onClose={() => setDefenseOpen(false)}
      />

      {defenseOpen && (
        <div className="secret-pill no-print">
          <ShieldCheck size={14} /> وضع الشرح السري نشط · المس أي رقم أو جزء 3D · Esc للإغلاق
        </div>
      )}
    </>
  );
};

export default App;
