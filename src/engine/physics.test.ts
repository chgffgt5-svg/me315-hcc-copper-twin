import { describe, expect, it } from 'vitest';
import {
  computeHCCProcess,
  DEFAULT_INPUTS,
  evaluateHydrostaticTest,
  rpmForGfactor,
  validateInputs,
} from './physics';

describe('ME315 HCC Copper Physics Engine (Standards Verification)', () => {
  it('computes exact ASTM B88 4-inch UNS C12200 baseline without defects', () => {
    const res = computeHCCProcess(DEFAULT_INPUTS);

    expect(res.alloy.id).toBe('C12200');
    expect(res.doCastMm).toBeCloseTo(107.78, 2);
    expect(res.diCastMm).toBeCloseTo(88.78, 2);
    expect(res.tCastMm).toBeCloseTo(9.5, 2);
    expect(res.dMoldColdMm).toBeCloseTo(110.04, 1);
    expect(res.aspectRatio).toBeCloseTo(9.28, 2);

    // Volumes & masses (CDA 8.94 solid / 8.02 liquid)
    expect(res.vCastCm3).toBeCloseTo(2933.1, 0);
    expect(res.mCastKg).toBeCloseTo(26.22, 1);
    expect(res.mPourKg).toBeCloseTo(27.01, 1);
    expect(res.mFinKg).toBeCloseTo(14.01, 1);

    // Centrifugal G-factors (Groover Eq. 11.2 / 11.3)
    expect(res.gfOd).toBeCloseTo(75.0, 0);
    expect(res.gfId).toBeCloseTo(61.8, 0);
    expect(res.gfId).toBeGreaterThanOrEqual(60);

    // Directional solidification & Bernoulli fill
    expect(res.modulusCm).toBeCloseTo(0.866, 2);
    expect(res.tSolidS).toBeCloseTo(17.6, 0);
    expect(res.tPourS).toBeCloseTo(6.3, 0);
    expect(res.tPourS).toBeLessThan(res.tSolidS);

    // Melting energy (Groover Eq. 10.1 at 65% induction furnace efficiency)
    expect(res.economics.meltEnergyTheoKwhPerKg).toBeCloseTo(0.182, 2);
    expect(res.economics.meltEnergyActualKwhPerKg).toBeCloseTo(0.28, 2);

    expect(res.suitable).toBe(true);
    expect(res.hasCriticalDefect).toBe(false);
    expect(res.economics.qualityPct).toBeCloseTo(97.5, 1);
  });

  it('triggers Raining defect and drops OEE quality to 0% when RPM is too low (GF_ID < 60)', () => {
    const res = computeHCCProcess({ ...DEFAULT_INPUTS, rpm: 850 });
    expect(res.gfId).toBeLessThan(60);
    expect(res.defects.raining).toBe(true);
    expect(res.hasCriticalDefect).toBe(true);
    expect(res.suitable).toBe(false);
    expect(res.economics.qualityPct).toBe(0);
    expect(res.economics.oeePct).toBe(0);
  });

  it('triggers Longitudinal Hot Tearing defect when RPM is excessive (GF_OD > 100)', () => {
    const res = computeHCCProcess({ ...DEFAULT_INPUTS, rpm: 1450 });
    expect(res.gfOd).toBeGreaterThan(100);
    expect(res.defects.hotTearing).toBe(true);
    expect(res.hasCriticalDefect).toBe(true);
    expect(res.suitable).toBe(false);
  });

  it('triggers Cold Shut defect when pouring spout is too narrow (t_pour >= Ts)', () => {
    const res = computeHCCProcess({ ...DEFAULT_INPUTS, dSpoutMm: 10 });
    expect(res.tPourS).toBeGreaterThanOrEqual(res.tSolidS);
    expect(res.defects.coldShut).toBe(true);
    expect(res.fillFractionAtFreeze).toBeLessThan(1);
    expect(res.suitable).toBe(false);
  });

  it('warns when inner machining allowance is below ASM 3.0 mm dross threshold', () => {
    const res = computeHCCProcess({ ...DEFAULT_INPUTS, allowIdMm: 1.5 });
    expect(res.defects.drossMarginWarn).toBe(true);
    expect(res.suitable).toBe(false);
  });

  it('inverts Groover Eq. 11.3 accurately via rpmForGfactor', () => {
    const rpm = rpmForGfactor(75, 107.78);
    expect(rpm).toBeCloseTo(1116, 0);
  });

  it('validates invalid physical inputs cleanly', () => {
    expect(validateInputs(DEFAULT_INPUTS)).toBe('');
    expect(validateInputs({ ...DEFAULT_INPUTS, tPourC: 900 })).toContain('Pouring temperature');
    expect(validateInputs({ ...DEFAULT_INPUTS, rpm: 50 })).toContain('Mold speed');
  });

  it('couples cooling water jacket flow (L/min) to Chvorinov solidification and radial heat flux', () => {
    const lowFlow = computeHCCProcess({ ...DEFAULT_INPUTS, coolingWaterFlowLpm: 15 });
    const nomFlow = computeHCCProcess({ ...DEFAULT_INPUTS, coolingWaterFlowLpm: 45 });
    const highFlow = computeHCCProcess({ ...DEFAULT_INPUTS, coolingWaterFlowLpm: 110 });

    expect(highFlow.radialHeatFluxKwM2).toBeGreaterThan(nomFlow.radialHeatFluxKwM2);
    expect(nomFlow.radialHeatFluxKwM2).toBeGreaterThan(lowFlow.radialHeatFluxKwM2);
    expect(highFlow.tSolidS).toBeLessThan(nomFlow.tSolidS);
    expect(lowFlow.tSolidS).toBeGreaterThan(nomFlow.tSolidS);
  });

  it('passes ASTM B88 hydrostatic test at 75 G and fails with porosity leakage above 12 Bar at 40 G', () => {
    const refCalc = computeHCCProcess(DEFAULT_INPUTS);
    const passRes = evaluateHydrostaticTest(DEFAULT_INPUTS, refCalc, 40);
    expect(passRes.status).toBe('PASS');
    expect(passRes.leaking).toBe(false);
    expect(passRes.effectiveBar).toBeCloseTo(40, 1);

    const lowInputs = { ...DEFAULT_INPUTS, rpm: 815 }; // ~40 G OD / ~33 G ID
    const lowCalc = computeHCCProcess(lowInputs);
    const failRes = evaluateHydrostaticTest(lowInputs, lowCalc, 25);
    expect(failRes.status).toBe('FAIL_POROSITY');
    expect(failRes.leaking).toBe(true);
    expect(failRes.effectiveBar).toBeLessThan(12);
  });
});
