import { ComputedProcess, ProcessInputs } from '../engine/types';

export interface InspectorEntry {
  key: string;
  category: 'geometry' | 'process' | 'thermal' | 'machine3d' | 'economics' | 'defect';
  enTitle: string;
  arTerm: string; // Direct EN -> AR term translation
  enRange: string;
  enFormula: string;
  enReference: string;
  liveValue: (inp: ProcessInputs, calc: ComputedProcess) => string;
  liveSubstitution: (inp: ProcessInputs, calc: ComputedProcess) => string;
  arWhat: string;
  arWhy: string;
  arDependsOn: string;
  arWhatIf: string;
}

export interface DefenseQA {
  id: string;
  questionAr: string;
  topicTag: string;
  answerAr: string;
  reference: string;
}

export const INSPECTOR_KNOWLEDGE: Record<string, InspectorEntry> = {
  alloy: {
    key: 'alloy',
    category: 'geometry',
    enTitle: 'Alloy Selection — UNS C12200 (DHP Copper)',
    arTerm: 'Alloy = السبيكة · DHP Copper = النحاس منزوع الأكسجين بالفوسفور',
    enRange: 'Cu ≥ 99.90%, P = 0.015–0.040% · k = 339 W/(m·K)',
    enFormula: 'ρ_s = 8.94 g/cm³, ρ_l = 8.02 g/cm³, T_m = 1083 °C',
    enReference: 'ASTM B88 / ASTM B75 · Copper Development Association (CDA)',
    liveValue: (_i, c) => `${c.alloy.name} (ρ = ${c.alloy.rhoSolid.toFixed(2)} g/cm³)`,
    liveSubstitution: (_i, c) =>
      `${c.alloy.uns} | k = ${c.alloy.kThermal} W/(m·K) | T_m = ${c.alloy.tMelt} °C | ρ_s/ρ_l = ${c.densityRatio.toFixed(3)}`,
    arWhat:
      'السبيكة القياسية المعتمدة عالمياً لأنابيب تسخين المياه بالطاقة الشمسية (Solar Water Heater Tubing). حرفا DHP يعنيان Deoxidized High-Residual Phosphorus أي نحاس منزوع الأكسجين بنسبة فوسفور ضئيلة جداً (0.015–0.040%).',
    arWhy:
      'أضفناها واخترناها بدلاً من النحاس الكهربائي C11000 (ETP) لأن أنابيب السخانات الشمسية تحتاج للحام بالنحاس (Torch Brazing) عند ربط الأنابيب الفرعية بالأنبوب الرئيسي؛ ووجود الأكسجين في C11000 يسبب "تقصّف الهيدروجين" (Hydrogen Embrittlement)، بينما C12200 آمن تماماً للحام ومقاوم لتآكل الماء الساخن وموصليته الحرارية ممتازة (339 W/m·K).',
    arDependsOn: 'متطلبات التوصيل الحراري، مقاومة التآكل في الماء الصالح للشرب (NSF-61)، وقابلية اللحام (Brazing).',
    arWhatIf:
      'لو غيّرنا السبيكة إلى C11000 قد تتشقق الوصلات أثناء اللحام. لو غيّرناها إلى برونز C83600 ستنخفض الموصلية الحرارية 4.7 أضعاف ويُمنع استخدامه لمياه الشرب لوجود الرصاص. ولو اخترنا فولاذ 304 ستنخفض الموصلية 21 ضعفاً!',
  },
  do_fin: {
    key: 'do_fin',
    category: 'geometry',
    enTitle: 'Finished Outside Diameter (ASTM B88 4" Nominal)',
    arTerm: 'Outside Diameter (OD) = القطر الخارجي النهائي للأنبوب',
    enRange: 'ASTM B88 4" Nominal = 4.125 in (104.78 mm)',
    enFormula: 'D_o,cast = D_o,fin + 2·a_OD',
    enReference: 'ASTM B88 (Seamless Copper Water Tube) · SunEarth ICS Solar Spec',
    liveValue: (i) => `${i.doFinMm.toFixed(2)} mm`,
    liveSubstitution: (i, c) =>
      `D_o,cast = ${i.doFinMm.toFixed(2)} + 2×${i.allowOdMm.toFixed(1)} = ${c.doCastMm.toFixed(2)} mm`,
    arWhat:
      'القطر الخارجي النهائي للأنبوب النحاسي بعد التشطيب والخراطة، ومأخوذ حرفياً من مقاس قياسي في مواصفة ASTM B88 (مقاس اسمي 4 بوصة = 4.125 in = 104.78 mm)، وهو المقاس الحقيقي لأسطوانات السخانات الشمسية النحاسية المجمّعة (ICS / Header Manifold).',
    arWhy:
      'اخترنا مقاساً قياسياً من جدول ASTM بدلاً من رقم عشوائي حتى يكون مبرراً تماماً أمام الدكتور؛ ولأن السباكة بالطرد المركزي الأفقية (HCC) مناسبة هندسياً للأنابيب الرئيسية السميكة (Headers / Mother Shells) وليس للأنابيب الشعرية الرفيعة.',
    arDependsOn: 'جدول مقاسات ASTM B88 وسماحية الخراطة الخارجية (a_OD) لتحديد قطر السباكة وقطر القالب.',
    arWhatIf:
      'زيادة القطر الخارجي تخفّض سرعة الدوران المطلوبة (RPM) لتحقيق نفس معامل الطرد (لأن N تتناسب عكسياً مع √D)، وتزيد الكتلة وحجم المصهور المطلوب.',
  },
  t_fin: {
    key: 't_fin',
    category: 'geometry',
    enTitle: 'Finished Wall Thickness & As-Cast Wall',
    arTerm: 'Wall Thickness = سماكة جدار الأنبوب (النهائية وبعد السباكة)',
    enRange: 'As-cast HCC wall ≥ 6.0 mm (ASM Vol. 15 practical minimum)',
    enFormula: 't_cast = t_fin + a_OD + a_ID',
    enReference: 'ASM Handbook Vol. 15 (Centrifugal Casting) · ASTM B75',
    liveValue: (i, c) => `${i.tFinMm.toFixed(1)} mm finished (${c.tCastMm.toFixed(1)} mm as-cast)`,
    liveSubstitution: (i, c) =>
      `t_cast = ${i.tFinMm.toFixed(1)} + ${i.allowOdMm.toFixed(1)} + ${i.allowIdMm.toFixed(1)} = ${c.tCastMm.toFixed(1)} mm`,
    arWhat:
      'سماكة الجدار النهائية للأنبوب المجمّع بعد التشغيل (5.0 mm)، وتقابلها سماكة بعد السباكة (9.5 mm) بعد إضافة سماحيات الخراطة الخارجية والداخلية.',
    arWhy:
      'في السباكة بالطرد المركزي الأفقي لا يمكن صب جدران أرق من 6 mm بسهولة لأن النحاس يتجمد قبل أن ينتشر على كامل طول القالب. سماكة 9.5 mm أثناء الصب تضمن امتلاءً سلساً ومأمونية تامة ثم نصل لـ 5 mm بعد قشط الشوائب.',
    arDependsOn: 'ضغط الماء الداخلي للنظام الشمسي + سماحيات الخراطة (OD + ID) + سيولة المصهور.',
    arWhatIf:
      'لو قلّصنا سماكة السباكة تحت 6 mm يرتفع خطر الالتحام البارد (Cold Shut) لأن معامل الشكل (V/A) يصغر ويتجمد النحاس بسرعة شديدة. وزيادتها تطيل زمن التصلّب وتزيد الوزن والتكلفة.',
  },
  d_mold: {
    key: 'd_mold',
    category: 'geometry',
    enTitle: 'Cold H13 Steel Mold Bore Diameter',
    arTerm: 'Mold Bore = القطر الداخلي للقالب الفولاذي البارد · Shrinkage = الانكماش',
    enRange: 'Copper linear solid contraction α = 2.1% (Groover Table 10.1)',
    enFormula: 'D_mold = D_o,cast × (1 + α_lin)',
    enReference: 'Groover, Fundamentals of Modern Manufacturing (Ch. 10) · ASM Vol. 15',
    liveValue: (_i, c) => `${c.dMoldColdMm.toFixed(2)} mm`,
    liveSubstitution: (_i, c) =>
      `D_mold = ${c.doCastMm.toFixed(2)} × (1 + ${(c.alloy.linearShrinkagePct / 100).toFixed(3)}) = ${c.dMoldColdMm.toFixed(2)} mm`,
    arWhat:
      'القطر الداخلي الفعلي الذي يُصنَع به القالب الفولاذي الدوّار (AISI H13) في درجة حرارة الغرفة ليعطي قطر السباكة المطلوب بعد أن يبرد النحاس وينكمش.',
    arWhy:
      'النحاس له معامل انكماش صلب مرتفع (2.1% خطياً، أي ~7.5% حجمياً بعد التصلّب). لو صنعنا القالب بنفس قطر الأنبوب تماماً سيخرج الأنبوب أصغر بـ 2.26 mm! وبالمناسبة، هذا الانكماش ميزة في HCC لأنه يترك فجوة هوائية صغيرة تسهّل سحب الأنبوب من القالب بعد التبريد.',
    arDependsOn: 'قطر السباكة الخارجي (D_o,cast) ومعامل الانكماش الخطي للسبيكة المختارة (α_lin).',
    arWhatIf:
      'تغيير السبيكة إلى ألومنيوم A356 (انكماش 1.3%) يقلل قطر القالب المطلوب، بينما تغييره إلى ستانلس 304 (2.4%) يتطلب قالباً أوسع.',
  },
  rpm: {
    key: 'rpm',
    category: 'process',
    enTitle: 'Mold Rotational Speed (N — RPM)',
    arTerm: 'Rotational Speed (RPM) = سرعة دوران القالب (دورة/دقيقة)',
    enRange: 'Horizontal HCC: target GF_OD = 60–80 G (Groover Eq. 11.3)',
    enFormula: 'N = (30 / π) · √(2 · g · GF / D_o)',
    enReference: 'Groover, Fundamentals of Modern Manufacturing, Ch. 11 (Eq. 11.3)',
    liveValue: (i) => `${Math.round(i.rpm)} RPM`,
    liveSubstitution: (i, c) =>
      `N = (30/π)·√(2×9.81×${c.gfOd.toFixed(1)} / ${(c.doCastMm / 1000).toFixed(4)}) = ${Math.round(i.rpm)} RPM (GF_ID = ${c.gfId.toFixed(1)} G)`,
    arWhat:
      'سرعة دوران القالب الفولاذي الأفقي حول محوره، وهي المحرك الأساسي الذي يولّد قوة الطرد المركزي لتثبيت النحاس المنصهر على الجدار الداخلي للقالب بدون قلب رملي (Coreless).',
    arWhy:
      'اخترنا 1116 RPM تحديداً من معادلة Groover (Eq. 11.3) لتعطي معامل طرد 75 G عند الجدار الخارجي، مما يضمن بقاء 61.8 G حتى عند السطح الداخلي للمصهور (أعلى من الحد الأدنى 60 G).',
    arDependsOn: 'معامل الطرد المطلوب (GF) والقطر الخارجي/الداخلي للأنبوب (D).',
    arWhatIf:
      'لو خفّضنا السرعة تحت 1099 RPM سيهبط GF_ID تحت 60 G وتبدأ ظاهرة "مطر المعدن" (Raining). ولو رفعناها فوق 1289 RPM سيتجاوز GF_OD حاجز 100 G فيتولد إجهاد طوق عالٍ يسبب تشققاً طولياً ساخناً (Hot Tearing).',
  },
  gf_od: {
    key: 'gf_od',
    category: 'process',
    enTitle: 'Outer Wall Centrifugal G-Factor (GF_OD)',
    arTerm: 'G-Factor (GF) = معامل الطرد المركزي (نسبة قوة الطرد إلى الوزن)',
    enRange: '60–80 G recommended; >100 G risks longitudinal cracking',
    enFormula: 'GF = (v²)/(R·g) = (ω²·R)/g',
    enReference: 'Groover Ch. 11 (Eq. 11.2) · ASM Handbook Vol. 15',
    liveValue: (_i, c) => `${c.gfOd.toFixed(1)} G`,
    liveSubstitution: (_i, c) =>
      `GF_OD = (${c.omegaRadS.toFixed(1)}² × ${(c.doCastMm / 2000).toFixed(4)}) / 9.81 = ${c.gfOd.toFixed(1)} G (P = ${c.centrifugalPressureKpa.toFixed(1)} kPa)`,
    arWhat:
      'نسبة القوة الطاردة المركزية المؤثرة على المعدن المنصهر عند الجدار الخارجي إلى وزنه تحت الجاذبية الأرضية. القيمة 75 G تعني أن المعدن يُضغط بقوة تساوي 75 ضعف وزنه!',
    arWhy:
      'هذه القوة العالية هي التي تطرد الفقاعات الغازية وتضغط الحبيبات وتدفع الشوائب الأخف وزناً نحو المركز، فتعطي أنبوباً خالياً من المسامية والانكماش الداخلي.',
    arDependsOn: 'مربع سرعة الدوران (ω²) ونصف القطر الخارجي (R_o).',
    arWhatIf:
      'تجاوز 100 G يرفع الضغط الطردي وإجهاد الطوق (Hoop Stress) بشكل مفرط فيسبب تشققاً طولياً ساخناً (Longitudinal Hot Tearing) ويزيد الاهتزازات وتآكل البكرات.',
  },
  gf_id: {
    key: 'gf_id',
    category: 'process',
    enTitle: 'Inner Bore Free-Surface G-Factor (GF_ID)',
    arTerm: 'Inner Bore G-Factor = معامل الطرد عند السطح الداخلي الحر للمصهور',
    enRange: 'Must stay ≥ 60 G to prevent Raining (Cascading)',
    enFormula: 'GF_ID = GF_OD × (D_i,cast / D_o,cast)',
    enReference: 'Groover Ch. 11 · ASM Handbook Vol. 15 (Raining Criterion)',
    liveValue: (_i, c) => `${c.gfId.toFixed(1)} G`,
    liveSubstitution: (_i, c) =>
      `GF_ID = ${c.gfOd.toFixed(1)} × (${c.diCastMm.toFixed(2)} / ${c.doCastMm.toFixed(2)}) = ${c.gfId.toFixed(1)} G`,
    arWhat:
      'معامل الطرد المركزي عند الطبقة الداخلية الأقرب لمركز الدوران (أضعف نقطة في جدار المصهور لأن نصف قطرها أصغر).',
    arWhy:
      'تفصيلة هندسية متقدمة تبهر الدكتور: أغلب الطلاب يحسبون GF عند الجدار الخارجي فقط وينسون أن السطح الداخلي نصف قطره أصغر! التحقق من GF_ID ≥ 60 G يضمن أن آخر قطرة مصهور عند السطح الداخلي لن تتساقط أبداً.',
    arDependsOn: 'سرعة الدوران (RPM) والقطر الداخلي للسباكة (D_i,cast).',
    arWhatIf:
      'لو هبط تحت 60 G تنفصل قطرات النحاس من أعلى القالب وتسقط عبر الفراغ كالمطر (Raining Defect)، مسببة فجوات وطبقات باردة غير ملتحمة.',
  },
  mass_pour: {
    key: 'mass_pour',
    category: 'geometry',
    enTitle: 'Pouring Charge Mass & Molten Volume',
    arTerm: 'Charge Mass = كتلة شحنة الصب · Molten Volume = حجم المصهور',
    enRange: 'm_pour = 1.03 × m_cast (3% launder/dross reserve); V_liq = V_cast × (ρ_s/ρ_l)',
    enFormula: 'm_cast = ρ_s · V_cast ,   V_liq = V_cast · (ρ_s / ρ_l)',
    enReference: 'Groover Table 10.1 (Cu shrinkage 4.5% + 7.5%) · CDA C12200 Data',
    liveValue: (_i, c) => `${c.mPourKg.toFixed(2)} kg (${(c.vLiqReqCm3 / 1000).toFixed(2)} L)`,
    liveSubstitution: (_i, c) =>
      `V_cast = ${c.vCastCm3.toFixed(0)} cm³ → m_cast = ${c.mCastKg.toFixed(2)} kg → m_pour (+3%) = ${c.mPourKg.toFixed(2)} kg | V_liq = ${c.vLiqReqCm3.toFixed(0)} cm³`,
    arWhat:
      'الوزن الدقيق للنحاس المنصهر الذي يُوزَن في المغرفة (Ladle) قبل الصب. لأن السباكة بالطرد المركزي لا تستخدم قلباً داخلياً (No Core)، فإن "وزن المعدن المصبوب" هو نفسه الذي يحدد القطر الداخلي للأنبوب!',
    arWhy:
      'يُضرب حجم السباكة في نسبة الكثافة (8.94 / 8.02 = 1.115) لتعويض الانكماش الحجمي للنحاس من السائل للصلب، ثم يُضاف 3% كاحتياطي لطبقة الشوائب وبقايا الميزاب (ASM Vol. 15).',
    arDependsOn: 'أبعاد السباكة (OD, ID, L)، الكثافة الصلبة والسائلة للنحاس، واحتياطي الميزاب (3%).',
    arWhatIf:
      'أي خطأ ±1% في وزن المغرفة يغيّر القطر الداخلي للأنبوب بنحو ±0.5–1.0 mm؛ وهذا سبب آخر لوضع سماحية خراطة داخلية 3.0 mm!',
  },
  t_pour_temp: {
    key: 't_pour_temp',
    category: 'thermal',
    enTitle: 'Pouring Temperature & Superheat (ΔT)',
    arTerm: 'Pouring Temperature = درجة حرارة الصب · Superheat = التحميص الفائق',
    enRange: '1150–1200 °C for UNS C12200 (Superheat 60–100 °C above 1083 °C)',
    enFormula: 'ΔT_superheat = T_pour − T_melt',
    enReference: 'ASM Handbook Vol. 15 (Casting of Copper Alloys)',
    liveValue: (i, c) => `${i.tPourC} °C (ΔT = +${c.superheatC.toFixed(0)} °C)`,
    liveSubstitution: (i, c) =>
      `ΔT = ${i.tPourC} − ${c.alloy.tMelt} = ${c.superheatC.toFixed(0)} °C (Target: 60–100 °C)`,
    arWhat:
      'درجة حرارة النحاس لحظة خروجه من المغرفة إلى الميزاب، والفرق بينها وبين درجة الانصهار (1083 °C) يسمى "التحميص الفائق" (Superheat = 87 °C).',
    arWhy:
      'اخترنا 1170 °C (منتصف النطاق القياسي 1150–1200 °C في ASM Vol. 15) لضمان سيولة ممتازة تغطي طول المتر الكامل بدون تجمد مبكر، ومن غير إفراط يسبب أكسدة أو امتصاص غازات أو تضخّم الحبيبات.',
    arDependsOn: 'درجة انصهار السبيكة (T_m) وسماكة الجدار وطول القالب.',
    arWhatIf:
      'خفض الحرارة تحت 1135 °C يقلل السيولة ويقصر زمن التصلّب فيزيد خطر الالتحام البارد (Cold Shut). ورفعها فوق 1210 °C يخشّن الحبيبات (Coarse Columnar Grains) ويزيد استهلاك الطاقة وتآكل طلاء القالب.',
  },
  t_mold: {
    key: 't_mold',
    category: 'thermal',
    enTitle: 'Mold Preheat & Zircon Refractory Wash',
    arTerm: 'Mold Preheat = التسخين المسبق للقالب · Refractory Coating = الطلاء الحراري (الزركون)',
    enRange: '200–250 °C preheat · 0.2–0.8 mm zircon wash (h_i ≈ 1500 W/m²·K)',
    enFormula: 'ΔT_mold = T_melt − T_mold',
    enReference: 'ASM Handbook Vol. 15 (Centrifugal Casting Dies)',
    liveValue: (i) => `${i.tMoldC} °C (AISI H13 + 0.5 mm Zircon)`,
    liveSubstitution: (i, c) =>
      `ΔT_driving = ${c.alloy.tMelt} − ${i.tMoldC} = ${(c.alloy.tMelt - i.tMoldC).toFixed(0)} °C | h_i = ${i.hInterfaceW} W/(m²·K)`,
    arWhat:
      'تسخين القالب الفولاذي (AISI H13) مسبقاً إلى 220 °C بعد رشه بطبقة رقيقة (0.5 mm) من طلاء الزركون الحراري وتجفيفها بالدوران.',
    arWhy:
      'لثلاث وظائف حيوية: (1) إزالة الرطوبة منعاً لانفجار البخار، (2) حماية القالب الفولاذي من الصدمة الحرارية والالتصاق بالنحاس، (3) تنظيم سرعة التبريد عبر المقاومة الحرارية البينية (h_i) حتى لا يتجمد النحاس لحظة لمسه الجدار.',
    arDependsOn: 'سماكة طلاء الزركون، نوع فولاذ القالب (H13)، ودورة التبريد بالماء.',
    arWhatIf:
      'لو كان القالب بارداً جداً (مثلاً 50 °C) يتجمد النحاس أسرع مما يرفع خطر Cold Shut ويُجهد القالب حرارياً. ولو سخن كثيراً (>350 °C) يطول زمن الدورة وتتضخم الحبيبات.',
  },
  t_solid: {
    key: 't_solid',
    category: 'thermal',
    enTitle: 'Directional Solidification Time (T_s — Chvorinov)',
    arTerm: 'Solidification Time (T_s) = زمن التصلّب الاتجاهي (قاعدة شفورنوف)',
    enRange: 'Must strictly exceed pouring time (t_pour < T_s)',
    enFormula: 'T_s = C_m,eff · (V / A_outer)²  (Derived from H13 + Zircon h_i)',
    enReference: 'Chvorinov (1940) · Groover Ch. 10 · Askeland / Campbell Thermal Resistance',
    liveValue: (_i, c) => `${c.tSolidS.toFixed(1)} s (C_m = ${c.cmEffSPerCm2.toFixed(1)} s/cm²)`,
    liveSubstitution: (_i, c) =>
      `M = ${c.vCastCm3.toFixed(0)} / ${c.aOuterCm2.toFixed(0)} = ${c.modulusCm.toFixed(3)} cm → T_s = ${c.tCondS.toFixed(1)}s (cond) + ${c.tInterfS.toFixed(1)}s (zircon) = ${c.tSolidS.toFixed(1)} s`,
    arWhat:
      'الزمن اللازم لتحول كامل جدار النحاس من الحالة السائلة إلى الصلبة، وتنتقل فيه جبهة التصلّب اتجاهياً من الجدار الخارجي الملامس للقالب نحو الداخل (OD → ID).',
    arWhy:
      'بدل فرض ثابت القالب C_m عشوائياً، حسبناه فيزيائياً من معادلة شفورنوف التحليلية لفولاذ H13 مضافاً إليه مقاومة طبقة طلاء الزركون (h_i = 1500 W/m²·K). ولاحظ أننا قسمنا الحجم على المساحة الخارجية فقط (A_outer) لأن التبريد الحقيقي يحدث من جدار القالب المعدني الخارجي بينما التجويف الداخلي يواجه هواءً ساخناً.',
    arDependsOn: 'معامل الشكل (V/A_outer ≈ سماكة الجدار)، التحميص الفائق، حرارة القالب، ومعامل انتقال الحرارة البيني (h_i).',
    arWhatIf:
      'إذا قلّ T_s وأصبح أقل من زمن الصب (t_pour) يتجمد المعدن قبل اكتمال الطول ويقع عيب الالتحام البارد (Cold Shut).',
  },
  t_pour: {
    key: 't_pour',
    category: 'process',
    enTitle: 'Bernoulli Pouring Time & Launder Retract Speed',
    arTerm: 'Pouring Time (t_pour) = زمن الصب · Launder Speed = سرعة تراجع مجرى الصب',
    enRange: 'Must satisfy t_pour < T_s (recommended safety factor ≥ 1.5×)',
    enFormula: 'v = √(2gh),  Q = C_d·A_spout·v,  t_pour = V_liq / Q',
    enReference: 'Groover Ch. 10 (Bernoulli Gating) · ASM Vol. 15 (De Lavaud Launder)',
    liveValue: (_i, c) => `${c.tPourS.toFixed(1)} s (${c.launderRetractSpeedMmS.toFixed(0)} mm/s)`,
    liveSubstitution: (i, c) =>
      `v = √(2×9.81×${(i.hHeadMm / 1000).toFixed(2)}) = ${c.vSpoutMs.toFixed(2)} m/s → Q = ${c.qPourCm3S.toFixed(0)} cm³/s → t_pour = ${c.tPourS.toFixed(1)} s`,
    arWhat:
      'الزمن الفعلي لتفريغ كامل كمية النحاس المنصهر داخل القالب الدوّار، ومشتق مباشرة من معادلة برنولي لفتحة الفوهة (Ø22 mm وارتفاع مصهور 150 mm) تماماً مثل مبدأ داشبورد الدكتور.',
    arWhy:
      'لأن الأنبوب طويل (1000 mm)، يتراجع مجرى الصب (De Lavaud Launder) بسرعة متزامنة (L / t_pour = 160 mm/s) ليفرش المصهور حلزونياً بالتساوي على كامل الطول قبل أن يتجمد.',
    arDependsOn: 'حجم السائل المطلوب (V_liq)، قطر فتحة الفوهة (d_spout)، وارتفاع المصهور في حوض الصب (h_head).',
    arWhatIf:
      'تصغير الفوهة (مثلاً إلى 10 mm) يطيل زمن الصب فوق زمن التصلّب (t_pour > T_s) فيحدث عيب الالتحام البارد (Cold Shut) ويظهر فوراً في الـ 3D!',
  },
  allow_id: {
    key: 'allow_id',
    category: 'geometry',
    enTitle: 'Inner Bore Machining Allowance (Dross Skin)',
    arTerm: 'Machining Allowance = سماحية الخراطة · Dross = طبقة الشوائب والخبث الداخلي',
    enRange: 'Minimum 3.0 mm radial on bore; 1.5–2.0 mm on OD (ASM Vol. 15)',
    enFormula: 'D_i,fin = D_i,cast + 2 · a_ID',
    enReference: 'ASM Handbook Vol. 15 (Centrifugal Casting Tolerances & Bore Dross)',
    liveValue: (i) => `${i.allowIdMm.toFixed(1)} mm ID · ${i.allowOdMm.toFixed(1)} mm OD`,
    liveSubstitution: (i, c) =>
      `Boring Bar removes ${i.allowIdMm.toFixed(1)} mm/side: Ø${c.diCastMm.toFixed(2)} → Ø${c.diFinMm.toFixed(2)} mm`,
    arWhat:
      'الطبقة الزائدة المقصودة في الجدار الداخلي للأنبوب أثناء السباكة (3.0 mm) والتي تُقشط لاحقاً في المرحلة 6 بواسطة قضيب الخراطة الداخلية (Boring Bar).',
    arWhy:
      'بفعل الطرد المركزي، يندفع النحاس النقي الكثيف (8.94 g/cm³) للخارج بينما تطفو الأكاسيد والشوائب الأخف وزناً نحو السطح الداخلي الحر مكونة طبقة Dross. وجود 3.0 mm كحد أدنى (حسب ASM Vol. 15) يضمن إزالة هذه الطبقة بالكامل وتصحيح أي تفاوت في وزن الصب.',
    arDependsOn: 'نظافة المصهور، دقة وزن المغرفة (±1%)، وطول الأنبوب.',
    arWhatIf:
      'خفض السماحية الداخلية تحت 3.0 mm يعطيك تنبيهاً فورياً لاحتمال بقاء شوائب وأكاسيد على السطح الداخلي الملامس لمياه الشرب في السخان الشمسي.',
  },
  yield: {
    key: 'yield',
    category: 'economics',
    enTitle: 'Metal Yield — As-Cast vs. Net Machined',
    arTerm: 'Metal Yield = نسبة استخلاص المعدن (المفيد ÷ المصبوب)',
    enRange: 'HCC As-Cast Yield ≈ 95–97% (vs Sand Casting ~50–65%)',
    enFormula: 'Yield_cast = m_cast / m_pour ,   Yield_net = m_fin / m_pour',
    enReference: 'ASM Handbook Vol. 15 (Economic Advantage of Coreless HCC)',
    liveValue: (_i, c) =>
      `${c.economics.asCastYieldPct.toFixed(1)}% as-cast · ${c.economics.netMachinedYieldPct.toFixed(1)}% net`,
    liveSubstitution: (_i, c) =>
      `As-cast: ${c.mCastKg.toFixed(2)}/${c.mPourKg.toFixed(2)} = ${c.economics.asCastYieldPct.toFixed(1)}% | Net: ${c.mFinKg.toFixed(2)}/${c.mPourKg.toFixed(2)} = ${c.economics.netMachinedYieldPct.toFixed(1)}% (Swarf: ${c.economics.swarfMassKg.toFixed(2)} kg recycled)`,
    arWhat:
      'نسبة وزن المعدن المفيد إلى إجمالي المعدن المصهور. نعرض الرقمين بشفافية كاملة: استخلاص السباكة الخام (97.1%) والاستخلاص الصافي بعد الخراطة (51.9%).',
    arWhy:
      'أكبر ميزة اقتصادية للـ HCC مقارنة بالسباكة الرملية هي اختفاء نظام المصب والمجاري والفائض (No Sprue/Runners/Risers)، لذا استخلاص السباكة يقفز من ~55% إلى 97.1%! كما أن رايش الخراطة (Swarf) نحاس نقي 100% يُعاد صهره في الفرن.',
    arDependsOn: 'احتياطي الميزاب (3%) وسماحيات الخراطة الخارجية والداخلية.',
    arWhatIf:
      'زيادة سماحيات الخراطة تخفّض الاستخلاص الصافي وتزيد وقت المخرطة، لكنها ترفع الأمان ضد الشوائب؛ والهندسة هي الموازنة الدقيقة عند الحد القياسي 3.0 mm.',
  },
  energy: {
    key: 'energy',
    category: 'economics',
    enTitle: 'Specific Melting Energy (Induction Furnace)',
    arTerm: 'Melting Energy = طاقة صهر النحاس النوعية (كيلوواط.ساعة / كجم)',
    enRange: 'Theoretical Cu enthalpy 0.182 kWh/kg · Induction furnace η = 60–70%',
    enFormula: 'H = c_s(T_m−T_0) + L_f + c_l(T_pour−T_m) ,   E = H / (3.6×10⁶ · η)',
    enReference: 'Groover Ch. 10 (Eq. 10.1 Heating & Melting) · ASM Vol. 15',
    liveValue: (_i, c) =>
      `${c.economics.meltEnergyActualKwhPerKg.toFixed(3)} kWh/kg (${c.economics.energyPerTubeKwh.toFixed(2)} kWh/tube)`,
    liveSubstitution: (i, c) =>
      `Theo = ${c.economics.meltEnergyTheoKwhPerKg.toFixed(3)} kWh/kg ÷ η(${(i.etaFurnace * 100).toFixed(0)}%) = ${c.economics.meltEnergyActualKwhPerKg.toFixed(3)} kWh/kg × ${c.mPourKg.toFixed(2)} kg = ${c.economics.energyPerTubeKwh.toFixed(2)} kWh`,
    arWhat:
      'كمية الطاقة الكهربائية الحقيقية اللازمة لتسخين النحاس من 25 °C إلى درجة الانصهار (1083 °C) وصهره (الحرارة الكامنة) ثم رفعه إلى درجة الصب (1170 °C) داخل فرن حث كهربائي.',
    arWhy:
      'محسوبة حرفياً من معادلة Groover (Eq. 10.1) بدون أي تخمين! وتُظهر للدكتور ربطاً ممتازاً بين الديناميكا الحرارية وهندسة التصنيع واقتصاديات المصنع.',
    arDependsOn: 'الحرارة النوعية والحرارة الكامنة للنحاس، درجة الصب (T_pour)، وكفاءة فرن الحث (η = 65%).',
    arWhatIf:
      'رفع درجة الصب بلا مبرر يهدر الطاقة الكهربائية، بينما اختيار سبيكة فولاذ 304 (1560 °C) يقفز بالطاقة النوعية بشكل كبير.',
  },
  oee: {
    key: 'oee',
    category: 'economics',
    enTitle: 'Overall Equipment Effectiveness (Live Factory OEE)',
    arTerm: 'OEE = الكفاءة الكلية للمعدات (التوافر × الأداء × الجودة)',
    enRange: 'World-class foundry target ≥ 75–85%; drops to 0% on critical defect',
    enFormula: 'OEE = Availability (A) × Performance (P) × Quality (Q)',
    enReference: 'ISO 22400 (Manufacturing Operations KPIs) · Live Defect Coupling',
    liveValue: (_i, c) =>
      `${c.economics.oeePct.toFixed(1)}% (A=${c.economics.availabilityPct.toFixed(0)}% · P=${c.economics.performancePct.toFixed(0)}% · Q=${c.economics.qualityPct.toFixed(1)}%)`,
    liveSubstitution: (_i, c) =>
      `OEE = ${(c.economics.availabilityPct / 100).toFixed(2)} × ${(c.economics.performancePct / 100).toFixed(2)} × ${(c.economics.qualityPct / 100).toFixed(3)} = ${c.economics.oeePct.toFixed(1)}%`,
    arWhat:
      'مؤشر قياسي عالمي (ISO 22400) يقيس كفاءة خط الإنتاج في الوردية بضرب 3 عوامل: التوافر (Availability = 88% بعد خصم صيانة القالب)، الأداء (Performance مقابل زمن الدورة المثالي)، والجودة (Quality).',
    arWhy:
      'ربطنا معامل الجودة (Q) حياً بفيزياء السباكة: إذا التزم المشغّل بالنافذة الآمنة تصبح الجودة 97.5%، أما إذا حدث Raining أو Hot Tearing أو Cold Shut فتهبط الجودة فوراً إلى 0% (إتلاف الدفعة — Scrap) لينهار الـ OEE أمام عين الدكتور!',
    arDependsOn: 'زمن الدورة الفعلي وحالة بوابات الجودة الأربع للسباكة.',
    arWhatIf:
      'أي خلل في الـ RPM أو زمن الصب يوقف جودة الإنتاج فوراً ويحول الـ OEE إلى 0% مع إنذار أحمر على شاشة المصنع.',
  },
  // 3D Machine Components (clickable right inside the WebGL 3D canvas!)
  part_ladle: {
    key: 'part_ladle',
    category: 'machine3d',
    enTitle: 'Tilting Induction Ladle & Pouring Basin',
    arTerm: 'Ladle = مغرفة الصب · Pouring Basin = حوض الصب الموزون',
    enRange: 'Weighing accuracy ±1.0% controls as-cast bore tolerance',
    enFormula: 'm_pour = 1.03 · ρ_s · V_cast',
    enReference: 'ASM Handbook Vol. 15 (Centrifugal Metering Ladles)',
    liveValue: (_i, c) => `${c.mPourKg.toFixed(2)} kg metered charge @ ${c.alloy.tPourRec} °C`,
    liveSubstitution: (i, c) =>
      `Ladle holds ${c.mPourKg.toFixed(2)} kg (${(c.vLiqReqCm3 / 1000).toFixed(2)} L) at ${i.tPourC} °C with h_head = ${i.hHeadMm} mm`,
    arWhat:
      'مغرفة صب مبطنة بمواد حرارية توزن كمية النحاس المنصهر بدقة وتسكبها بانتظام في حوض الصب الذي يغذي الميزاب.',
    arWhy:
      'في السباكة بالطرد المركزي لا يوجد قلب داخلي (Core)؛ لذا فدقة ميزان المغرفة هي التي تحدد سماكة جدار الأنبوب النهائي!',
    arDependsOn: 'الوزن المطلوب للأنبوب (m_pour) وارتفاع المصهور في الحوض (h_head).',
    arWhatIf:
      'سكب كمية أقل يعطي جداراً أرق من المطلوب (وقد تفشل الخراطة)، وسكب كمية أكبر يضيّق القطر الداخلي ويزيد وقت الخراطة.',
  },
  part_launder: {
    key: 'part_launder',
    category: 'machine3d',
    enTitle: 'Retracting De Lavaud Pouring Launder',
    arTerm: 'Retracting Launder = مجرى الصب المتراجع طولياً (آلية De Lavaud)',
    enRange: 'Axial retraction synced to pour rate: v_retract = L / t_pour',
    enFormula: 'v_launder = L / t_pour',
    enReference: 'ASM Handbook Vol. 15 (Horizontal True Centrifugal Pipe Casting)',
    liveValue: (_i, c) => `Retracting at ${c.launderRetractSpeedMmS.toFixed(0)} mm/s over ${c.tPourS.toFixed(1)} s`,
    liveSubstitution: (i, c) =>
      `v_launder = ${i.lengthMm} mm / ${c.tPourS.toFixed(2)} s = ${c.launderRetractSpeedMmS.toFixed(1)} mm/s`,
    arWhat:
      'مجرى صب طويل مبطن بالحراريات يدخل إلى أقصى نهاية القالب الدوّار ثم يتراجع للخلف بسرعة محسوبة أثناء الصب.',
    arWhy:
      'لأن نسبة الطول للقطر كبيرة (L/D = 9.28)، لو صببنا النحاس من طرف واحد فقط سيتجمد قبل أن يصل للطرف البعيد! تراجع المجرى يفرش النحاس المنصهر بشريط حلزوني منتظم السماكة على طول المتر بالكامل.',
    arDependsOn: 'طول الأنبوب (L) ومعدل التدفق من الفوهة (Q) وزمن الصب (t_pour).',
    arWhatIf:
      'تراجع بطيء جداً يسبب تراكم سماكة غير متساوية أو تجمداً مبكراً (Cold Shut)، وتراجع سريع جداً يترك فجوات حلزونية (Spiral Laps).',
  },
  part_mold: {
    key: 'part_mold',
    category: 'machine3d',
    enTitle: 'Rotating AISI H13 Steel Mold + Zircon Coating',
    arTerm: 'Permanent Steel Mold = القالب الفولاذي الدائم الدوّار (فولاذ H13)',
    enRange: 'Mold wall ≥ 25 mm · Mold life 500–5,000 pours · Coated 0.5 mm Zircon',
    enFormula: 'D_mold = D_o,cast · (1 + α_lin)',
    enReference: 'ASM Handbook Vol. 15 (Centrifugal Mold Design)',
    liveValue: (_i, c) => `Ø${c.dMoldColdMm.toFixed(2)} mm bore · ${c.gfOd.toFixed(1)} G`,
    liveSubstitution: (i, c) =>
      `AISI H13 die spinning at ${Math.round(i.rpm)} RPM | Preheat = ${i.tMoldC} °C | Bore = ${c.dMoldColdMm.toFixed(2)} mm`,
    arWhat:
      'أسطوانة فولاذ عُدَد مقاوم للحرارة (AISI H13) تدور أفقياً بسرعات عالية وتشكل السطح الخارجي الدقيق للأنبوب النحاسي مع سحب الحرارة للخارج.',
    arWhy:
      'على عكس القالب الرملي الذي يُكسَر بعد كل قطعة، القالب المعدني الدائم يُعاد استخدامه لآلاف القطع ويعطي تبريداً سريعاً يُنعّم الحبيبات (Fine Chill Zone) ويرفع مقاومة الأنبوب لضغط الماء.',
    arDependsOn: 'التسخين المسبق (220 °C)، طلاء الزركون العازل، والتبريد الخارجي بالماء.',
    arWhatIf:
      'تلف طلاء الزركون يسبب التصاق النحاس بالقالب (Soldering) وتقصير عمر القالب الفولاذي بسبب التعب الحراري (Thermal Fatigue).',
  },
  part_quench: {
    key: 'part_quench',
    category: 'machine3d',
    enTitle: 'External Water-Spray Quench Ring',
    arTerm: 'Water-Spray Cooling Ring = حلقة رشاشات التبريد المائي الخارجية',
    enRange: 'Promotes OD → ID Directional Solidification',
    enFormula: 'Heat flux q" = h_eff · (T_melt − T_mold)',
    enReference: 'ASM Handbook Vol. 15 · Ampco Metal Centrifugal Process Guide',
    liveValue: (_i, c) => `Directional freeze OD → ID in ${c.tSolidS.toFixed(1)} s`,
    liveSubstitution: (_i, c) =>
      `Freeze front travels ${c.tCastMm.toFixed(1)} mm radially inward over ${c.tSolidS.toFixed(1)} s`,
    arWhat:
      'حلقة رشاشات ماء تحيط بظاهر القالب الدوّار وتبدأ بالعمل لتسريع سحب الحرارة من الجدار الخارجي فقط.',
    arWhy:
      'تفرض "التصلّب الاتجاهي" (Directional Solidification) من الخارج نحو الداخل، فتبقى الطبقة الداخلية سائلة حتى اللحظة الأخيرة لتغذّي الانكماش وتطرد الشوائب نحو المركز.',
    arDependsOn: 'توقيت بدء الرش (بعد اكتمال الصب) وضغط/تدفق ماء التبريد.',
    arWhatIf:
      'التبريد العنيف مع سرعة دوران مفرطة (>100 G) يرفع الإجهادات الحرارية والحلقية ويسبب تشققات طولية ساخنة.',
  },
  part_boring: {
    key: 'part_boring',
    category: 'machine3d',
    enTitle: 'CNC Internal Boring Bar (Stage 6 Dross Removal)',
    arTerm: 'Boring Bar = قضيب الخراطة الداخلية (قشط طبقة الشوائب Dross)',
    enRange: 'Removes ≥ 3.0 mm radial dross/segregation zone to hit ASTM B88 ID',
    enFormula: 'D_i,fin = D_i,cast + 2 · a_ID',
    enReference: 'ASM Handbook Vol. 15 (Post-Cast Machining of Centrifugal Tubes)',
    liveValue: (i, c) =>
      `Shaving ${i.allowIdMm.toFixed(1)} mm ID skin (Ø${c.diCastMm.toFixed(1)} → Ø${c.diFinMm.toFixed(1)} mm)`,
    liveSubstitution: (_i, c) =>
      `Removed copper swarf = ${c.economics.swarfMassKg.toFixed(2)} kg (100% recycled to induction furnace)`,
    arWhat:
      'أداة خراطة داخلية (Boring Bar) تدخل داخل الأنبوب النحاسي بعد استخراجه لتقشط الطبقة الداخلية الملوثة بالأكاسيد والشوائب (Dross Layer) وتضبط القطر الداخلي بدقة.',
    arWhy:
      'خطوة لا غنى عنها في صناعة الطرد المركزي؛ لأن الطرد المركزي يجمع الشوائب كلها في هذه القشرة الداخلية الرقيقة، وبمجرد قشطها نحصل على أنبوب نحاسي نقي 100% وخالٍ من العيوب.',
    arDependsOn: 'سماحية الخراطة الداخلية (a_ID ≥ 3.0 mm) ودقة تمركز الأنبوب.',
    arWhatIf:
      'إلغاء هذه المرحلة أو تقليلها دون 3.0 mm يترك سطحاً داخلياً خشناً ومليئاً بالأكاسيد يضعف مقاومة التآكل في السخان الشمسي.',
  },
  defect_raining: {
    key: 'defect_raining',
    category: 'defect',
    enTitle: 'Raining / Cascading Defect (GF_ID < 60 G)',
    arTerm: 'Raining Defect = ظاهرة "مطر المعدن" (تساقط المصهور من أعلى القالب)',
    enRange: 'Occurs when inner-surface centrifugal force < 60 G',
    enFormula: 'Requirement: GF_ID = (ω²·R_i)/g ≥ 60',
    enReference: 'Groover Ch. 11 · ASM Handbook Vol. 15 (Centrifugal Casting Defects)',
    liveValue: (_i, c) => (c.defects.raining ? `ACTIVE ALARM (${c.gfId.toFixed(1)} G)` : `SAFE (${c.gfId.toFixed(1)} G)`),
    liveSubstitution: (_i, c) =>
      `Minimum safe speed for Ø${c.diCastMm.toFixed(1)} mm bore = ${Math.ceil(c.rpmFor60GId)} RPM`,
    arWhat:
      'عيب مميز للسباكة بالطرد المركزي الأفقية يحدث عندما تكون سرعة الدوران منخفضة جداً، فلا تكفي قوة الطرد لتثبيت المصهور عند قمة القالب، فيتساقط لأسفل كالمطر!',
    arWhy:
      'أضفنا محاكاته حياً بالـ 3D لتبرهن عملياً أمام الدكتور سبب اشتراط Groover لمعامل طرد لا يقل عن 60 G في الوضع الأفقي.',
    arDependsOn: 'معامل الطرد عند السطح الداخلي (GF_ID) وسرعة الدوران (RPM).',
    arWhatIf:
      'لإصلاحه فوراً: ارفع سرعة القالب فوق الحد الأدنى المحسوب (≥ 1099 RPM) فتعود قطرات المعدن للالتصاق بالجدار ويختفي الإنذار.',
  },
  defect_tearing: {
    key: 'defect_tearing',
    category: 'defect',
    enTitle: 'Longitudinal Hot Tearing / Hoop Cracking (GF_OD > 100 G)',
    arTerm: 'Longitudinal Hot Tearing = التشقق الساخن الطولي (إجهاد الطوق Hoop Stress)',
    enRange: 'Triggered when outer G-factor exceeds 100 G during rapid freeze',
    enFormula: 'P_cent = ½ · ρ_l · ω² · (R_o² − R_i²)',
    enReference: 'ASM Handbook Vol. 15 (Hoop Stress Cracking in Spun Castings)',
    liveValue: (_i, c) =>
      c.defects.hotTearing ? `ACTIVE ALARM (${c.gfOd.toFixed(1)} G)` : `SAFE (${c.gfOd.toFixed(1)} G)`,
    liveSubstitution: (_i, c) =>
      `P_mold = ${c.centrifugalPressureKpa.toFixed(1)} kPa | Max safe speed (100 G) = ${Math.floor(c.rpmFor100GOd)} RPM`,
    arWhat:
      'شقوق طولية تظهر على جدار الأنبوب أثناء التصلّب عند الدوران المفرط، لأن الضغط الطردي العالي مع انكماش النحاس السريع يولّد إجهاد شدّ محيطياً (Hoop Stress) يتجاوز مقاومة القشرة الساخنة الضعيفة.',
    arWhy:
      'تُظهر للدكتور أن السرعة العالية جداً ضارة تماماً كالسرعة المنخفضة، وأن المهندس يعمل داخل "نافذة تشغيل آمنة" (60–80 G).',
    arDependsOn: 'معامل الطرد الخارجي (GF_OD)، سرعة التبريد، ومعامل انكماش السبيكة.',
    arWhatIf:
      'خفّض السرعة إلى نطاق 75 G (حوالي 1116 RPM) فيتراجع الضغط الطردي وتختفي الشقوق الطولية فوراً.',
  },
  defect_coldshut: {
    key: 'defect_coldshut',
    category: 'defect',
    enTitle: 'Cold Shut / Premature Freeze (t_pour ≥ T_s)',
    arTerm: 'Cold Shut = الالتحام البارد (التجمد المبكر قبل اكتمال الملء)',
    enRange: 'Must keep t_pour < T_s (recommended safety factor ≥ 1.5×)',
    enFormula: 'Safety Factor = T_s / t_pour > 1.0',
    enReference: 'Groover Ch. 10 (Chvorinov Solidification vs Fill Time)',
    liveValue: (_i, c) =>
      c.defects.coldShut
        ? `ACTIVE ALARM (${(c.fillFractionAtFreeze * 100).toFixed(0)}% filled)`
        : `SAFE (${c.safetyFactorFill.toFixed(2)}× margin)`,
    liveSubstitution: (_i, c) =>
      `t_pour = ${c.tPourS.toFixed(1)} s vs T_s = ${c.tSolidS.toFixed(1)} s → Margin = ${(c.tSolidS - c.tPourS).toFixed(1)} s`,
    arWhat:
      'نفس الشرط الحاسم في داشبورد الدكتور: إذا استغرق الصب زمناً أطول من زمن التصلّب، تتجمد الطبقة الأولى من النحاس قبل أن تلتحم بها الدفعة التالية فيحدث خط فصل بارد أو نقص في الامتلاء.',
    arWhy:
      'ربطنا معادلة برنولي لتدفق الفوهة مع معادلة شفورنوف للتصلّب حتى يتمكن الدكتور من تجربة تصغير الفوهة (مثلاً إلى 10 mm) ومشاهدة العيب يتكون حياً.',
    arDependsOn: 'قطر الفوهة (d_spout)، ارتفاع الصب (h_head)، درجة الصب (T_pour)، وسماكة الجدار.',
    arWhatIf:
      'لإصلاحه: وسّع فتحة فوهة الصب أو ارفع التحميص الفائق ضمن النطاق الآمن أو ارفع التسخين المسبق للقالب.',
  },
};

export const PROFESSOR_QA: DefenseQA[] = [
  {
    id: 'qa1',
    topicTag: 'الأبعاد وعملية HCC',
    questionAr: 'أنابيب السخانات الشمسية عادةً رفيعة جداً (15 mm وسماكة 0.8 mm)، كيف تصنعها بالطرد المركزي؟',
    answerAr:
      'سؤال ممتاز يا دكتور — لهذا السبب بالذات لم نفترض أنبوباً شعرياً رفيعاً! في الصناعة، الأنابيب الشعرية (Riser Tubes) تُنتج بالسباكة المستمرة ثم السحب على البارد (كما أوضحنا في جدول المقارنة). أما هنا في الـ HCC فنحن ننتج "الأنبوب المجمّع الرئيسي / الأسطوانة الأم المجوّفة" (ASTM B88 4" Nominal OD = 104.78 mm، سماكة سباكة 9.5 mm ثم خراطة لـ 5.0 mm)، وهي أبعاد متوافقة 100% مع الحد الأدنى لسماكة الـ HCC (≥ 6 mm) ونسبة الطول للقطر (L/D = 9.28 ≤ 12).',
    reference: 'ASTM B88 · ASM Handbook Vol. 15',
  },
  {
    id: 'qa2',
    topicTag: 'اختيار السبيكة',
    questionAr: 'لماذا اخترتم UNS C12200 ولم تختاروا النحاس النقي الكهربائي C11000 مع أن توصيله الحراري أعلى؟',
    answerAr:
      'الفرق في التوصيل الحراري بسيط (339 مقابل 388 W/m·K)، لكن C11000 يحتوي على ~0.04% أكسجين (Cu₂O). عند تجميع السخان الشمسي باللحام بالنحاس (Torch Brazing)، يتفاعل الهيدروجين في اللهب مع الأكسجين داخل C11000 مكوناً بخار ماء يشرّخ المعدن ("تقصّف الهيدروجين"). بينما C12200 منزوع الأكسجين بالفوسفور (0.015–0.040% P)، فهو السبيكة القياسية الوحيدة المعتمدة عالمياً في ASTM B88 لأنابيب المياه الشمسية واللحام.',
    reference: 'ASTM B88 / B75 · Copper Development Association (CDA)',
  },
  {
    id: 'qa3',
    topicTag: 'سرعة الدوران RPM',
    questionAr: 'كيف حسبتم سرعة الدوران 1116 RPM؟ ولماذا لم تختاروا 500 أو 2000 RPM؟',
    answerAr:
      'حسبناها مباشرة من معادلة Groover (Eq. 11.3): N = (30/π)·√(2·g·GF/D_o). يوصي المرجع بمعامل طرد 60–80 G للوضع الأفقي. اخترنا GF_OD = 75 G عند الجدار الخارجي فنتج 1116 RPM، والجميل أننا تحققنا من السطح الداخلي الحر فكان GF_ID = 61.8 G ≥ 60 G. لو هبطنا لـ 500 RPM سيحدث "مطر المعدن" (Raining)، ولو صعدنا لـ 2000 RPM سيتجاوز GF حاجز 240 G ويحدث تشقق طولي ساخن (Hot Tearing).',
    reference: 'Groover, Fundamentals of Modern Manufacturing, Ch. 11',
  },
  {
    id: 'qa4',
    topicTag: 'السماحية والخراطة الداخلية',
    questionAr: 'لماذا أضفتم 3.0 mm سماحية خراطة داخلية ولم تكتفوا بـ 1 mm فقط؟',
    answerAr:
      'حسب ASM Handbook Vol. 15، القطر الداخلي في الطرد المركزي يتعرض لعاملين معاً: (1) تجمّع كل الشوائب والأكاسيد الأخف وزناً (Dross) على السطح الداخلي، و(2) تفاوت السماكة الناتج عن دقة وزن المغرفة (±1%). لذلك يحدد المرجع 3.0 mm كحد أدنى للخراطة الداخلية (و1.5–2.0 mm للخارجية) لضمان سطح داخلي نقي تماماً ملامس لمياه الشرب.',
    reference: 'ASM Handbook Vol. 15 (Centrifugal Casting Tolerances)',
  },
  {
    id: 'qa5',
    topicTag: 'الكتلة والانكماش',
    questionAr: 'لماذا حجم النحاس السائل (3.27 لتر) أكبر بـ 11.5% من حجم السباكة الصلبة (2.93 لتر)؟',
    answerAr:
      'بسبب حفظ الكتلة وانكماش النحاس الكبير! كثافة النحاس الصلب عند 20 °C هي 8.94 g/cm³، بينما كثافته السائلة عند الصب 8.02 g/cm³. النسبة 8.94 / 8.02 = 1.115، وهي تطابق تماماً جدول Groover (Table 10.1): انكماش تصلب 4.5% + انكماش صلب حجمي 7.5%. كما كبّرنا القالب البارد بنسبة 2.1% خطياً (إلى 110.04 mm) لتعويض الانكماش القطري.',
    reference: 'Groover Table 10.1 · CDA Physical Properties',
  },
  {
    id: 'qa6',
    topicTag: 'زمن التصلب وشفورنوف',
    questionAr: 'في قانون شفورنوف لماذا قسمتم الحجم على المساحة الخارجية فقط (A_outer) ولم تحسبوا المساحة الداخلية؟',
    answerAr:
      'لأن التبريد في الطرد المركزي الأفقي "اتجاهي من الخارج للداخل" (OD → ID). السطح الخارجي يلامس قالب الفولاذ المبرد بالماء (انتقال حراري سريع جداً)، بينما السطح الداخلي محاط بهواء محصور ساخن داخل تجويف مغلق، ففقد الحرارة منه مهمل مقارنة بالجدار الخارجي. وثابت القالب الفعال (23.5 s/cm²) ليس مفترضاً بل مشتق من توصيل فولاذ H13 ومقاومة طلاء الزركون البينية (h_i = 1500 W/m²·K).',
    reference: 'Chvorinov Rule · Campbell / Askeland Interfacial Resistance',
  },
  {
    id: 'qa7',
    topicTag: 'التحول من السباكة الرملية',
    questionAr: 'ما الذي كسبناه بالانتقال من السباكة الرملية (المرحلة 1) إلى الطرد المركزي الأفقي (المرحلة 2)؟',
    answerAr:
      'أربعة مكاسب ضخمة: (1) إلغاء القلب الرملي تماماً (Coreless) مما يلغي عيوب تعويم القلب والانفجارات الغازية، (2) قفز استخلاص السباكة الخام من ~55% إلى 97.1% لعدم وجود مصب وفائض ومجاري، (3) بنية مجهرية دقيقة ومتراصة خالية من مسامية الانكماش فتتحمل ضغط الماء العالي، (4) قالب معدني دائم يخدم آلاف الدورات بإنتاجية ~31 أنبوباً/ساعة.',
    reference: 'ASM Handbook Vol. 15 · Groover Ch. 11',
  },
  {
    id: 'qa8',
    topicTag: 'الأفقي مقابل العمودي',
    questionAr: 'لماذا اخترتم الطرد المركزي الأفقي (HCC) وليس العمودي (VCC)؟',
    answerAr:
      'في الطرد العمودي تؤثر الجاذبية طولياً فتجعل التجويف الداخلي مخروطياً (Parabolic Bore Taper) بمقدار L/G لكل جانب، ولذلك يحصره Groover بنسب طول لقطر صغيرة جداً (L/D ≤ 2). أما أنبوبنا طوله متر كامل بنسبة L/D = 9.28، فلا يمكن إنتاجه بسماكة متساوية من الطرف للطرف إلا بالطرد المركزي الأفقي (HCC).',
    reference: 'Groover Ch. 11 (Vertical vs. Horizontal Centrifugal Casting)',
  },
  {
    id: 'qa9',
    topicTag: 'مجرى الصب المتراجع',
    questionAr: 'لماذا يتحرك مجرى الصب (Launder) للخلف أثناء الصب في الـ 3D؟',
    answerAr:
      'هذه آلية De Lavaud الصناعية القياسية للأنابيب الطويلة. لأن زمن التصلّب قصير (17.6 ثانية)، لو سكبنا النحاس من طرف واحد سيقطع مسافة متر كامل وهو يبرد ويلتحم بارداً (Cold Shut). المجرى يدخل لنهاية القالب ويتراجع بسرعة متزامنة (L / t_pour = 160 mm/s) ليفرش المعدن حلزونياً بالتساوي.',
    reference: 'ASM Handbook Vol. 15 (De Lavaud Process)',
  },
  {
    id: 'qa10',
    topicTag: 'طاقة الصهر والـ OEE',
    questionAr: 'هل أرقام طاقة الصهر (0.280 kWh/kg) والـ OEE حقيقية أم افتراضية؟',
    answerAr:
      'طاقة الصهر مشتقة حرفياً من معادلة Groover (Eq. 10.1): الإنثالبي الحراري النظري للنحاس من 25 °C إلى 1170 °C يساوي 0.182 kWh/kg، وقسمناها على كفاءة فرن الحث القياسية (65% حسب ASM Vol. 15) فنتج 0.280 kWh/kg (أي 7.56 kWh للأنبوب). أما الـ OEE فمربوط حياً بحالة العيوب: أي Raining أو Cold Shut أو Hot Tearing يسقط الجودة فوراً إلى 0% Scrap.',
    reference: 'Groover Eq. 10.1 · ISO 22400 · ASM Vol. 15',
  },
];
