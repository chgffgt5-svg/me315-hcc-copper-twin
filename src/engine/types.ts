export type ThemeId = 'dark' | 'light' | 'blue';
export type SpaceId = 'factory' | 'cad' | 'solver' | 'alloys' | 'verdict';

export type CameraPreset = 'iso' | 'cutaway' | 'bore' | 'launder';

export type CycleStageId =
  | 'preheat'
  | 'spinup'
  | 'pour'
  | 'solidify'
  | 'extract'
  | 'boring'
  | 'hydro';

export interface AlloySpec {
  id: string;
  family: 'Copper' | 'Aluminum' | 'Steel';
  name: string;
  uns: string;
  composition: string;
  rhoSolid: number; // g/cm^3
  rhoLiquid: number; // g/cm^3
  tMelt: number; // °C (liquidus)
  tPourRec: number; // °C recommended pouring temp
  tPourRange: string; // °C
  kThermal: number; // W/(m·K)
  linearShrinkagePct: number; // % solid linear contraction
  solidificationShrinkagePct: number; // % liquid->solid volumetric
  latentHeat: number; // J/kg
  cpSolid: number; // J/(kg·K)
  cpLiquid: number; // J/(kg·K)
  colorHex: string;
  solarSuitability: 'Selected' | 'Not Recommended' | 'Alternative';
  use: string;
  castingNote: string;
  reference: string;
}

export interface ProcessInputs {
  alloyId: string;
  // Finished target geometry (mm) — ASTM B88 4" Nominal OD baseline
  doFinMm: number; // 104.78 mm (ASTM B88 4" Nominal)
  tFinMm: number; // 5.0 mm (Heavy-wall header / mother shell)
  lengthMm: number; // 1000 mm (1.0 m standard collector header width)
  // ASM Handbook Vol. 15 machining allowances (mm radial)
  allowOdMm: number; // 1.5 mm radial OD skim
  allowIdMm: number; // 3.0 mm radial ID dross removal
  // Process dynamics & thermal controls
  rpm: number; // 1116 RPM (yields GF_OD = 75.0 G, GF_ID = 61.8 G)
  tPourC: number; // 1170 °C (Superheat = 87 °C)
  tMoldC: number; // 220 °C (Preheated H13 die with 0.5 mm zircon wash)
  dSpoutMm: number; // 22 mm pouring spout orifice diameter
  hHeadMm: number; // 150 mm pouring basin metallostatic head
  hInterfaceW: number; // 1500 W/(m^2·K) zircon-coated H13 interfacial heat transfer coeff
  etaFurnace: number; // 0.65 induction furnace efficiency (ASM Vol. 15: 60-70%)
  coolingWaterFlowLpm?: number; // External water-spray cooling jacket flow (default 45 L/min = 1.00× nominal)
}

export interface HydrostaticTestResult {
  appliedBar: number;
  effectiveBar: number;
  astmProofBar: number; // ASTM B88 standard proof test pressure (25 Bar)
  astmRatedBar: number; // Barlow formula P = 2*S*t / (D - 0.8*t)
  hoopStressMpa: number; // Thin/thick wall hoop stress sigma = P*D / (2*t)
  leakThresholdBar: number | null;
  status: 'PASS' | 'FAIL_POROSITY' | 'FAIL_CRACK';
  leaking: boolean;
  reason: string;
}

export interface ProcessDefects {
  raining: boolean; // GF_ID < 60 G
  hotTearing: boolean; // GF_OD > 100 G
  coldShut: boolean; // t_pour >= Ts
  aspectRatioWarn: boolean; // L / Do_cast > 12
  drossMarginWarn: boolean; // allowIdMm < 3.0 mm
  superheatLow: boolean; // superheat < 50 °C
  superheatHigh: boolean; // superheat > 120 °C
  wallTooThin: boolean; // t_cast < 6.0 mm
}

export interface ProcessGate {
  id: string;
  inspectorKey: string;
  label: string;
  criterion: string;
  actual: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface CycleTiming {
  preheatCoatS: number;
  spinUpS: number;
  pourS: number;
  solidifyCoolS: number;
  extractS: number;
  boringS: number;
  totalCycleS: number;
  tubesPerHour: number;
}

export interface FactoryEconomics {
  asCastYieldPct: number; // m_cast / m_pour
  netMachinedYieldPct: number; // m_fin / m_pour
  swarfMassKg: number; // m_cast - m_fin (recyclable clean copper turnings)
  meltEnergyTheoKwhPerKg: number; // Groover Eq. 10.1 theoretical
  meltEnergyActualKwhPerKg: number; // divided by induction furnace efficiency
  energyPerTubeKwh: number;
  availabilityPct: number; // Standard planned availability (88.0%)
  performancePct: number; // Ratio of ideal cycle to current cycle
  qualityPct: number; // 97.5% when all gates pass, 0% when severe casting defect occurs
  oeePct: number; // A * P * Q
}

export interface ComputedProcess {
  alloy: AlloySpec;
  // As-cast & mold geometry (mm / cm)
  diFinMm: number;
  doCastMm: number;
  diCastMm: number;
  tCastMm: number;
  dMoldColdMm: number;
  aspectRatio: number; // L / Do_cast
  // Volumes (cm^3) & Masses (kg)
  vFinCm3: number;
  vCastCm3: number;
  vLiqReqCm3: number;
  densityRatio: number; // rhoSolid / rhoLiquid
  mFinKg: number;
  mCastKg: number;
  mPourKg: number; // m_cast * 1.03 (3% launder/slag reserve)
  // Centrifugal dynamics (Groover Ch. 11)
  omegaRadS: number;
  vRimMs: number;
  gfOd: number;
  gfId: number;
  rpmFor60GId: number;
  rpmFor75GOd: number;
  rpmFor100GOd: number;
  centrifugalPressureKpa: number;
  // Solidification & Pouring (Chvorinov + Bernoulli + Water-Spray Jacket)
  superheatC: number;
  coolingWaterFlowLpm: number;
  effectiveHInterfaceW: number;
  radialHeatFluxKwM2: number;
  aOuterCm2: number;
  modulusCm: number; // V_cast / A_outer
  tCondS: number; // Pure steel conduction term
  tInterfS: number; // Refractory coating interface term
  tSolidS: number; // Total solidification time Ts
  cmEffSPerCm2: number; // Effective Chvorinov mold constant
  vSpoutMs: number; // Bernoulli exit velocity
  qPourCm3S: number; // Volumetric pouring flow rate
  tPourS: number; // Actual fill time
  launderRetractSpeedMmS: number; // L / t_pour
  safetyFactorFill: number; // Ts / t_pour
  fillFractionAtFreeze: number; // min(1, Ts / t_pour)
  // Status, Defects, Gates, Cycle & Economics
  defects: ProcessDefects;
  hasCriticalDefect: boolean;
  suitable: boolean;
  gates: ProcessGate[];
  cycle: CycleTiming;
  economics: FactoryEconomics;
}
