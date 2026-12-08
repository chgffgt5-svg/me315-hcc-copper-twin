import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { DefenseDrawer } from './components/DefenseDrawer';
import { HeaderBar, SecretTriggerMode } from './components/HeaderBar';
import { MillTestReportModal } from './components/MillTestReportModal';
import { ProcessCompareModal } from './components/ProcessCompareModal';
import { ReferencePopover } from './components/ReferencePopover';
import { computeHCCProcess, DEFAULT_INPUTS, evaluateHydrostaticTest, rpmForGfactor } from './engine/physics';
import { AlloySpec, ProcessInputs, SpaceId, ThemeId } from './engine/types';
import { AlloySpace } from './spaces/AlloySpace';
import { FactoryLineSpace, HydroTubeMode } from './spaces/FactoryLineSpace';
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

  // Hydrostatic Test Station state (shared live with Official Mill Test Report!)
  const [hydroPressureBar, setHydroPressureBar] = useState<number>(25);
  const [hydroTubeMode, setHydroTubeMode] = useState<HydroTubeMode>('comp40');

  // Modals & Popovers
  const [refKey, setRefKey] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [mtrOpen, setMtrOpen] = useState(false);

  // Secret Arabic Defense Mode:
  // - secretEnabled: armed via 3 clicks on '.' after PDF (or Shift+D)
  // - secretTrigger: 'double' (default — zero conflict with normal clicks!) or 'single'
  // - defenseOpen: whether the Arabic drawer is currently visible
  const [secretEnabled, setSecretEnabled] = useState(false);
  const [secretTrigger, setSecretTrigger] = useState<SecretTriggerMode>('double');
  const [defenseOpen, setDefenseOpen] = useState(false);
  const [defenseKey, setDefenseKey] = useState<string>('rpm');

  const calc = useMemo(() => computeHCCProcess(inputs), [inputs]);

  const hydroContext = useMemo(() => {
    let targetInputs = inputs;
    let label = `Live Run (${calc.gfOd.toFixed(0)} G)`;
    if (hydroTubeMode === 'ref75') {
      targetInputs = { ...inputs, rpm: Math.round(rpmForGfactor(75, calc.doCastMm)), dSpoutMm: 22 };
      label = 'Reference Tube (75 G)';
    } else if (hydroTubeMode === 'comp40') {
      targetInputs = { ...inputs, rpm: Math.round(rpmForGfactor(40, calc.doCastMm)), dSpoutMm: 22 };
      label = 'Comparison Tube (40 G Low)';
    }
    const targetCalc = computeHCCProcess(targetInputs);
    return {
      result: evaluateHydrostaticTest(targetInputs, targetCalc, hydroPressureBar),
      label,
    };
  }, [inputs, calc.doCastMm, calc.gfOd, hydroTubeMode, hydroPressureBar]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('me315_hcc_theme', theme);
    } catch {
      /* offline safe */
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
    document.body.classList.toggle('defense-mode', secretEnabled && defenseOpen);
  }, [secretEnabled, defenseOpen]);

  // 100% ZERO-CONFLICT SECRET DEFENSE INTERCEPTOR:
  // - In 'double' mode: single clicks operate the entire dashboard normally! Double-clicking ANY [data-inspect] opens Arabic explanation.
  // - In 'single' mode: clicking ANY [data-inspect] opens/updates the Arabic drawer immediately.
  useEffect(() => {
    if (!secretEnabled) return;

    if (secretTrigger === 'single') {
      const onSingle = (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target || target.closest('.defense-drawer') || target.closest('.secret-dot-wrap')) return;
        const inspectEl = target.closest<HTMLElement>('[data-inspect]');
        if (inspectEl?.dataset.inspect) {
          setDefenseKey(inspectEl.dataset.inspect);
          setDefenseOpen(true);
          setRefKey(null);
        }
      };
      document.addEventListener('pointerdown', onSingle, true);
      return () => document.removeEventListener('pointerdown', onSingle, true);
    }

    // Default 'double' mode: dblclick on desktop + rapid double-tap on mobile touch
    let lastTapTime = 0;
    let lastTapKey = '';

    const onDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('.defense-drawer') || target.closest('.secret-dot-wrap')) return;
      const inspectEl = target.closest<HTMLElement>('[data-inspect]');
      if (inspectEl?.dataset.inspect) {
        e.preventDefault();
        setDefenseKey(inspectEl.dataset.inspect);
        setDefenseOpen(true);
        setRefKey(null);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('.defense-drawer') || target.closest('.secret-dot-wrap')) return;
      const inspectEl = target.closest<HTMLElement>('[data-inspect]');
      const key = inspectEl?.dataset.inspect;
      if (!key) return;
      const now = Date.now();
      if (key === lastTapKey && now - lastTapTime < 380) {
        lastTapTime = 0;
        lastTapKey = '';
        setDefenseKey(key);
        setDefenseOpen(true);
        setRefKey(null);
      } else {
        lastTapTime = now;
        lastTapKey = key;
      }
    };

    document.addEventListener('dblclick', onDblClick, true);
    document.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });
    return () => {
      document.removeEventListener('dblclick', onDblClick, true);
      document.removeEventListener('touchend', onTouchEnd, true);
    };
  }, [secretEnabled, secretTrigger]);

  // Global keyboard shortcuts: Shift+D toggles Secret Defense Mode, Esc closes overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (!inField && e.shiftKey && (e.key === 'D' || e.key === 'd' || e.code === 'KeyD')) {
        e.preventDefault();
        setRefKey(null);
        setSecretEnabled((prev) => {
          const next = !prev;
          setDefenseOpen(next);
          return next;
        });
      } else if (e.key === 'Escape') {
        if (refKey) setRefKey(null);
        else if (mtrOpen) setMtrOpen(false);
        else if (compareOpen) setCompareOpen(false);
        else if (defenseOpen) setDefenseOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [refKey, mtrOpen, compareOpen, defenseOpen]);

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
      if (secretEnabled && (secretTrigger === 'single' || defenseOpen)) {
        setDefenseKey(key);
        setDefenseOpen(true);
      } else {
        setRefKey(key);
      }
    },
    [secretEnabled, secretTrigger, defenseOpen]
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
        onOpenMtr={() => setMtrOpen(true)}
        secretEnabled={secretEnabled}
        secretTrigger={secretTrigger}
        onSetSecretEnabled={(en) => {
          setSecretEnabled(en);
          if (!en) setDefenseOpen(false);
        }}
        onSetSecretTrigger={setSecretTrigger}
        onOpenSecretDrawer={() => setDefenseOpen(true)}
        calc={calc}
      />

      <main className={`app-main ${defenseOpen ? 'defense-open' : ''}`}>
        {activeSpace === 'factory' && (
          <FactoryLineSpace
            inputs={inputs}
            calc={calc}
            hydroPressureBar={hydroPressureBar}
            onHydroPressureChange={setHydroPressureBar}
            hydroTubeMode={hydroTubeMode}
            onHydroTubeModeChange={setHydroTubeMode}
            hydroResult={hydroContext.result}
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
            onOpenMtr={() => setMtrOpen(true)}
            onInspect={handleInspect}
          />
        )}

        <footer className="hint-text" style={{ textAlign: 'center', marginTop: '1.8rem' }}>
          ME315 Manufacturing Processes &amp; Engineering Materials · Horizontal Centrifugal Casting (HCC) 3D Digital Twin ·
          100% Offline Self-Contained Bundle · Verified against ASTM B88/B75, ASM Handbook Vol. 15, CDA &amp; Groover
        </footer>
      </main>

      <ReferencePopover
        inspectKey={refKey}
        inputs={inputs}
        calc={calc}
        onClose={() => setRefKey(null)}
      />

      <ProcessCompareModal open={compareOpen} onClose={() => setCompareOpen(false)} />

      <MillTestReportModal
        open={mtrOpen}
        inputs={inputs}
        calc={calc}
        hydroResult={hydroContext.result}
        hydroSourceLabel={hydroContext.label}
        onClose={() => setMtrOpen(false)}
      />

      <DefenseDrawer
        open={defenseOpen}
        selectedKey={defenseKey}
        inputs={inputs}
        calc={calc}
        onSelectKey={setDefenseKey}
        onClose={() => setDefenseOpen(false)}
      />

      {secretEnabled && !defenseOpen && (
        <div
          className="secret-pill no-print"
          style={{ cursor: 'pointer' }}
          onClick={() => setDefenseOpen(true)}
        >
          <ShieldCheck size={14} />
          {secretTrigger === 'double'
            ? 'الوضع السري نشط (ضغطتين على أي عنصر للشرح)'
            : 'الوضع السري نشط (ضغطة واحدة على أي عنصر للشرح)'}
        </div>
      )}
    </>
  );
};

export default App;
