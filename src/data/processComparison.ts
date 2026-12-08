export interface ProcessComparisonRow {
  criterion: string;
  hcc: string;
  continuous: string;
  sand: string;
}

export const PROCESS_COMPARISON: ProcessComparisonRow[] = [
  {
    criterion: 'Best Solar Tube Product',
    hcc: 'Thick-wall collector headers, manifolds & hollow mother shells (Ø60–300 mm, wall ≥ 6 mm as-cast)',
    continuous: 'High-volume thin-wall riser tubes (Ø10–28 mm, wall 0.5–1.5 mm) via casting + cold drawing/pilgering',
    sand: 'Complex flanged fittings, valve bodies & low-volume prototypes (Phase 1 baseline)',
  },
  {
    criterion: 'Mold & Core Requirement',
    hcc: 'Reusable AISI H13 steel die (500–5,000 pours); 100% Coreless bore formed by centrifugal force',
    continuous: 'Water-cooled graphite die + internal mandrel; continuous billet withdrawal',
    sand: 'Expendable silica sand mold + fragile sand core (chaplets required; destroyed every pour)',
  },
  {
    criterion: 'As-Cast Metal Yield',
    hcc: '95–97% (No sprue, runners, or risers); clean boring swarf 100% remelted',
    continuous: '94–98% (Near-zero gating scrap; end-cropping only)',
    sand: '50–65% (Heavy gating & riser feeding overhead)',
  },
  {
    criterion: 'Solidification & Grain Density',
    hcc: 'Directional OD → ID under 60–80 G; fine outer chill grains, zero shrinkage porosity, high hoop pressure strength',
    continuous: 'Rapid axial chill + subsequent cold work/anneal gives ultra-fine recrystallized grains',
    sand: 'Slow isotropic cooling; coarse dendrites, centerline shrinkage & gas pinhole risk',
  },
  {
    criterion: 'Impurity / Dross Handling',
    hcc: 'Light oxides/dross segregated to inner bore & cleanly removed by 3 mm ID boring pass',
    continuous: 'Protected inert atmosphere / charcoal cover prevents oxidation during continuous draw',
    sand: 'Oxides and sand inclusions can be trapped anywhere inside wall thickness',
  },
  {
    criterion: 'Capital Cost & Flexibility',
    hcc: 'Moderate CapEx; rapid diameter change by swapping H13 mold sleeves — ideal for batch industrial headers',
    continuous: 'Very high CapEx (continuous caster + pilger mill + draw benches) — economical only at massive tonnage',
    sand: 'Lowest CapEx, highest labor cost per piece & slowest cycle time',
  },
];
