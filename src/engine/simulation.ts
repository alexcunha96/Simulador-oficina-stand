import {
  CAR_MODELS,
  CUSTOMER_NAMES,
  EQUIPMENT_CATALOG,
  FACILITY_UPGRADES,
  FAULTS_CATALOG,
  FLEET_CONTRACTS_CATALOG,
  LIFT_CATALOG,
  MARKETING_CAMPAIGNS,
  PART_LIST,
  PARTS_CATALOG,
  REST_PATTERN_INFO,
  ROADSIDE_LOCATIONS,
  SHIFT_INFO,
  STAFF_FIRST_NAMES,
  STAFF_LAST_NAMES,
  TUNING_UPGRADES_CATALOG,
  WARRANTY_PLANS,
  WEEKDAYS_PT,
  WORLD_EVENTS_CATALOG,
  isMechanicRole,
  liftRank,
} from '../data/catalog';
import {
  ActiveWarranty,
  AuctionCar,
  AutoRestockSettings,
  AutomationSettings,
  Bay,
  Candidate,
  CarSpec,
  Difficulty,
  Employee,
  EmployeeRole,
  EquipmentId,
  FaultId,
  GameNotification,
  GameState,
  LiftTier,
  PartId,
  QuoteRequest,
  RepairOrder,
  RoadsideCall,
  ShiftType,
  ShowroomCar,
  TuningUpgradeId,
  WarrantyClaim,
  WorldEvent,
  WorldEventId,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'automestre_oficina_stand_save_v1';

let uidCounter = 1;
export function makeId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function formatEUR(value: number): string {
  const rounded = Math.round(value);
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function formatTime(minuteOfDay: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minuteOfDay)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getWeekdayIndex(day: number): number {
  return (day - 1) % 7; // 0 = Seg ... 5 = Sáb, 6 = Dom
}

export function getWeekdayName(day: number): string {
  return WEEKDAYS_PT[getWeekdayIndex(day)];
}

export function getPartEventPriceMultiplier(state: Pick<GameState, 'worldEvent'>): number {
  return state.worldEvent?.id === 'promo_pecas' ? 0.78 : 1.0;
}

export function generatePlate(year: number): string {
  const letters = 'ABCDEFGHJLMPQRSTUVXZ';
  const rLet = () => letters[Math.floor(Math.random() * letters.length)];
  const rNum = () => String(randInt(10, 99));
  if (year < 1992) {
    return `${rLet()}${rLet()}-${rNum()}-${rNum()}`;
  }
  if (year >= 2020) {
    return `${rLet()}${rLet()}-${rNum()}-${rLet()}${rLet()}`;
  }
  return `${rNum()}-${rLet()}${rLet()}-${rNum()}`;
}

function isExoticSupercarModel(model: (typeof CAR_MODELS)[number]): boolean {
  return (
    model.brand === 'Ferrari' ||
    model.brand === 'Lamborghini' ||
    model.brand === 'Porsche' ||
    model.id === 'mercedesA45_amg'
  );
}

export function generateCarSpec(
  maxTier: 1 | 2 | 3 = 3,
  onlyClassic = false,
  excludeClassic = false,
  onlyExotic = false
): CarSpec {
  let eligible = CAR_MODELS.filter((m) => m.tier <= maxTier);
  if (onlyClassic) {
    eligible = CAR_MODELS.filter((m) => Boolean(m.isClassic));
  } else if (onlyExotic) {
    eligible = CAR_MODELS.filter((m) => isExoticSupercarModel(m));
  } else if (excludeClassic) {
    eligible = eligible.filter((m) => !m.isClassic);
  }
  if (eligible.length === 0) eligible = CAR_MODELS;

  // Keep supercars exciting and balanced when drawing from general Tier 3 pools
  let model = rand(eligible);
  if (!onlyClassic && !onlyExotic && maxTier === 3) {
    const regularPool = eligible.filter((m) => !isExoticSupercarModel(m));
    const exoticPool = eligible.filter((m) => isExoticSupercarModel(m));
    if (regularPool.length > 0 && exoticPool.length > 0) {
      model = Math.random() < 0.34 ? rand(exoticPool) : rand(regularPool);
    }
  }

  const year = randInt(model.yearRange[0], model.yearRange[1]);
  const color = rand(model.colors);

  let km: number;
  let baseMarketValue: number;
  if (model.isClassic) {
    km = Math.round(randInt(58000, 145000) / 500) * 500;
    baseMarketValue = Math.round((model.baseValue * (0.92 + Math.random() * 0.2)) / 100) * 100;
  } else if (model.baseValue >= 90000) {
    // Low-mileage exotic supercars retain collector market value
    const age = Math.max(1, 2026 - year);
    km = Math.round((age * randInt(2400, 5800)) / 500) * 500;
    const retention = Math.max(0.78, 1 - age * 0.018 - (km / 180000) * 0.12);
    baseMarketValue = Math.round((model.baseValue * retention) / 500) * 500;
  } else {
    const age = Math.max(1, 2026 - year);
    km = Math.round((age * randInt(11000, 24000)) / 500) * 500;
    const depreciation = Math.max(0.55, 1 - age * 0.05 - (km / 240000) * 0.22);
    baseMarketValue = Math.round((model.baseValue * depreciation) / 100) * 100;
  }

  return {
    modelId: model.id,
    brand: model.brand,
    model: model.model,
    year,
    km,
    plate: generatePlate(year),
    colorName: color.name,
    colorHex: color.hex,
    bodyStyle: model.bodyStyle,
    tier: model.tier,
    isClassic: model.isClassic,
    baseMarketValue,
    imageUrl: model.imageUrl,
  };
}

export function getRequiredPartsForFaults(faultIds: FaultId[]): Record<PartId, number> {
  const map = {} as Record<PartId, number>;
  for (const fid of faultIds) {
    const def = FAULTS_CATALOG[fid];
    if (!def) continue;
    for (const p of def.requiredParts) {
      map[p.partId] = (map[p.partId] || 0) + p.qty;
    }
  }
  return map;
}

export function getRequiredEquipmentForFaults(faultIds: FaultId[]): EquipmentId[] {
  const set = new Set<EquipmentId>();
  for (const fid of faultIds) {
    const def = FAULTS_CATALOG[fid];
    if (!def) continue;
    for (const eq of def.requiredEquipment) {
      set.add(eq);
    }
  }
  return Array.from(set);
}

export function getRequiredLiftForFaults(faultIds: FaultId[]): LiftTier {
  let maxTier: LiftTier = 'BASICO';
  for (const fid of faultIds) {
    const def = FAULTS_CATALOG[fid];
    if (!def) continue;
    if (liftRank(def.requiredLift) > liftRank(maxTier)) {
      maxTier = def.requiredLift;
    }
  }
  return maxTier;
}

export function calculateFaultsCostAndFairPrice(
  faultIds: FaultId[],
  carTier: 1 | 2 | 3
): { partsCost: number; fairPrice: number; totalWorkHours: number } {
  let partsCost = 0;
  let retailParts = 0;
  let laborTotal = 0;
  let totalWorkHours = 0;
  const tierMult = carTier === 3 ? 1.24 : carTier === 2 ? 1.09 : 1.0;

  for (const fid of faultIds) {
    const def = FAULTS_CATALOG[fid];
    if (!def) continue;
    totalWorkHours += def.workHours;
    laborTotal += def.workHours * def.laborRate * tierMult;
    for (const req of def.requiredParts) {
      const part = PARTS_CATALOG[req.partId];
      partsCost += part.unitCost * req.qty;
      retailParts += part.retailPrice * req.qty;
    }
  }

  const fairPrice = Math.round((retailParts + laborTotal) / 10) * 10;
  return { partsCost, fairPrice, totalWorkHours: Number(totalWorkHours.toFixed(1)) };
}

export function hasAllPartsInStock(
  faultIds: FaultId[],
  stock: Record<PartId, number>
): { ok: boolean; missing: { partId: PartId; needed: number; have: number }[] } {
  const req = getRequiredPartsForFaults(faultIds);
  const missing: { partId: PartId; needed: number; have: number }[] = [];
  for (const [pid, qty] of Object.entries(req) as [PartId, number][]) {
    const have = stock[pid] || 0;
    if (have < qty) {
      missing.push({ partId: pid, needed: qty, have });
    }
  }
  return { ok: missing.length === 0, missing };
}

export function checkOrderReadiness(
  order: RepairOrder,
  state: GameState
): {
  canStart: boolean;
  missingParts: { partId: PartId; needed: number; have: number }[];
  missingEquipment: EquipmentId[];
  requiredLift: LiftTier;
  compatibleFreeBay: Bay | null;
  reason: string;
} {
  const partsCheck = order.partsReserved
    ? { ok: true, missing: [] }
    : hasAllPartsInStock(order.faultIds, state.partsStock);

  const reqEq = getRequiredEquipmentForFaults(order.faultIds);
  const missingEquipment = reqEq.filter((eq) => !state.equipment.includes(eq));
  const requiredLift = getRequiredLiftForFaults(order.faultIds);

  const unlockedBays = state.bays.filter((b) => b.unlocked);
  const compatibleBays = unlockedBays.filter((b) => liftRank(b.liftTier) >= liftRank(requiredLift));
  const compatibleFreeBay = compatibleBays.find((b) => !b.activeOrderId) || null;

  let reason = 'Pronto para iniciar na oficina';
  if (!partsCheck.ok) {
    const names = partsCheck.missing.map((m) => PARTS_CATALOG[m.partId].name).join(', ');
    reason = `Falta stock: ${names}`;
  } else if (missingEquipment.length > 0) {
    const names = missingEquipment.map((eq) => EQUIPMENT_CATALOG[eq].name).join(', ');
    reason = `Falta maquinaria: ${names}`;
  } else if (compatibleBays.length === 0) {
    reason = `Requer ${LIFT_CATALOG[requiredLift].name}`;
  } else if (!compatibleFreeBay) {
    reason = 'Todas as baías compatíveis estão ocupadas';
  }

  return {
    canStart: partsCheck.ok && missingEquipment.length === 0 && compatibleFreeBay !== null,
    missingParts: partsCheck.missing,
    missingEquipment,
    requiredLift,
    compatibleFreeBay,
    reason,
  };
}

export function isEmployeeOnRestDay(emp: Employee, day: number): boolean {
  const wd = getWeekdayIndex(day); // 0=Seg .. 5=Sab, 6=Dom
  if (emp.restPattern === 'FIM_SEMANA') {
    return wd === 5 || wd === 6;
  }
  if (emp.restPattern === 'ROTATIVO') {
    let hash = 0;
    for (let i = 0; i < emp.id.length; i++) hash = (hash * 31 + emp.id.charCodeAt(i)) % 7;
    return wd === hash;
  }
  return false;
}

export function isEmployeeOnShift(emp: Employee, day: number, minuteOfDay: number): boolean {
  if (isEmployeeOnRestDay(emp, day)) return false;
  const shift = SHIFT_INFO[emp.shift];
  return minuteOfDay >= shift.startMinute && minuteOfDay < shift.endMinute;
}

export function getEffectiveExpectedSalary(emp: { expectedSalary: number; shift: ShiftType }): number {
  return Math.round((emp.expectedSalary * SHIFT_INFO[emp.shift].salaryMultiplier) / 25) * 25;
}

export function calculateQuoteAcceptanceChance(
  quote: Pick<QuoteRequest, 'fairPrice' | 'quotedPrice' | 'priceSensitivity'>,
  reputation: number
): number {
  const ratio = quote.quotedPrice / Math.max(1, quote.fairPrice);
  const repBonus = (reputation - 50) * 0.004;
  let chance = 0.78 + repBonus - (ratio - 1.0) * 1.65 * quote.priceSensitivity;
  if (ratio <= 0.85) chance += 0.14;
  return Math.max(0.05, Math.min(0.98, chance));
}

export function calculateDailyUpkeep(state: GameState): {
  rent: number;
  baysUpkeep: number;
  equipmentUpkeep: number;
  dailyWages: number;
  loanPayments: number;
  fleetRetainers: number;
  total: number;
} {
  const unlockedBaysCount = state.bays.filter((b) => b.unlocked).length;
  const rent = FACILITY_UPGRADES.baseRentDaily + (state.maxShowroomSlots - 2) * 32;
  const baysUpkeep = unlockedBaysCount * FACILITY_UPGRADES.bayDailyUpkeep;
  const equipmentUpkeep = state.equipment.reduce(
    (sum, eqId) => sum + (EQUIPMENT_CATALOG[eqId]?.dailyUpkeep || 0),
    0
  );
  const dailyWages = Math.round(
    state.employees.reduce((sum, emp) => sum + emp.monthlySalary / 22, 0)
  );
  const loanPayments = (state.activeLoans || []).reduce(
    (sum, loan) => sum + Math.min(loan.dailyPayment, loan.remainingBalance),
    0
  );
  const fleetRetainers = (state.fleetContracts || []).reduce(
    (sum, fc) => sum + (FLEET_CONTRACTS_CATALOG[fc.id]?.dailyRetainer || 0),
    0
  );
  return {
    rent,
    baysUpkeep,
    equipmentUpkeep,
    dailyWages,
    loanPayments,
    fleetRetainers,
    total: rent + baysUpkeep + equipmentUpkeep + dailyWages + loanPayments,
  };
}

export function generateQuoteRequest(state: GameState): QuoteRequest {
  const isVipEvent = state.worldEvent?.id === 'revista_tuning';
  const maxTier: 1 | 2 | 3 =
    state.reputation >= 62 || isVipEvent ? 3 : state.reputation >= 45 ? 2 : 1;
  const car = generateCarSpec(maxTier, false, Math.random() < 0.85);
  const isVip = car.tier === 3 && (car.baseMarketValue >= 50000 || isVipEvent);

  const allFaults = Object.values(FAULTS_CATALOG);
  const unlockedMaxLift = state.bays
    .filter((b) => b.unlocked)
    .reduce<LiftTier>(
      (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
      'BASICO'
    );

  const achievableFaults = allFaults.filter(
    (f) =>
      liftRank(f.requiredLift) <= liftRank(unlockedMaxLift) &&
      f.requiredEquipment.every((eq) => state.equipment.includes(eq))
  );

  // Bias faults based on active World Event!
  let eventFavored: FaultId[] = [];
  if (state.worldEvent?.id === 'tempestade') {
    eventFavored = ['travoes_desgastados', 'pneus_carecas', 'bateria_morta', 'alternador_avariado'];
  } else if (state.worldEvent?.id === 'onda_calor') {
    eventFavored = ['ar_condicionado', 'bateria_morta', 'junta_cabeca', 'revisao_completa'];
  } else if (state.worldEvent?.id === 'revista_tuning') {
    eventFavored = [
      'jantes_desportivas',
      'escape_desportivo',
      'kit_estetico_sport',
      'reprogramacao_stage1',
      'reprogramacao_stage2',
    ];
  }

  const eventPool = achievableFaults.filter((f) => eventFavored.includes(f.id));
  const pool =
    eventPool.length > 0 && Math.random() < 0.55
      ? eventPool
      : Math.random() < 0.8 && achievableFaults.length > 0
        ? achievableFaults
        : allFaults;

  const primaryFault = rand(pool);
  const faultIds: FaultId[] = [primaryFault.id];

  if (Math.random() < 0.28 && pool.length > 1) {
    const secondary = rand(pool.filter((f) => f.id !== primaryFault.id));
    if (secondary) faultIds.push(secondary.id);
  }

  const { partsCost, fairPrice: baseFair } = calculateFaultsCostAndFairPrice(faultIds, car.tier);
  const fairPrice = isVip ? Math.round((baseFair * 1.15) / 10) * 10 : baseFair;
  const priceSensitivity = Number(
    (isVip ? 0.72 + Math.random() * 0.3 : 0.78 + Math.random() * 0.48).toFixed(2)
  );

  return {
    id: makeId('quote'),
    customerName: rand(CUSTOMER_NAMES),
    car,
    faultIds,
    partsCost,
    fairPrice,
    quotedPrice: fairPrice,
    priceSensitivity,
    isVip,
    arrivedDay: state.day,
    arrivedMinute: state.minuteOfDay,
    expiresAtMinute: Math.min(1200, state.minuteOfDay + randInt(160, 260)),
  };
}

export function generateRoadsideCall(state: GameState): RoadsideCall {
  const maxTier: 1 | 2 | 3 = state.reputation >= 60 ? 3 : 2;
  const car = generateCarSpec(maxTier, false, true);
  const unlockedMaxLift = state.bays
    .filter((b) => b.unlocked)
    .reduce<LiftTier>(
      (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
      'BASICO'
    );

  const candidateRoadsideFaults: FaultId[] = [
    'bateria_morta',
    'alternador_avariado',
    'pneus_carecas',
    'embraiagem_patinar',
    'turbo_partido',
    'correia_distribuicao',
    'travoes_desgastados',
    'falha_ecu',
  ];
  const roadsideFaultPool: FaultId[] = candidateRoadsideFaults.filter((fid) => {
    const f = FAULTS_CATALOG[fid];
    return (
      liftRank(f.requiredLift) <= liftRank(unlockedMaxLift) &&
      f.requiredEquipment.every((eq) => state.equipment.includes(eq))
    );
  });

  const faultId: FaultId =
    roadsideFaultPool.length > 0 ? rand(roadsideFaultPool) : 'bateria_morta';
  const distanceKm = randInt(8, 52);
  const towFee = Math.round((160 + distanceKm * 5.5) / 10) * 10;
  const { fairPrice } = calculateFaultsCostAndFairPrice([faultId], car.tier);
  // Emergency repairs pay 35% above standard table
  const repairReward = Math.round((fairPrice * 1.35) / 10) * 10;

  return {
    id: makeId('tow'),
    customerName: rand(CUSTOMER_NAMES),
    location: rand(ROADSIDE_LOCATIONS),
    distanceKm,
    car,
    faultIds: [faultId],
    towFee,
    repairReward,
    arrivedMinute: state.minuteOfDay,
    expiresAtMinute: Math.min(1200, state.minuteOfDay + randInt(90, 150)),
  };
}

export const DEFAULT_AUTO_RESTOCK: AutoRestockSettings = {
  enabled: true,
  mode: 'STOCK_MINIMO',
  express: false,
  minStockTarget: 2,
  minCashReserve: 1500,
};

export const DEFAULT_AUTOMATION: AutomationSettings = {
  autoQuotes: true,
  quoteMargin: 1.05,
  autoTowDispatch: true,
  autoWarrantyHonor: true,
  autoAssignMechanics: true,
  autoStandRestore: true,
  autoStandTuning: false,
  autoStandList: true,
  defaultWarrantyPlan: 'MESES_12',
  autoStandSell: true,
  minOfferPercent: 95,
  autoAuctionBuy: false,
  auctionMinCashReserve: 12000,
};

export function generateCandidate(day: number, forcedRole?: EmployeeRole): Candidate {
  const roles: EmployeeRole[] = [
    'MECANICO',
    'ELETROMECANICO',
    'ESPECIALISTA_MOTOR',
    'TECNICO_ECU',
    'VENDEDOR',
    'GESTOR_STOCK',
    'RECECIONISTA',
    'DIRETOR_STAND',
  ];
  const role = forcedRole || rand(roles);
  const skill = randInt(1, Math.min(5, 2 + Math.floor(day / 4) + randInt(0, 2)));
  const quality = randInt(1, Math.min(5, 2 + Math.floor(day / 4) + randInt(0, 2)));
  const roleBase =
    role === 'DIRETOR_STAND'
      ? 1550
      : role === 'TECNICO_ECU'
        ? 1450
        : role === 'ESPECIALISTA_MOTOR'
          ? 1350
          : role === 'RECECIONISTA'
            ? 1260
            : role === 'ELETROMECANICO'
              ? 1220
              : role === 'VENDEDOR'
                ? 1180
                : role === 'GESTOR_STOCK'
                  ? 1120
                  : 1080;
  const expectedSalary = Math.round((roleBase + (skill + quality - 2) * 145) / 50) * 50;
  const hiringFee = Math.round((expectedSalary * 0.35) / 50) * 50;

  const bios: Record<EmployeeRole, string[]> = {
    MECANICO: [
      'Experiência sólida em revisões rápidas, travões, jantes e suspensões.',
      'Metódico e fiável em reparações diárias de oficina.',
      'Formação técnica em mecânica automóvel e alinhamentos.',
    ],
    ELETROMECANICO: [
      'Domina diagnóstico elétrico, alternadores e sistemas Start-Stop.',
      'Certificado em climatização automóvel e redes CAN.',
    ],
    ESPECIALISTA_MOTOR: [
      'Antigo chefe de oficina especialista em turbos, escapes e embraiagens.',
      'Meticuloso em retificações de cabeça, distribuição e restauro clássico.',
    ],
    TECNICO_ECU: [
      'Especialista em reprogramação Stage 1 & Stage 2 em dinamómetro.',
      'Perito em eletrónica avançada e resolução de falhas intermitentes.',
    ],
    VENDEDOR: [
      'Boa carteira de clientes e capacidade de fechar propostas automaticamente no Stand.',
      'Especializado em venda de seminovos e desportivos com garantia alargada.',
    ],
    GESTOR_STOCK: [
      'Encomenda automaticamente peças em falta e negocia descontos com fornecedores.',
      'Especialista em logística automóvel, controlo de inventário e reposição de stock.',
    ],
    RECECIONISTA: [
      'Automatiza orçamentos de clientes, despacha o reboque 24h e gere garantias.',
      'Experiência em receção ativa de concessionário e coordenação de assistência em viagem.',
    ],
    DIRETOR_STAND: [
      'Gere o Stand de ponta a ponta: compra no leilão, envia para restauro/tuning e fecha vendas.',
      'Diretor comercial habituado a operar grandes stands de seminovos e clássicos.',
    ],
  };

  return {
    id: makeId('cand'),
    name: `${rand(STAFF_FIRST_NAMES)} ${rand(STAFF_LAST_NAMES)}`,
    role,
    skill,
    quality,
    expectedSalary,
    hiringFee,
    bio: rand(bios[role]),
  };
}

export function generateAuctionCar(
  day: number,
  forceClassic = false,
  forceExotic = false,
  forcedMaxTier?: 1 | 2 | 3
): AuctionCar {
  const isClassicSpecial = !forceExotic && (forceClassic || (day >= 2 && Math.random() < 0.16));
  const maxTier: 1 | 2 | 3 = forcedMaxTier ?? (forceExotic ? 3 : day >= 4 ? 3 : day >= 2 ? 2 : 1);
  const car = generateCarSpec(maxTier, isClassicSpecial, !isClassicSpecial, forceExotic);

  const basicAndMid: FaultId[] = [
    'revisao_completa',
    'travoes_desgastados',
    'bateria_morta',
    'suspensao_gasta',
    'embraiagem_patinar',
    'alternador_avariado',
    'pneus_carecas',
  ];
  const advanced: FaultId[] = [
    'turbo_partido',
    'falha_ecu',
    'injetores_entupidos',
    'junta_cabeca',
    'correia_distribuicao',
    'pintura_carrocaria',
  ];

  const f1 = rand(basicAndMid);
  const pool2 = car.tier >= 2 || isClassicSpecial ? [...basicAndMid, ...advanced] : basicAndMid;
  const f2 = rand(pool2.filter((f) => f !== f1));
  const visibleFaultIds: FaultId[] =
    isClassicSpecial || forceExotic || Math.random() < 0.6 ? [f1, f2] : [f1];

  const hiddenFaultIds: FaultId[] = [];
  if (isClassicSpecial || Math.random() < 0.45) {
    const hPool = [...basicAndMid, ...advanced].filter((f) => !visibleFaultIds.includes(f));
    hiddenFaultIds.push(rand(hPool));
  }

  const allFaults = [...visibleFaultIds, ...hiddenFaultIds];
  const { fairPrice } = calculateFaultsCostAndFairPrice(allFaults, car.tier);

  const restoredValue = isClassicSpecial
    ? Math.round((car.baseMarketValue * 1.28) / 100) * 100
    : car.baseMarketValue;

  const discountFactor = isClassicSpecial
    ? 0.48 + Math.random() * 0.1
    : forceExotic
      ? 0.56 + Math.random() * 0.12
      : 0.54 + Math.random() * 0.14;
  const rawPrice = restoredValue * discountFactor - fairPrice * 0.52;
  const purchasePrice = Math.max(1600, Math.round(rawPrice / 100) * 100);

  return {
    id: makeId('auc'),
    car,
    visibleFaultIds,
    hiddenFaultIds,
    inspectedWithObd: false,
    purchasePrice,
    estimatedRestoredValue: restoredValue,
    isClassicSpecial,
  };
}

export function generateAuctionBatch(day: number): AuctionCar[] {
  return [
    generateAuctionCar(day, true, false), // Guaranteed Classic Collector opportunity
    generateAuctionCar(day, false, true), // Guaranteed Supercar / AMG exotic opportunity
    generateAuctionCar(day, false, true), // Second Supercar / AMG exotic opportunity
    generateAuctionCar(day, false, false, 1), // Affordable starter car
    generateAuctionCar(day, false, false, 2), // Mid-tier car
    generateAuctionCar(day, false, false, 3), // High-tier mixed car
  ];
}

export function generateCandidatePool(day: number, existingEmployees: Employee[]): Candidate[] {
  const hasStockMgr = existingEmployees.some((e) => e.role === 'GESTOR_STOCK');
  const hasRecep = existingEmployees.some((e) => e.role === 'RECECIONISTA');
  const hasDirStand = existingEmployees.some((e) => e.role === 'DIRETOR_STAND');

  const pool: Candidate[] = [];
  if (!hasStockMgr) pool.push(generateCandidate(day, 'GESTOR_STOCK'));
  if (!hasRecep) pool.push(generateCandidate(day, 'RECECIONISTA'));
  if (!hasDirStand) pool.push(generateCandidate(day, 'DIRETOR_STAND'));

  while (pool.length < 6) {
    pool.push(generateCandidate(day));
  }
  return pool.slice(0, 6);
}

function emptyStock(): Record<PartId, number> {
  const stock = {} as Record<PartId, number>;
  for (const part of PART_LIST) {
    stock[part.id] = 0;
  }
  return stock;
}

export function createInitialGameState(difficulty: Difficulty): GameState {
  const startingCash =
    difficulty === 'APRENDIZ' ? 24000 : difficulty === 'EMPRESARIO' ? 14500 : 8500;
  const startingRep = difficulty === 'APRENDIZ' ? 56 : difficulty === 'EMPRESARIO' ? 50 : 44;

  const stock = emptyStock();
  stock.oleo_filtros = 4;
  stock.pastilhas_discos = 3;
  stock.bateria_agm = 2;
  stock.amortecedores = 1;

  const starterEmp: Employee = {
    id: makeId('emp'),
    name: 'Carlos Nogueira',
    role: 'MECANICO',
    skill: 2,
    quality: 3,
    monthlySalary: 1200,
    expectedSalary: 1200,
    shift: 'INTEIRO',
    restPattern: 'FIM_SEMANA',
    morale: 82,
    fatigue: 10,
    assignedBayId: 'bay_1',
    hiredDay: 1,
    completedJobs: 0,
  };

  const bays: Bay[] = [0, 1, 2, 3, 4, 5].map((idx) => ({
    id: `bay_${idx + 1}`,
    index: idx,
    unlocked: idx === 0 || (difficulty === 'APRENDIZ' && idx === 1),
    liftTier: idx === 0 ? 'DUAS_COLUNAS' : 'BASICO',
    activeOrderId: null,
    assignedEmployeeId: idx === 0 ? starterEmp.id : null,
  }));

  const baseState: GameState = {
    phase: 'PLAYING',
    difficulty,
    cash: startingCash,
    reputation: startingRep,
    day: 1,
    minuteOfDay: 480,
    speed: 1,
    soundEnabled: true,
    autoAssignBays: false,
    autoAdvanceDays: false,
    autoRestock: { ...DEFAULT_AUTO_RESTOCK },
    automation: { ...DEFAULT_AUTOMATION },

    bays,
    maxShowroomSlots: 2,
    equipment: difficulty === 'APRENDIZ' ? ['ferramentas_pro'] : [],
    partsStock: stock,
    partOrders: [],

    quotes: [],
    roadsideCalls: [],
    orders: [],
    employees: [starterEmp],
    candidates: generateCandidatePool(1, [starterEmp]),

    auctionCars: generateAuctionBatch(1),
    showroomCars: [],
    warranties: [],
    warrantyClaims: [],

    fleetContracts: [],
    activeLoans: [],
    marketingCampaign: null,
    worldEvent: null,
    dailyHistory: [],

    ledger: [],
    todayStats: {
      revenue: 0,
      expenses: 0,
      repairsCompleted: 0,
      carsSold: 0,
      quotesAccepted: 0,
      quotesRejected: 0,
      warrantyClaims: 0,
    },
    lastDaySummary: null,
    notifications: [
      {
        id: makeId('notif'),
        day: 1,
        minute: 480,
        tone: 'info',
        text: 'Bem-vindo à AutoMestre! Tens 2 clientes na Receção e um Clássico no Leilão do Stand.',
      },
    ],
    totalRepairsCompleted: 0,
    totalCarsSold: 0,
    totalProfit: 0,
    totalTowsCompleted: 0,
  };

  const q1 = generateQuoteRequest(baseState);
  q1.faultIds = ['revisao_completa'];
  const c1 = calculateFaultsCostAndFairPrice(q1.faultIds, q1.car.tier);
  q1.partsCost = c1.partsCost;
  q1.fairPrice = c1.fairPrice;
  q1.quotedPrice = c1.fairPrice;

  const q2 = generateQuoteRequest(baseState);
  q2.faultIds = ['travoes_desgastados'];
  const c2 = calculateFaultsCostAndFairPrice(q2.faultIds, q2.car.tier);
  q2.partsCost = c2.partsCost;
  q2.fairPrice = c2.fairPrice;
  q2.quotedPrice = c2.fairPrice;

  baseState.quotes = [q1, q2];
  return baseState;
}

export function pushNotification(
  list: GameNotification[],
  day: number,
  minute: number,
  tone: GameNotification['tone'],
  text: string
): GameNotification[] {
  const next = [{ id: makeId('notif'), day, minute, tone, text }, ...list];
  return next.slice(0, 22);
}

export function recordFinance(
  state: GameState,
  type: 'RECEITA' | 'DESPESA',
  category: string,
  description: string,
  amount: number
): void {
  const cleanAmt = Math.round(amount);
  if (cleanAmt <= 0) return;
  if (type === 'RECEITA') {
    state.cash += cleanAmt;
    state.todayStats.revenue += cleanAmt;
    state.totalProfit += cleanAmt;
  } else {
    state.cash -= cleanAmt;
    state.todayStats.expenses += cleanAmt;
    state.totalProfit -= cleanAmt;
  }
  state.ledger = [
    {
      id: makeId('fin'),
      day: state.day,
      minute: state.minuteOfDay,
      type,
      category,
      description,
      amount: cleanAmt,
    },
    ...state.ledger,
  ].slice(0, 100);
}

export function startRepairOnBay(
  state: GameState,
  orderId: string,
  preferredBayId?: string
): { state: GameState; started: boolean; message: string } {
  const next: GameState = structuredClone(state);
  const order = next.orders.find((o) => o.id === orderId);
  if (!order || order.status !== 'ESPERA') {
    return { state, started: false, message: 'Ordem não está em espera.' };
  }

  const readiness = checkOrderReadiness(order, next);
  if (!readiness.canStart) {
    return { state, started: false, message: readiness.reason };
  }

  let targetBay = preferredBayId
    ? next.bays.find(
        (b) =>
          b.id === preferredBayId &&
          b.unlocked &&
          !b.activeOrderId &&
          liftRank(b.liftTier) >= liftRank(readiness.requiredLift)
      )
    : readiness.compatibleFreeBay;

  if (!targetBay) targetBay = readiness.compatibleFreeBay;
  if (!targetBay) {
    return { state, started: false, message: 'Nenhuma baía compatível livre.' };
  }

  if (!order.partsReserved) {
    const reqParts = getRequiredPartsForFaults(order.faultIds);
    for (const [pid, qty] of Object.entries(reqParts) as [PartId, number][]) {
      next.partsStock[pid] = Math.max(0, (next.partsStock[pid] || 0) - qty);
    }
    order.partsReserved = true;
  }

  order.status = 'EM_REPARACAO';
  order.bayId = targetBay.id;
  order.waitReason = undefined;
  targetBay.activeOrderId = order.id;

  // Auto-assign an unassigned on-shift mechanic if this bay has none
  if (!targetBay.assignedEmployeeId) {
    const freeMech =
      next.employees.find(
        (e) =>
          isMechanicRole(e.role) &&
          !e.assignedBayId &&
          isEmployeeOnShift(e, next.day, next.minuteOfDay)
      ) || next.employees.find((e) => isMechanicRole(e.role) && !e.assignedBayId);
    if (freeMech) {
      freeMech.assignedBayId = targetBay.id;
      targetBay.assignedEmployeeId = freeMech.id;
    }
  }

  next.notifications = pushNotification(
    next.notifications,
    next.day,
    next.minuteOfDay,
    'info',
    `${order.car.brand} ${order.car.model} entrou na Baía ${targetBay.index + 1}.`
  );

  return { state: next, started: true, message: 'Reparação iniciada!' };
}

export function dispatchRoadsideCallInPlace(next: GameState, callId: string, byEmployeeName?: string): boolean {
  const idx = next.roadsideCalls.findIndex((c) => c.id === callId);
  if (idx === -1 || !next.equipment.includes('camiao_reboque')) return false;
  const call = next.roadsideCalls[idx];
  next.roadsideCalls.splice(idx, 1);

  recordFinance(
    next,
    'RECEITA',
    'Reboque 24h',
    `Assistência em viagem (${call.location}) · ${call.car.brand} ${call.car.model}`,
    call.towFee
  );

  const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice(
    call.faultIds,
    call.car.tier
  );

  const order: RepairOrder = {
    id: makeId('ord'),
    source: 'REBOQUE',
    status: 'ESPERA',
    car: call.car,
    customerName: `Reboque · ${call.customerName}`,
    faultIds: call.faultIds,
    agreedPrice: call.repairReward,
    partsCostAtQuote: partsCost,
    partsReserved: false,
    progress: 0,
    totalWorkHours,
    qualityScore: 0,
    bayId: null,
    createdDay: next.day,
  };
  next.orders = [order, ...next.orders];
  next.totalTowsCompleted = (next.totalTowsCompleted || 0) + 1;
  next.reputation = Math.min(100, next.reputation + 1);

  next.notifications = pushNotification(
    next.notifications,
    next.day,
    next.minuteOfDay,
    'success',
    `${byEmployeeName ? `[Auto ${byEmployeeName}] ` : ''}Reboque concluído (+${formatEUR(call.towFee)}): ${call.car.brand} ${call.car.model} chegou à oficina.`
  );
  return true;
}

export function queueStandTuningInPlace(
  next: GameState,
  showroomCarId: string,
  upgradeId: TuningUpgradeId
): boolean {
  const upg = TUNING_UPGRADES_CATALOG[upgradeId];
  if (!upg) return false;
  if (!upg.requiredEquipment.every((eq) => next.equipment.includes(eq))) return false;
  const sc = next.showroomCars.find((c) => c.id === showroomCarId);
  if (!sc) return false;
  if (sc.tuningUpgrades.includes(upgradeId)) return false;

  const alreadyQueued = next.orders.some(
    (o) =>
      o.standCarId === showroomCarId &&
      (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
  );
  if (alreadyQueued) return false;

  const fault = FAULTS_CATALOG[upg.faultId];
  const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice([upg.faultId], sc.car.tier);
  sc.repairSpend += partsCost;

  const order: RepairOrder = {
    id: makeId('ord'),
    source: 'STAND_RESTAURO',
    status: 'ESPERA',
    car: sc.car,
    customerName: `Tuning Stand · ${upg.shortLabel}`,
    faultIds: [upg.faultId],
    agreedPrice: 0,
    partsCostAtQuote: partsCost,
    partsReserved: fault.requiredParts.length === 0,
    progress: 0,
    totalWorkHours,
    qualityScore: 0,
    bayId: null,
    createdDay: next.day,
    standCarId: sc.id,
  };
  next.orders = [order, ...next.orders];
  next.notifications = pushNotification(
    next.notifications,
    next.day,
    next.minuteOfDay,
    'info',
    `${sc.car.brand} ${sc.car.model} entrou na fila para ${upg.label}.`
  );
  return true;
}

function acceptStandOfferInPlace(
  next: GameState,
  showroomCarId: string,
  byEmployeeName?: string
): boolean {
  const target = next.showroomCars.find((c) => c.id === showroomCarId);
  if (!target || !target.activeOffer) return false;

  const offer = target.activeOffer;
  const plan = WARRANTY_PLANS[target.warrantyPlan];

  recordFinance(
    next,
    'RECEITA',
    'Venda Stand',
    `${byEmployeeName ? `[${byEmployeeName}] ` : ''}Venda ${target.car.brand} ${target.car.model} a ${offer.buyerName}`,
    offer.offeredPrice
  );

  const newWarranty: ActiveWarranty = {
    id: makeId('war'),
    car: target.car,
    buyerName: offer.buyerName,
    soldPrice: offer.offeredPrice,
    soldDay: next.day,
    durationDays: plan.durationDays,
    planId: target.warrantyPlan,
    repairQuality: target.repairQuality || 78,
    unfixedFaultCount: target.pendingFaultIds.length,
    claimsCount: 0,
    status: plan.durationDays > 0 ? 'ATIVA' : 'EXPIRADA',
  };

  next.warranties = [newWarranty, ...next.warranties];
  next.showroomCars = next.showroomCars.filter((c) => c.id !== showroomCarId);
  next.todayStats.carsSold += 1;
  next.totalCarsSold += 1;
  next.reputation = Math.min(100, next.reputation + (target.pendingFaultIds.length === 0 ? 3 : 0));

  next.notifications = pushNotification(
    next.notifications,
    next.day,
    next.minuteOfDay,
    'success',
    `${byEmployeeName ? `[Auto ${byEmployeeName}] ` : ''}Vendido! ${target.car.brand} ${target.car.model} por ${formatEUR(offer.offeredPrice)}.`
  );
  return true;
}

export interface TickEvents {
  completedRepair: boolean;
  newQuote: boolean;
  newBuyerOffer: boolean;
  warrantyClaim: boolean;
  partsDelivered: boolean;
  newRoadsideCall: boolean;
  dayEnded: boolean;
}

export function advanceSimulationTick(
  prevState: GameState,
  deltaMinutes = 10
): { state: GameState; events: TickEvents } {
  const events: TickEvents = {
    completedRepair: false,
    newQuote: false,
    newBuyerOffer: false,
    warrantyClaim: false,
    partsDelivered: false,
    newRoadsideCall: false,
    dayEnded: false,
  };

  if (prevState.phase !== 'PLAYING') {
    return { state: prevState, events };
  }

  const next: GameState = structuredClone(prevState);
  if (!next.automation) next.automation = { ...DEFAULT_AUTOMATION };
  if (!next.roadsideCalls) next.roadsideCalls = [];
  next.minuteOfDay += deltaMinutes;

  const auto = next.automation;
  const campaignDef = next.marketingCampaign
    ? MARKETING_CAMPAIGNS[next.marketingCampaign.id]
    : null;
  const partEventMult = getPartEventPriceMultiplier(next);

  // 1. Deliver incoming part orders
  const remainingOrders = [];
  for (const po of next.partOrders) {
    const arrived =
      po.arrivalDay < next.day ||
      (po.arrivalDay === next.day && po.arrivalMinute <= next.minuteOfDay);
    if (arrived) {
      next.partsStock[po.partId] = (next.partsStock[po.partId] || 0) + po.quantity;
      events.partsDelivered = true;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Encomenda entregue: +${po.quantity}x ${PARTS_CATALOG[po.partId].name}.`
      );
    } else {
      remainingOrders.push(po);
    }
  }
  next.partOrders = remainingOrders;

  // 2. Expire old unanswered quotes & spawn random customer quotes
  next.quotes = next.quotes.filter(
    (q) => q.feedback !== undefined || q.expiresAtMinute > next.minuteOfDay
  );
  const activePendingQuotes = next.quotes.filter((q) => !q.feedback);

  const eventQuoteMult =
    next.worldEvent?.id === 'tempestade'
      ? 1.6
      : next.worldEvent?.id === 'onda_calor'
        ? 1.45
        : next.worldEvent?.id === 'revista_tuning'
          ? 1.5
          : 1.0;
  const campaignQuoteMult = campaignDef ? campaignDef.quoteBoost : 1.0;
  const quoteChance =
    (0.055 + (next.reputation / 100) * 0.055 + next.bays.filter((b) => b.unlocked).length * 0.013) *
    eventQuoteMult *
    campaignQuoteMult *
    (deltaMinutes / 10);

  if (
    next.minuteOfDay < 1140 &&
    activePendingQuotes.length < 6 &&
    Math.random() < quoteChance
  ) {
    const q = generateQuoteRequest(next);
    next.quotes = [q, ...next.quotes];
    events.newQuote = true;
    next.notifications = pushNotification(
      next.notifications,
      next.day,
      next.minuteOfDay,
      'info',
      `Novo pedido${q.isVip ? ' VIP' : ''}: ${q.customerName} (${q.car.brand} ${q.car.model}).`
    );
  }

  // 2b. Expire & spawn Roadside Tow Emergencies (if tow truck owned)
  next.roadsideCalls = next.roadsideCalls.filter((c) => c.expiresAtMinute > next.minuteOfDay);
  if (
    next.equipment.includes('camiao_reboque') &&
    next.minuteOfDay < 1120 &&
    next.roadsideCalls.length < 3
  ) {
    const towBaseChance =
      (next.worldEvent?.id === 'tempestade' ? 0.068 : 0.032) * (deltaMinutes / 10);
    if (Math.random() < towBaseChance) {
      const call = generateRoadsideCall(next);
      next.roadsideCalls = [call, ...next.roadsideCalls];
      events.newRoadsideCall = true;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'warning',
        `Urgência Reboque 24h! ${call.car.brand} ${call.car.model} avariado em ${call.location} (+${formatEUR(call.towFee)}).`
      );
    }
  }

  // 2c. RECECIONISTA automation: auto-quotes, auto-tow dispatch & auto-warranty resolution
  const activeReceptionists = next.employees.filter(
    (e) => e.role === 'RECECIONISTA' && isEmployeeOnShift(e, next.day, next.minuteOfDay)
  );
  if (activeReceptionists.length > 0) {
    const leadRecep = activeReceptionists.reduce((b, c) => (c.skill > b.skill ? c : b));
    const dtHoursLocal = deltaMinutes / 60;

    // Auto-dispatch Tow Truck
    if (auto.autoTowDispatch && next.roadsideCalls.length > 0 && next.equipment.includes('camiao_reboque')) {
      const targetCall = next.roadsideCalls[0];
      if (dispatchRoadsideCallInPlace(next, targetCall.id, leadRecep.name)) {
        leadRecep.completedJobs += 1;
        leadRecep.fatigue = Math.min(100, leadRecep.fatigue + 2);
      }
    }

    // Auto-honor Warranty Claims in workshop
    if (auto.autoWarrantyHonor && next.warrantyClaims.length > 0) {
      const claim = next.warrantyClaims[0];
      next.warrantyClaims = next.warrantyClaims.filter((c) => c.id !== claim.id);
      const w = next.warranties.find((wr) => wr.id === claim.warrantyId);
      if (w) w.status = 'EM_OFICINA';
      const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice(
        [claim.faultId],
        claim.car.tier
      );
      next.orders = [
        {
          id: makeId('ord'),
          source: 'GARANTIA',
          status: 'ESPERA',
          car: claim.car,
          customerName: `Garantia · ${claim.buyerName}`,
          faultIds: [claim.faultId],
          agreedPrice: 0,
          partsCostAtQuote: partsCost,
          partsReserved: false,
          progress: 0,
          totalWorkHours,
          qualityScore: 0,
          bayId: null,
          createdDay: next.day,
          warrantyId: claim.warrantyId,
        },
        ...next.orders,
      ];
      leadRecep.completedJobs += 1;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `[Auto ${leadRecep.name}] Garantia de ${claim.buyerName} aceite e enviada para a oficina.`
      );
    }

    // Auto-respond to customer Quotes (1 per tick when waiting >= 10 mins)
    if (auto.autoQuotes) {
      const bestLift = next.bays
        .filter((b) => b.unlocked)
        .reduce<LiftTier>(
          (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
          'BASICO'
        );
      const candidateQuote = next.quotes.find((q) => !q.feedback);
      if (candidateQuote) {
        const reqEq = getRequiredEquipmentForFaults(candidateQuote.faultIds);
        const reqLift = getRequiredLiftForFaults(candidateQuote.faultIds);
        const canDo =
          reqEq.every((eq) => next.equipment.includes(eq)) &&
          liftRank(bestLift) >= liftRank(reqLift);

        if (canDo) {
          const targetPrice =
            Math.round((candidateQuote.fairPrice * auto.quoteMargin) / 10) * 10;
          candidateQuote.quotedPrice = targetPrice;
          const skillBonus = leadRecep.skill * 0.025;
          const chance = Math.min(
            0.98,
            calculateQuoteAcceptanceChance(candidateQuote, next.reputation) + skillBonus
          );
          if (Math.random() < chance) {
            next.todayStats.quotesAccepted += 1;
            const { totalWorkHours } = calculateFaultsCostAndFairPrice(
              candidateQuote.faultIds,
              candidateQuote.car.tier
            );
            next.orders = [
              {
                id: makeId('ord'),
                source: 'CLIENTE',
                status: 'ESPERA',
                car: candidateQuote.car,
                customerName: candidateQuote.customerName,
                faultIds: candidateQuote.faultIds,
                agreedPrice: targetPrice,
                partsCostAtQuote: candidateQuote.partsCost,
                partsReserved: false,
                progress: 0,
                totalWorkHours,
                qualityScore: 0,
                bayId: null,
                createdDay: next.day,
              },
              ...next.orders,
            ];
            leadRecep.completedJobs += 1;
            leadRecep.fatigue = Math.min(100, leadRecep.fatigue + 1.8);
            next.notifications = pushNotification(
              next.notifications,
              next.day,
              next.minuteOfDay,
              'success',
              `[Auto ${leadRecep.name}] Orçamento fechado (${formatEUR(targetPrice)}) — ${candidateQuote.car.brand} ${candidateQuote.car.model}.`
            );
          } else {
            next.todayStats.quotesRejected += 1;
          }
          next.quotes = next.quotes.filter((q) => q.id !== candidateQuote.id);
        } else {
          // Decline impossible quote politely to free up slot
          next.quotes = next.quotes.filter((q) => q.id !== candidateQuote.id);
        }
      }
    }

    for (const r of activeReceptionists) {
      r.fatigue = Math.min(100, r.fatigue + dtHoursLocal * (SHIFT_INFO[r.shift].fatiguePerHour * 0.5));
    }
  }

  // 3. Auto-assign waiting cars if player enabled autoAssignBays (priority: GARANTIA > REBOQUE > FROTA > CLIENTE > STAND)
  if (next.autoAssignBays) {
    const priorityMap = { GARANTIA: 0, REBOQUE: 1, FROTA: 2, CLIENTE: 3, STAND_RESTAURO: 4 };
    const waitingOrders = next.orders
      .filter((o) => o.status === 'ESPERA')
      .sort((a, b) => priorityMap[a.source] - priorityMap[b.source]);

    for (const wo of waitingOrders) {
      const readiness = checkOrderReadiness(wo, next);
      if (readiness.canStart && readiness.compatibleFreeBay) {
        const res = startRepairOnBay(next, wo.id, readiness.compatibleFreeBay.id);
        if (res.started) {
          Object.assign(next, res.state);
        }
      }
    }
  }

  // 3b. Smart mechanic auto-reassignment across bays (covers off-shift gaps automatically)
  if (auto.autoAssignMechanics) {
    const activeBaysNeedingMech = next.bays.filter((b) => {
      if (!b.unlocked || !b.activeOrderId) return false;
      const assigned = next.employees.find((e) => e.id === b.assignedEmployeeId);
      return !assigned || !isEmployeeOnShift(assigned, next.day, next.minuteOfDay);
    });

    for (const bay of activeBaysNeedingMech) {
      const order = next.orders.find((o) => o.id === bay.activeOrderId);
      // Find any on-shift mechanic whose own bay is empty or unassigned
      const freeOnShift = next.employees.filter((e) => {
        if (!isMechanicRole(e.role) || !isEmployeeOnShift(e, next.day, next.minuteOfDay)) {
          return false;
        }
        if (!e.assignedBayId) return true;
        const theirBay = next.bays.find((b) => b.id === e.assignedBayId);
        return !theirBay || !theirBay.activeOrderId;
      });
      if (freeOnShift.length > 0) {
        const preferred =
          freeOnShift.find((m) =>
            order?.faultIds.some((fid) => FAULTS_CATALOG[fid]?.preferredRole === m.role)
          ) || freeOnShift[0];

        if (preferred.assignedBayId) {
          const prevBay = next.bays.find((b) => b.id === preferred.assignedBayId);
          if (prevBay) prevBay.assignedEmployeeId = null;
        }
        if (bay.assignedEmployeeId) {
          const oldEmp = next.employees.find((e) => e.id === bay.assignedEmployeeId);
          if (oldEmp) oldEmp.assignedBayId = null;
        }
        preferred.assignedBayId = bay.id;
        bay.assignedEmployeeId = preferred.id;
      }
    }
  }

  // 4. Progress active repairs on bays
  const hasProTools = next.equipment.includes('ferramentas_pro');
  const dtHours = deltaMinutes / 60;

  for (const bay of next.bays) {
    if (!bay.unlocked || !bay.activeOrderId) continue;
    const order = next.orders.find((o) => o.id === bay.activeOrderId);
    if (!order || order.status !== 'EM_REPARACAO') {
      bay.activeOrderId = null;
      continue;
    }

    let mech = next.employees.find((e) => e.id === bay.assignedEmployeeId);
    if (!mech || !isMechanicRole(mech.role) || !isEmployeeOnShift(mech, next.day, next.minuteOfDay)) {
      const backup = next.employees.find(
        (e) =>
          isMechanicRole(e.role) &&
          !e.assignedBayId &&
          isEmployeeOnShift(e, next.day, next.minuteOfDay)
      );
      if (backup) {
        mech = backup;
      } else {
        continue;
      }
    }

    const skillMult = 0.72 + mech.skill * 0.22;
    const liftMult = LIFT_CATALOG[bay.liftTier].speedBonus;
    const toolsMult = hasProTools ? 1.12 : 1.0;
    const roleMatch = order.faultIds.some((fid) => FAULTS_CATALOG[fid]?.preferredRole === mech!.role)
      ? 1.2
      : 1.0;
    const moraleMult = mech.morale >= 70 ? 1.08 : mech.morale <= 35 ? 0.72 : 1.0;
    const fatigueMult = mech.fatigue >= 80 ? 0.65 : mech.fatigue >= 55 ? 0.85 : 1.0;

    const effectiveHoursDone =
      dtHours * skillMult * liftMult * toolsMult * roleMatch * moraleMult * fatigueMult;
    const progressDelta = (effectiveHoursDone / Math.max(0.5, order.totalWorkHours)) * 100;

    order.progress = Math.min(100, order.progress + progressDelta);

    const tickQuality = Math.max(
      35,
      Math.min(
        100,
        48 + mech.quality * 10 + (roleMatch > 1 ? 6 : 0) + (mech.morale - 50) * 0.15 - mech.fatigue * 0.22
      )
    );
    order.qualityScore =
      order.qualityScore === 0
        ? tickQuality
        : order.qualityScore * 0.85 + tickQuality * 0.15;

    const shiftFatigueRate = SHIFT_INFO[mech.shift].fatiguePerHour;
    mech.fatigue = Math.min(100, mech.fatigue + dtHours * shiftFatigueRate);

    if (order.progress >= 100) {
      order.status = 'CONCLUIDO';
      order.bayId = null;
      bay.activeOrderId = null;
      mech.completedJobs += 1;
      events.completedRepair = true;
      next.todayStats.repairsCompleted += 1;
      next.totalRepairsCompleted += 1;

      if (order.source === 'CLIENTE' || order.source === 'REBOQUE') {
        recordFinance(
          next,
          'RECEITA',
          order.source === 'REBOQUE' ? 'Oficina (Reboque)' : 'Oficina',
          `Reparação ${order.car.brand} ${order.car.model} (${order.customerName})`,
          order.agreedPrice
        );
        const repGain = order.qualityScore >= 82 ? 2 : order.qualityScore >= 65 ? 1 : 0;
        next.reputation = Math.min(100, next.reputation + repGain);
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `Reparação concluída: ${order.car.brand} ${order.car.model} (+${formatEUR(order.agreedPrice)}).`
        );
      } else if (order.source === 'FROTA') {
        const fc = next.fleetContracts.find((c) => c.id === order.fleetContractId);
        if (fc) fc.completedVehicles += 1;
        recordFinance(
          next,
          'RECEITA',
          'Frota',
          `Bónus entrega frota ${order.car.brand} ${order.car.model}`,
          order.agreedPrice
        );
        next.reputation = Math.min(100, next.reputation + 1);
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `Viatura de Frota concluída: ${order.car.brand} ${order.car.model} (+${formatEUR(order.agreedPrice)} bónus).`
        );
      } else if (order.source === 'STAND_RESTAURO' && order.standCarId) {
        const sCar = next.showroomCars.find((sc) => sc.id === order.standCarId);
        if (sCar) {
          if (!Array.isArray(sCar.tuningUpgrades)) sCar.tuningUpgrades = [];
          sCar.fixedFaultIds = Array.from(new Set([...sCar.fixedFaultIds, ...order.faultIds]));
          sCar.pendingFaultIds = sCar.pendingFaultIds.filter((f) => !order.faultIds.includes(f));
          sCar.repairQuality = Math.round(
            sCar.repairQuality === 0
              ? order.qualityScore
              : (sCar.repairQuality + order.qualityScore) / 2
          );

          // Apply any Tuning Upgrades completed in this order
          for (const fid of order.faultIds) {
            const upgId = FAULTS_CATALOG[fid]?.tuningUpgradeId;
            if (upgId && !sCar.tuningUpgrades.includes(upgId)) {
              sCar.tuningUpgrades.push(upgId);
              if (upgId === 'STAGE1' || upgId === 'STAGE2') sCar.stage1Tuned = true;
              const bonusPct = TUNING_UPGRADES_CATALOG[upgId].valueBonusPct;
              sCar.marketValue = Math.round((sCar.marketValue * (1 + bonusPct)) / 100) * 100;
              sCar.askingPrice = Math.max(sCar.askingPrice, sCar.marketValue);
            }
          }

          if (sCar.pendingFaultIds.length === 0) {
            sCar.status = 'PRONTO_A_ANUNCIAR';
            sCar.askingPrice =
              Math.round(
                (sCar.marketValue * WARRANTY_PLANS[sCar.warrantyPlan].buyerPriceBonus) / 100
              ) * 100;
          }
          next.notifications = pushNotification(
            next.notifications,
            next.day,
            next.minuteOfDay,
            'success',
            `Stand pronto: ${sCar.car.brand} ${sCar.car.model} concluído na oficina!`
          );
        }
      } else if (order.source === 'GARANTIA' && order.warrantyId) {
        const w = next.warranties.find((wr) => wr.id === order.warrantyId);
        if (w) {
          w.status = 'ATIVA';
          w.repairQuality = Math.min(100, Math.round((w.repairQuality + order.qualityScore) / 2 + 10));
          w.unfixedFaultCount = 0;
        }
        next.reputation = Math.min(100, next.reputation + 2);
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `Garantia honrada com sucesso: ${order.car.brand} ${order.car.model} (+2 Reputação).`
        );
      }
    }
  }

  // 5. Passive fatigue recovery for off-shift employees
  for (const emp of next.employees) {
    if (!isEmployeeOnShift(emp, next.day, next.minuteOfDay)) {
      emp.fatigue = Math.max(0, emp.fatigue - dtHours * 5.5);
    }
  }

  // 5b. Automatic Parts Stock Purchasing by on-shift GESTOR_STOCK employees
  const restockCfg = next.autoRestock || DEFAULT_AUTO_RESTOCK;
  const activeStockManagers = next.employees.filter(
    (e) => e.role === 'GESTOR_STOCK' && isEmployeeOnShift(e, next.day, next.minuteOfDay)
  );
  if (restockCfg.enabled && activeStockManagers.length > 0) {
    const leadBuyer = activeStockManagers.reduce((best, curr) =>
      curr.skill > best.skill ? curr : best
    );
    const discountMult = Math.max(0.82, 1 - leadBuyer.skill * 0.03) * partEventMult;
    const expressMult = restockCfg.express ? 1.25 : 1.0;

    const inTransit = {} as Record<PartId, number>;
    for (const po of next.partOrders) {
      inTransit[po.partId] = (inTransit[po.partId] || 0) + po.quantity;
    }

    const purchaseQueue: { partId: PartId; qty: number; urgent: boolean }[] = [];
    const waitingDemand = {} as Record<PartId, number>;
    for (const order of next.orders) {
      if (order.status === 'ESPERA' && !order.partsReserved) {
        const req = getRequiredPartsForFaults(order.faultIds);
        for (const [pid, qty] of Object.entries(req) as [PartId, number][]) {
          waitingDemand[pid] = (waitingDemand[pid] || 0) + qty;
        }
      }
    }

    for (const [pid, needed] of Object.entries(waitingDemand) as [PartId, number][]) {
      const available = (next.partsStock[pid] || 0) + (inTransit[pid] || 0);
      if (available < needed) {
        purchaseQueue.push({ partId: pid, qty: needed - available, urgent: true });
      }
    }

    if (restockCfg.mode === 'STOCK_MINIMO' && next.minuteOfDay % 30 === 0) {
      const coreParts: PartId[] = [
        'oleo_filtros',
        'pastilhas_discos',
        'bateria_agm',
        'amortecedores',
        'kit_embraiagem',
        ...(next.equipment.includes('maquina_pneus') ? (['jogo_pneus'] as PartId[]) : []),
        ...(next.equipment.includes('diagnostico_obd')
          ? (['alternador', 'centralina_ecu', 'injetores_hp'] as PartId[])
          : []),
        ...(next.equipment.includes('grua_motor')
          ? (['correia_distribuicao', 'turbo_intercooler', 'kit_junta_cabeca'] as PartId[])
          : []),
        ...(next.equipment.includes('bancada_tuning')
          ? (['jantes_liga', 'kit_escape_sport', 'kit_aero_suspensao'] as PartId[])
          : []),
      ];

      for (const pid of coreParts) {
        if (purchaseQueue.some((q) => q.partId === pid)) continue;
        const available = (next.partsStock[pid] || 0) + (inTransit[pid] || 0);
        if (available < restockCfg.minStockTarget) {
          purchaseQueue.push({
            partId: pid,
            qty: restockCfg.minStockTarget - available,
            urgent: false,
          });
        }
      }
    }

    let ordersPlacedThisTick = 0;
    for (const item of purchaseQueue) {
      if (ordersPlacedThisTick >= 2) break;
      const def = PARTS_CATALOG[item.partId];
      const useExpress = restockCfg.express;
      const totalCost = Math.round(
        def.unitCost * item.qty * discountMult * (useExpress ? expressMult : 1.0)
      );
      if (next.cash - totalCost < restockCfg.minCashReserve) continue;

      recordFinance(
        next,
        'DESPESA',
        'Compra Auto',
        `${leadBuyer.name}: ${item.qty}x ${def.name} (${useExpress ? 'Express' : 'Normal'})`,
        totalCost
      );

      if (useExpress) {
        next.partsStock[item.partId] = (next.partsStock[item.partId] || 0) + item.qty;
        events.partsDelivered = true;
      } else {
        const deliveryMins = Math.round(def.deliveryHours * 60);
        let arrivalMinute = next.minuteOfDay + deliveryMins;
        let arrivalDay = next.day;
        if (arrivalMinute >= 1200) {
          arrivalDay += 1;
          arrivalMinute = 480 + (arrivalMinute - 1200);
        }
        next.partOrders.push({
          id: makeId('po'),
          partId: item.partId,
          quantity: item.qty,
          totalCost,
          arrivalDay,
          arrivalMinute,
        });
      }

      leadBuyer.completedJobs += 1;
      leadBuyer.fatigue = Math.min(100, leadBuyer.fatigue + 2.2);
      ordersPlacedThisTick += 1;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `Compra automática (${leadBuyer.name}): ${item.qty}x ${def.name} por ${formatEUR(totalCost)}.`
      );
    }

    for (const mgr of activeStockManagers) {
      mgr.fatigue = Math.min(100, mgr.fatigue + dtHours * (SHIFT_INFO[mgr.shift].fatiguePerHour * 0.55));
    }
  }

  // 6. Showroom buyer visits, offers & DIRETOR_STAND / VENDEDOR Full Stand Automation
  const activeSellers = next.employees.filter(
    (e) =>
      (e.role === 'VENDEDOR' || e.role === 'DIRETOR_STAND') &&
      isEmployeeOnShift(e, next.day, next.minuteOfDay)
  );
  const activeStandDirectors = next.employees.filter(
    (e) => e.role === 'DIRETOR_STAND' && isEmployeeOnShift(e, next.day, next.minuteOfDay)
  );

  const sellerSpeedBonus = activeSellers.reduce((acc, s) => acc + 0.35 + s.skill * 0.12, 1.0);
  const sellerPriceBonus = activeSellers.reduce((acc, s) => acc + 0.02 + s.quality * 0.01, 1.0);
  const eventStandDemand = next.worldEvent?.id === 'feira_stand' ? 1.65 : 1.0;
  const eventStandPrice = next.worldEvent?.id === 'feira_stand' ? 1.07 : 1.0;
  const campStandDemand = campaignDef ? campaignDef.standDemandBoost : 1.0;
  const campStandPrice = campaignDef ? campaignDef.standPriceBoost : 1.0;

  for (const sCar of next.showroomCars) {
    if (sCar.status !== 'NO_STAND') continue;
    if (sCar.activeOffer) {
      if (sCar.activeOffer.expiresMinute <= next.minuteOfDay) {
        sCar.activeOffer = null;
      }
      continue;
    }

    const plan = WARRANTY_PLANS[sCar.warrantyPlan];
    const tuningDemandBoost = 1 + (sCar.tuningUpgrades?.length || 0) * 0.09;
    const classicBoost = sCar.isClassicSpecial ? 1.15 : 1.0;
    const effectiveValue =
      sCar.marketValue *
      plan.buyerPriceBonus *
      sellerPriceBonus *
      eventStandPrice *
      campStandPrice;
    const priceRatio = sCar.askingPrice / Math.max(1000, effectiveValue);

    if (priceRatio > 1.38) continue;

    const attractiveness = Math.max(0.05, 1.45 - priceRatio);
    const repFactor = 0.7 + (next.reputation / 100) * 0.65;
    const offerProb =
      0.026 *
      attractiveness *
      plan.demandMultiplier *
      sellerSpeedBonus *
      repFactor *
      eventStandDemand *
      campStandDemand *
      tuningDemandBoost *
      classicBoost *
      (deltaMinutes / 10);

    if (Math.random() < offerProb) {
      const discount =
        priceRatio <= 1.02
          ? 0.96 + Math.random() * 0.05
          : Math.max(0.82, 1.04 - (priceRatio - 1.0) * 0.55);
      const offeredPrice = Math.round((sCar.askingPrice * discount) / 50) * 50;
      const buyerName = rand(CUSTOMER_NAMES);
      const msg =
        offeredPrice >= sCar.askingPrice
          ? 'Aceito o valor pedido! Fechamos negócio hoje?'
          : `Gosto muito do carro e da garantia. Consegue fazer por ${formatEUR(offeredPrice)}?`;

      sCar.activeOffer = {
        id: makeId('offer'),
        buyerName,
        offeredPrice,
        expiresMinute: Math.min(1200, next.minuteOfDay + 180),
        message: msg,
      };
      events.newBuyerOffer = true;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Proposta no Stand: ${buyerName} oferece ${formatEUR(offeredPrice)} pelo ${sCar.car.brand} ${sCar.car.model}.`
      );
    }
  }

  // 6b. VENDEDOR / DIRETOR_STAND Auto-Sell accepted offers
  if (auto.autoStandSell && activeSellers.length > 0) {
    const closer = activeSellers.reduce((b, c) => (c.quality > b.quality ? c : b));
    const readyToSell = next.showroomCars.filter(
      (c) =>
        c.status === 'NO_STAND' &&
        c.activeOffer &&
        c.activeOffer.offeredPrice >= c.askingPrice * (auto.minOfferPercent / 100)
    );
    for (const sc of readyToSell) {
      if (acceptStandOfferInPlace(next, sc.id, closer.name)) {
        closer.completedJobs += 1;
        closer.fatigue = Math.min(100, closer.fatigue + 2);
      }
    }
  }

  // 6c. DIRETOR_STAND full Stand pipeline automation (Restore -> Optional Tuning -> List -> Auto-Buy Auction)
  if (activeStandDirectors.length > 0) {
    const director = activeStandDirectors.reduce((b, c) => (c.skill > b.skill ? c : b));

    // Auto-send damaged Stand cars to repair
    if (auto.autoStandRestore) {
      for (const sc of next.showroomCars) {
        if (sc.pendingFaultIds.length === 0) continue;
        const alreadyQueued = next.orders.some(
          (o) =>
            o.standCarId === sc.id &&
            (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
        );
        if (!alreadyQueued) {
          const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice(
            sc.pendingFaultIds,
            sc.car.tier
          );
          sc.repairSpend += partsCost;
          next.orders = [
            {
              id: makeId('ord'),
              source: 'STAND_RESTAURO',
              status: 'ESPERA',
              car: sc.car,
              customerName: `Restauro Stand (${director.name})`,
              faultIds: [...sc.pendingFaultIds],
              agreedPrice: 0,
              partsCostAtQuote: partsCost,
              partsReserved: false,
              progress: 0,
              totalWorkHours,
              qualityScore: 0,
              bayId: null,
              createdDay: next.day,
              standCarId: sc.id,
            },
            ...next.orders,
          ];
          director.completedJobs += 1;
        }
      }
    }

    // Auto-apply 1 Tuning upgrade before listing if enabled
    if (auto.autoStandTuning) {
      const candidateForTuning = next.showroomCars.find((sc) => {
        if (sc.status !== 'PRONTO_A_ANUNCIAR' || sc.pendingFaultIds.length > 0) return false;
        if ((sc.tuningUpgrades?.length || 0) >= 1) return false;
        const alreadyQueued = next.orders.some(
          (o) =>
            o.standCarId === sc.id &&
            (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
        );
        return !alreadyQueued;
      });
      if (candidateForTuning) {
        const orderPref: TuningUpgradeId[] = ['STAGE1', 'JANTES', 'ESCAPE'];
        const chosen = orderPref.find((uid) => {
          const def = TUNING_UPGRADES_CATALOG[uid];
          return (
            !candidateForTuning.tuningUpgrades.includes(uid) &&
            def.requiredEquipment.every((eq) => next.equipment.includes(eq))
          );
        });
        if (chosen) {
          queueStandTuningInPlace(next, candidateForTuning.id, chosen);
        }
      }
    }

    // Auto-list restored cars onto Stand
    if (auto.autoStandList) {
      let listedCount = next.showroomCars.filter((c) => c.status === 'NO_STAND').length;
      for (const sc of next.showroomCars) {
        if (listedCount >= next.maxShowroomSlots) break;
        if (sc.status !== 'PRONTO_A_ANUNCIAR' || sc.pendingFaultIds.length > 0) continue;
        const alreadyQueued = next.orders.some(
          (o) =>
            o.standCarId === sc.id &&
            (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
        );
        if (alreadyQueued) continue;

        sc.warrantyPlan = auto.defaultWarrantyPlan;
        const plan = WARRANTY_PLANS[sc.warrantyPlan];
        sc.askingPrice = Math.round((sc.marketValue * plan.buyerPriceBonus) / 100) * 100;
        sc.status = 'NO_STAND';
        listedCount += 1;
        director.completedJobs += 1;
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'info',
          `[Auto ${director.name}] ${sc.car.brand} ${sc.car.model} colocado à venda no Stand por ${formatEUR(sc.askingPrice)}.`
        );
      }
    }

    // Auto-buy profitable opportunities in Auction (every 60 sim mins)
    if (
      auto.autoAuctionBuy &&
      next.minuteOfDay % 60 === 0 &&
      next.showroomCars.length < next.maxShowroomSlots + 2 &&
      next.auctionCars.length > 0
    ) {
      const hasObd = next.equipment.includes('diagnostico_obd');
      const unlockedMaxLift = next.bays
        .filter((b) => b.unlocked)
        .reduce<LiftTier>(
          (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
          'BASICO'
        );

      const bestPick = next.auctionCars.find((ac) => {
        if (next.cash - ac.purchasePrice < auto.auctionMinCashReserve) return false;
        const faultsToCheck = hasObd
          ? [...ac.visibleFaultIds, ...ac.hiddenFaultIds]
          : ac.visibleFaultIds;
        const reqEq = getRequiredEquipmentForFaults(faultsToCheck);
        const reqLift = getRequiredLiftForFaults(faultsToCheck);
        if (!reqEq.every((eq) => next.equipment.includes(eq))) return false;
        if (liftRank(reqLift) > liftRank(unlockedMaxLift)) return false;
        const { partsCost } = calculateFaultsCostAndFairPrice(faultsToCheck, ac.car.tier);
        return ac.estimatedRestoredValue - ac.purchasePrice - partsCost >= 2200;
      });

      if (bestPick) {
        recordFinance(
          next,
          'DESPESA',
          'Compra Stand Auto',
          `${director.name} (Leilão): ${bestPick.car.brand} ${bestPick.car.model}`,
          bestPick.purchasePrice
        );
        const allFaults = [...bestPick.visibleFaultIds, ...bestPick.hiddenFaultIds];
        const newCar: ShowroomCar = {
          id: makeId('stand'),
          car: bestPick.car,
          purchaseCost: bestPick.purchasePrice,
          repairSpend: 0,
          pendingFaultIds: allFaults,
          fixedFaultIds: [],
          repairQuality: 0,
          stage1Tuned: false,
          tuningUpgrades: [],
          isClassicSpecial: bestPick.isClassicSpecial,
          status: 'NA_OFICINA',
          askingPrice: bestPick.estimatedRestoredValue,
          marketValue: bestPick.estimatedRestoredValue,
          warrantyPlan: auto.defaultWarrantyPlan,
          daysOnStand: 0,
          activeOffer: null,
        };
        next.showroomCars = [newCar, ...next.showroomCars];
        next.auctionCars = next.auctionCars.filter((a) => a.id !== bestPick.id);
        director.completedJobs += 1;
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `[Auto ${director.name}] Comprou ${bestPick.car.brand} ${bestPick.car.model} no Leilão por ${formatEUR(bestPick.purchasePrice)}.`
        );
      }
    }

    for (const dir of activeStandDirectors) {
      dir.fatigue = Math.min(100, dir.fatigue + dtHours * (SHIFT_INFO[dir.shift].fatiguePerHour * 0.5));
    }
  }

  // 7. Warranty Claim check (once every ~3 simulated hours)
  if (next.minuteOfDay % 180 === 0 && next.warranties.length > 0) {
    for (const w of next.warranties) {
      if (w.status !== 'ATIVA' || w.durationDays <= 0) continue;
      const qualityRisk = Math.max(0.008, (95 - w.repairQuality) * 0.0022);
      const unfixedRisk = w.unfixedFaultCount * 0.085;
      const claimProb = Math.min(0.32, qualityRisk + unfixedRisk);

      if (Math.random() < claimProb) {
        const possibleFaults: FaultId[] = [
          'alternador_avariado',
          'bateria_morta',
          'travoes_desgastados',
          'falha_ecu',
          'injetores_entupidos',
          'turbo_partido',
          'embraiagem_patinar',
        ];
        const faultId = rand(possibleFaults);
        const { fairPrice } = calculateFaultsCostAndFairPrice([faultId], w.car.tier);
        const externalRepairCost = Math.round((fairPrice * 0.9) / 10) * 10;

        w.status = 'RECLAMACAO_PENDENTE';
        w.claimsCount += 1;
        next.todayStats.warrantyClaims += 1;

        const claim: WarrantyClaim = {
          id: makeId('claim'),
          warrantyId: w.id,
          car: w.car,
          buyerName: w.buyerName,
          faultId,
          externalRepairCost,
          createdDay: next.day,
          reason:
            w.unfixedFaultCount > 0
              ? 'O cliente detetou uma avaria que não tinha sido corrigida antes da venda.'
              : w.repairQuality < 70
                ? 'Falha prematura associada à qualidade da reparação anterior.'
                : 'Avaria coberta dentro do prazo de garantia do Stand.',
        };
        next.warrantyClaims = [claim, ...next.warrantyClaims];
        events.warrantyClaim = true;
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'danger',
          `Reclamação de Garantia! ${w.buyerName} reportou ${FAULTS_CATALOG[faultId].name} no ${w.car.brand} ${w.car.model}.`
        );
        break;
      }
    }
  }

  // 8. End of workday at 20:00 (minute 1200)
  if (next.minuteOfDay >= 1200) {
    events.dayEnded = true;
    const finalized = finalizeWorkday(next);
    return { state: finalized, events };
  }

  return { state: next, events };
}

export function finalizeWorkday(state: GameState): GameState {
  const next: GameState = structuredClone(state);
  const upkeep = calculateDailyUpkeep(next);

  // Credit active Fleet Contract retainers
  let fleetIncomeReceived = 0;
  for (const fc of next.fleetContracts || []) {
    const def = FLEET_CONTRACTS_CATALOG[fc.id];
    if (def) {
      fleetIncomeReceived += def.dailyRetainer;
      recordFinance(
        next,
        'RECEITA',
        'Frota',
        `Avença diária · ${def.companyName}`,
        def.dailyRetainer
      );
    }
  }

  recordFinance(
    next,
    'DESPESA',
    'Salários',
    `Salários diários da equipa (${next.employees.length} func.)`,
    upkeep.dailyWages
  );
  recordFinance(
    next,
    'DESPESA',
    'Instalações',
    'Renda, eletricidade e manutenção de maquinaria',
    upkeep.rent + upkeep.baysUpkeep + upkeep.equipmentUpkeep
  );

  // Deduct active Bank Loan daily installments
  let loanPaymentsPaid = 0;
  const remainingLoans = [];
  for (const loan of next.activeLoans || []) {
    const payment = Math.min(loan.dailyPayment, loan.remainingBalance);
    loanPaymentsPaid += payment;
    loan.remainingBalance = Math.max(0, loan.remainingBalance - payment);
    loan.daysRemaining = Math.max(0, loan.daysRemaining - 1);
    recordFinance(next, 'DESPESA', 'Empréstimo', `Prestação · ${loan.name}`, payment);
    if (loan.remainingBalance > 0) {
      remainingLoans.push(loan);
    } else {
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        1200,
        'success',
        `Empréstimo liquidado na totalidade: ${loan.name}!`
      );
    }
  }
  next.activeLoans = remainingLoans;

  // Employee overnight recovery, morale adjustment & resignation check
  const keptEmployees: Employee[] = [];
  for (const emp of next.employees) {
    const expected = getEffectiveExpectedSalary(emp);
    const salaryRatio = emp.monthlySalary / Math.max(1, expected);

    let moraleDelta = REST_PATTERN_INFO[emp.restPattern].moraleDelta;
    if (salaryRatio >= 1.12) moraleDelta += 6;
    else if (salaryRatio >= 1.0) moraleDelta += 2;
    else if (salaryRatio < 0.85) moraleDelta -= 11;
    else if (salaryRatio < 0.96) moraleDelta -= 5;

    if (emp.fatigue > 78) moraleDelta -= 6;
    if (emp.shift === 'ALARGADO') moraleDelta -= 3;

    emp.morale = Math.max(0, Math.min(100, Math.round(emp.morale + moraleDelta)));

    const recovery =
      emp.shift === 'ALARGADO' ? 32 : emp.shift === 'INTEIRO' ? 48 : 65;
    emp.fatigue = Math.max(0, Math.round(emp.fatigue - recovery));

    if (emp.morale <= 12 && next.employees.length > 1) {
      if (emp.assignedBayId) {
        const bay = next.bays.find((b) => b.id === emp.assignedBayId);
        if (bay) bay.assignedEmployeeId = null;
      }
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        1200,
        'danger',
        `${emp.name} demitiu-se devido a baixa moral/salário!`
      );
    } else {
      keptEmployees.push(emp);
    }
  }
  next.employees = keptEmployees;

  // Age showroom cars & expire old offers
  for (const sCar of next.showroomCars) {
    if (sCar.status === 'NO_STAND') {
      sCar.daysOnStand += 1;
      sCar.activeOffer = null;
    }
  }

  // Expire active warranties
  for (const w of next.warranties) {
    if (w.status === 'ATIVA' && next.day - w.soldDay >= w.durationDays) {
      w.status = 'EXPIRADA';
    }
  }

  const net = next.todayStats.revenue - next.todayStats.expenses;
  next.dailyHistory = [
    ...(next.dailyHistory || []),
    {
      day: next.day,
      revenue: next.todayStats.revenue,
      expenses: next.todayStats.expenses,
      net,
      endingCash: next.cash,
      repairs: next.todayStats.repairsCompleted,
      carsSold: next.todayStats.carsSold,
    },
  ].slice(-20);

  next.lastDaySummary = {
    day: next.day,
    revenue: next.todayStats.revenue,
    expenses: next.todayStats.expenses,
    wagesPaid: upkeep.dailyWages,
    upkeepPaid: upkeep.rent + upkeep.baysUpkeep + upkeep.equipmentUpkeep,
    loanPaymentsPaid,
    fleetIncomeReceived,
    repairsCompleted: next.todayStats.repairsCompleted,
    carsSold: next.todayStats.carsSold,
    quotesAccepted: next.todayStats.quotesAccepted,
    quotesRejected: next.todayStats.quotesRejected,
    warrantyClaims: next.todayStats.warrantyClaims,
    endingCash: next.cash,
  };

  if (next.cash < -5500) {
    next.phase = 'GAME_OVER';
    return next;
  }

  if (next.autoAdvanceDays) {
    return startNextDay(next);
  }

  next.phase = 'DAY_SUMMARY';
  return next;
}

export function startNextDay(state: GameState): GameState {
  const next: GameState = structuredClone(state);
  next.day += 1;
  next.minuteOfDay = 480;
  next.phase = 'PLAYING';
  next.quotes = [];
  next.roadsideCalls = [];
  next.todayStats = {
    revenue: 0,
    expenses: 0,
    repairsCompleted: 0,
    carsSold: 0,
    quotesAccepted: 0,
    quotesRejected: 0,
    warrantyClaims: 0,
  };

  // Expire finished marketing campaign
  if (next.marketingCampaign && next.day > next.marketingCampaign.endsDay) {
    next.notifications = pushNotification(
      next.notifications,
      next.day,
      480,
      'info',
      `Campanha de marketing terminou: ${next.marketingCampaign.name}.`
    );
    next.marketingCampaign = null;
  }

  // Expire finished world event & possibly trigger a new dynamic event
  if (next.worldEvent && next.day > next.worldEvent.endsDay) {
    next.worldEvent = null;
  }
  if (!next.worldEvent && next.day >= 2 && Math.random() < 0.45) {
    const ids: WorldEventId[] = [
      'tempestade',
      'promo_pecas',
      'feira_stand',
      'onda_calor',
      'revista_tuning',
    ];
    const picked = WORLD_EVENTS_CATALOG[rand(ids)];
    const evt: WorldEvent = {
      id: picked.id,
      title: picked.title,
      description: picked.description,
      effectSummary: picked.effectSummary,
      startedDay: next.day,
      endsDay: next.day + picked.durationDays - 1,
    };
    next.worldEvent = evt;
    if (evt.id === 'revista_tuning') {
      next.reputation = Math.min(100, next.reputation + 2);
    }
    next.notifications = pushNotification(
      next.notifications,
      next.day,
      480,
      'warning',
      `Evento Ativo: ${evt.title} — ${evt.effectSummary}`
    );
  }

  // Dispatch scheduled Fleet Contract vehicles
  for (const fc of next.fleetContracts || []) {
    const def = FLEET_CONTRACTS_CATALOG[fc.id];
    if (!def) continue;
    if (next.day - fc.lastDispatchedDay >= def.dispatchIntervalDays) {
      fc.lastDispatchedDay = next.day;
      const car = generateCarSpec(def.carMaxTier, false, true);
      const fleetFaults: FaultId[] = [
        'revisao_completa',
        'travoes_desgastados',
        'bateria_morta',
        ...(next.equipment.includes('maquina_pneus') ? (['pneus_carecas'] as FaultId[]) : []),
        ...(next.equipment.includes('diagnostico_obd') ? (['alternador_avariado'] as FaultId[]) : []),
      ];
      const faultId = rand(fleetFaults);
      const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice([faultId], car.tier);
      next.orders = [
        {
          id: makeId('ord'),
          source: 'FROTA',
          status: 'ESPERA',
          car,
          customerName: `Frota · ${def.companyName}`,
          faultIds: [faultId],
          agreedPrice: def.completionBonus,
          partsCostAtQuote: partsCost,
          partsReserved: false,
          progress: 0,
          totalWorkHours,
          qualityScore: 0,
          bayId: null,
          createdDay: next.day,
          fleetContractId: fc.id,
        },
        ...next.orders,
      ];
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        480,
        'info',
        `Frota ${def.companyName}: ${car.brand} ${car.model} entrou para manutenção contratada.`
      );
    }
  }

  // Refresh auction lot (6 cars, including 1 Classic) & candidates
  next.auctionCars = generateAuctionBatch(next.day);
  if (next.candidates.length < 5 || next.day % 2 === 0) {
    next.candidates = generateCandidatePool(next.day, next.employees);
  }

  const morningQuote = generateQuoteRequest(next);
  next.quotes = [morningQuote];

  next.notifications = pushNotification(
    next.notifications,
    next.day,
    480,
    'info',
    `Dia ${next.day} (${getWeekdayName(next.day)}) iniciado! Novo lote de 6 carros no leilão.`
  );

  return next;
}

export function saveGameToStorage(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameFromStorage(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.cash !== 'number' || !Array.isArray(parsed.bays)) {
      return null;
    }
    // Migrate older saves seamlessly
    if (!parsed.autoRestock) parsed.autoRestock = { ...DEFAULT_AUTO_RESTOCK };
    if (!parsed.automation) parsed.automation = { ...DEFAULT_AUTOMATION };
    if (!Array.isArray(parsed.roadsideCalls)) parsed.roadsideCalls = [];
    if (!Array.isArray(parsed.fleetContracts)) parsed.fleetContracts = [];
    if (!Array.isArray(parsed.activeLoans)) parsed.activeLoans = [];
    if (!Array.isArray(parsed.dailyHistory)) parsed.dailyHistory = [];
    if (parsed.marketingCampaign === undefined) parsed.marketingCampaign = null;
    if (parsed.worldEvent === undefined) parsed.worldEvent = null;
    if (typeof parsed.totalTowsCompleted !== 'number') parsed.totalTowsCompleted = 0;

    // Ensure new tuning parts exist in stock dictionary
    for (const part of PART_LIST) {
      if (typeof parsed.partsStock[part.id] !== 'number') {
        parsed.partsStock[part.id] = 0;
      }
    }

    // Ensure ShowroomCar has tuningUpgrades array
    if (Array.isArray(parsed.showroomCars)) {
      for (const sc of parsed.showroomCars) {
        if (!Array.isArray(sc.tuningUpgrades)) {
          sc.tuningUpgrades = sc.stage1Tuned ? ['STAGE1'] : [];
        }
      }
    }

    // Ensure new automation candidates are present in older saves
    const hasRecepOrCand =
      parsed.employees.some((e) => e.role === 'RECECIONISTA') ||
      parsed.candidates.some((c) => c.role === 'RECECIONISTA');
    const hasDirOrCand =
      parsed.employees.some((e) => e.role === 'DIRETOR_STAND') ||
      parsed.candidates.some((c) => c.role === 'DIRETOR_STAND');
    if ((!hasRecepOrCand || !hasDirOrCand) && Array.isArray(parsed.candidates)) {
      parsed.candidates = generateCandidatePool(parsed.day || 1, parsed.employees);
    }

    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
