import {
  CAR_MODELS,
  CUSTOMER_NAMES,
  EQUIPMENT_CATALOG,
  FACILITY_UPGRADES,
  FAULTS_CATALOG,
  LIFT_CATALOG,
  PART_LIST,
  PARTS_CATALOG,
  REST_PATTERN_INFO,
  SHIFT_INFO,
  STAFF_FIRST_NAMES,
  STAFF_LAST_NAMES,
  WARRANTY_PLANS,
  WEEKDAYS_PT,
  isMechanicRole,
  liftRank,
} from '../data/catalog';
import {
  ActiveWarranty,
  AuctionCar,
  AutoRestockSettings,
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
  RestDayPattern,
  ShiftType,
  ShowroomCar,
  WarrantyClaim,
  WarrantyPlanId,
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

export function generatePlate(year: number): string {
  const letters = 'ABCDEFGHJLMPQRSTUVXZ';
  const rLet = () => letters[Math.floor(Math.random() * letters.length)];
  const rNum = () => String(randInt(10, 99));
  if (year >= 2020) {
    return `${rLet()}${rLet()}-${rNum()}-${rLet()}${rLet()}`;
  }
  return `${rNum()}-${rLet()}${rLet()}-${rNum()}`;
}

export function generateCarSpec(maxTier: 1 | 2 | 3 = 3): CarSpec {
  const eligible = CAR_MODELS.filter((m) => m.tier <= maxTier);
  const model = rand(eligible);
  const year = randInt(model.yearRange[0], model.yearRange[1]);
  const age = Math.max(1, 2026 - year);
  const km = Math.round((age * randInt(11000, 24000)) / 500) * 500;
  const color = rand(model.colors);
  const depreciation = Math.max(0.55, 1 - age * 0.05 - (km / 240000) * 0.22);
  const baseMarketValue = Math.round((model.baseValue * depreciation) / 100) * 100;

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
  const tierMult = carTier === 3 ? 1.22 : carTier === 2 ? 1.08 : 1.0;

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
    // Deterministic rotating rest day based on employee id hash
    let hash = 0;
    for (let i = 0; i < emp.id.length; i++) hash = (hash * 31 + emp.id.charCodeAt(i)) % 7;
    return wd === hash;
  }
  return false; // SEM_FOLGA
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
  const repBonus = (reputation - 50) * 0.004; // +/- 20% at extremes
  // At ratio 1.0 (fair price), base chance ~78%
  let chance = 0.78 + repBonus - (ratio - 1.0) * 1.65 * quote.priceSensitivity;
  if (ratio <= 0.85) chance += 0.14;
  return Math.max(0.05, Math.min(0.98, chance));
}

export function calculateDailyUpkeep(state: GameState): {
  rent: number;
  baysUpkeep: number;
  equipmentUpkeep: number;
  dailyWages: number;
  total: number;
} {
  const unlockedBaysCount = state.bays.filter((b) => b.unlocked).length;
  const rent = FACILITY_UPGRADES.baseRentDaily + (state.maxShowroomSlots - 2) * 35;
  const baysUpkeep = unlockedBaysCount * FACILITY_UPGRADES.bayDailyUpkeep;
  const equipmentUpkeep = state.equipment.reduce(
    (sum, eqId) => sum + (EQUIPMENT_CATALOG[eqId]?.dailyUpkeep || 0),
    0
  );
  // 22 working days per month equivalent for daily wage deduction
  const dailyWages = Math.round(
    state.employees.reduce((sum, emp) => sum + emp.monthlySalary / 22, 0)
  );
  return {
    rent,
    baysUpkeep,
    equipmentUpkeep,
    dailyWages,
    total: rent + baysUpkeep + equipmentUpkeep + dailyWages,
  };
}

export function generateQuoteRequest(state: GameState): QuoteRequest {
  const maxTier: 1 | 2 | 3 = state.reputation >= 65 ? 3 : state.reputation >= 45 ? 2 : 1;
  const car = generateCarSpec(maxTier);

  const allFaults = Object.values(FAULTS_CATALOG);
  const unlockedMaxLift = state.bays
    .filter((b) => b.unlocked)
    .reduce<LiftTier>(
      (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
      'BASICO'
    );

  // 75% chance to pick faults the player's equipment/lift can do (or basic ones), 25% aspirational jobs to motivate upgrades
  const achievableFaults = allFaults.filter(
    (f) =>
      liftRank(f.requiredLift) <= liftRank(unlockedMaxLift) &&
      f.requiredEquipment.every((eq) => state.equipment.includes(eq))
  );

  const pool =
    Math.random() < 0.78 && achievableFaults.length > 0 ? achievableFaults : allFaults;

  const primaryFault = rand(pool);
  const faultIds: FaultId[] = [primaryFault.id];

  // 28% chance of a second complementary fault
  if (Math.random() < 0.28 && pool.length > 1) {
    const secondary = rand(pool.filter((f) => f.id !== primaryFault.id));
    if (secondary) faultIds.push(secondary.id);
  }

  const { partsCost, fairPrice } = calculateFaultsCostAndFairPrice(faultIds, car.tier);
  const priceSensitivity = Number((0.78 + Math.random() * 0.48).toFixed(2));

  return {
    id: makeId('quote'),
    customerName: rand(CUSTOMER_NAMES),
    car,
    faultIds,
    partsCost,
    fairPrice,
    quotedPrice: fairPrice,
    priceSensitivity,
    arrivedDay: state.day,
    arrivedMinute: state.minuteOfDay,
    expiresAtMinute: Math.min(1200, state.minuteOfDay + randInt(160, 260)),
  };
}

export const DEFAULT_AUTO_RESTOCK: AutoRestockSettings = {
  enabled: true,
  mode: 'STOCK_MINIMO',
  express: false,
  minStockTarget: 2,
  minCashReserve: 1500,
};

export function generateCandidate(day: number, forcedRole?: EmployeeRole): Candidate {
  const roles: EmployeeRole[] = [
    'MECANICO',
    'MECANICO',
    'ELETROMECANICO',
    'ESPECIALISTA_MOTOR',
    'TECNICO_ECU',
    'VENDEDOR',
    'GESTOR_STOCK',
  ];
  const role = forcedRole || rand(roles);
  const skill = randInt(1, Math.min(5, 2 + Math.floor(day / 4) + randInt(0, 2)));
  const quality = randInt(1, Math.min(5, 2 + Math.floor(day / 4) + randInt(0, 2)));
  const roleBase =
    role === 'TECNICO_ECU'
      ? 1450
      : role === 'ESPECIALISTA_MOTOR'
        ? 1350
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
      'Experiência sólida em revisões rápidas, travões e suspensões.',
      'Metódico e fiável em reparações diárias de oficina.',
      'Formação técnica em mecânica automóvel e alinhamentos.',
    ],
    ELETROMECANICO: [
      'Domina diagnóstico elétrico, alternadores e sistemas Start-Stop.',
      'Certificado em climatização automóvel e redes CAN.',
    ],
    ESPECIALISTA_MOTOR: [
      'Antigo chefe de oficina especialista em turbos e embraiagens.',
      'Meticuloso em retificações de cabeça e distribuição.',
    ],
    TECNICO_ECU: [
      'Especialista em reprogramação Stage 1 e calibração em dinamómetro.',
      'Perito em eletrónica avançada e resolução de falhas intermitentes.',
    ],
    VENDEDOR: [
      'Boa carteira de clientes e forte capacidade de fecho no stand.',
      'Especializado em venda de seminovos com garantia alargada.',
    ],
    GESTOR_STOCK: [
      'Encomenda automaticamente peças em falta e negocia descontos com fornecedores.',
      'Especialista em logística automóvel, controlo de inventário e reposição de stock.',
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

export function generateAuctionCar(day: number): AuctionCar {
  const maxTier: 1 | 2 | 3 = day >= 5 ? 3 : day >= 2 ? 2 : 1;
  const car = generateCarSpec(maxTier);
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
  ];

  const f1 = rand(basicAndMid);
  const pool2 = car.tier >= 2 ? [...basicAndMid, ...advanced] : basicAndMid;
  const f2 = rand(pool2.filter((f) => f !== f1));
  const visibleFaultIds: FaultId[] = Math.random() < 0.55 ? [f1, f2] : [f1];

  // Hidden fault (45% chance)
  const hiddenFaultIds: FaultId[] = [];
  if (Math.random() < 0.45) {
    const hPool = [...basicAndMid, ...advanced].filter((f) => !visibleFaultIds.includes(f));
    hiddenFaultIds.push(rand(hPool));
  }

  const allFaults = [...visibleFaultIds, ...hiddenFaultIds];
  const { fairPrice } = calculateFaultsCostAndFairPrice(allFaults, car.tier);

  // Damaged car sells well below restored market value so flipping is genuinely profitable
  const discountFactor = 0.54 + Math.random() * 0.14;
  const rawPrice = car.baseMarketValue * discountFactor - fairPrice * 0.55;
  const purchasePrice = Math.max(1600, Math.round(rawPrice / 100) * 100);

  return {
    id: makeId('auc'),
    car,
    visibleFaultIds,
    hiddenFaultIds,
    inspectedWithObd: false,
    purchasePrice,
    estimatedRestoredValue: car.baseMarketValue,
  };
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
    minuteOfDay: 480, // 08:00
    speed: 1,
    soundEnabled: true,
    autoAssignBays: false,
    autoAdvanceDays: false,
    autoRestock: { ...DEFAULT_AUTO_RESTOCK },

    bays,
    maxShowroomSlots: 2,
    equipment: difficulty === 'APRENDIZ' ? ['ferramentas_pro'] : [],
    partsStock: stock,
    partOrders: [],

    quotes: [],
    orders: [],
    employees: [starterEmp],
    candidates: [
      generateCandidate(1, 'GESTOR_STOCK'),
      generateCandidate(1, 'MECANICO'),
      generateCandidate(1),
      generateCandidate(1),
    ],

    auctionCars: [
      generateAuctionCar(1),
      generateAuctionCar(1),
      generateAuctionCar(1),
      generateAuctionCar(1),
    ],
    showroomCars: [],
    warranties: [],
    warrantyClaims: [],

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
        text: 'Bem-vindo à AutoMestre! Tens 2 clientes na Receção à espera de orçamento.',
      },
    ],
    totalRepairsCompleted: 0,
    totalCarsSold: 0,
    totalProfit: 0,
  };

  // Seed 2 starter quotes (one basic that is immediately doable, one intermediate/stock test)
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
  return next.slice(0, 18);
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
  ].slice(0, 80);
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

  // Reserve parts from stock if not yet reserved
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

  // Auto-assign an unassigned mechanic if this bay has none
  if (!targetBay.assignedEmployeeId) {
    const freeMech = next.employees.find(
      (e) => isMechanicRole(e.role) && !e.assignedBayId
    );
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

export interface TickEvents {
  completedRepair: boolean;
  newQuote: boolean;
  newBuyerOffer: boolean;
  warrantyClaim: boolean;
  partsDelivered: boolean;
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
    dayEnded: false,
  };

  if (prevState.phase !== 'PLAYING') {
    return { state: prevState, events };
  }

  const next: GameState = structuredClone(prevState);
  next.minuteOfDay += deltaMinutes;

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
  // Clear already-responded feedback quotes after a bit? Handled in UI or keep max 5 active
  const activePendingQuotes = next.quotes.filter((q) => !q.feedback);
  const quoteChance =
    (0.055 + (next.reputation / 100) * 0.055 + next.bays.filter((b) => b.unlocked).length * 0.012) *
    (deltaMinutes / 10);

  if (
    next.minuteOfDay < 1140 &&
    activePendingQuotes.length < 5 &&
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
      `Novo pedido de orçamento: ${q.customerName} (${q.car.brand} ${q.car.model}).`
    );
  }

  // 3. Auto-assign waiting cars if player enabled autoAssignBays
  if (next.autoAssignBays) {
    const waitingOrders = next.orders.filter((o) => o.status === 'ESPERA');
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

    // Find active mechanic assigned to this bay, or fallback to any idle on-shift mechanic
    let mech = next.employees.find((e) => e.id === bay.assignedEmployeeId);
    if (!mech || !isMechanicRole(mech.role) || !isEmployeeOnShift(mech, next.day, next.minuteOfDay)) {
      // Check if an unassigned mechanic is currently on shift to help out
      const backup = next.employees.find(
        (e) =>
          isMechanicRole(e.role) &&
          !e.assignedBayId &&
          isEmployeeOnShift(e, next.day, next.minuteOfDay)
      );
      if (backup) {
        mech = backup;
      } else {
        continue; // Bay pauses while mechanic is off-shift!
      }
    }

    // Compute repair speed multiplier
    const skillMult = 0.72 + mech.skill * 0.22; // 0.94 to 1.82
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

    // Quality score weighted by mechanic quality, morale, fatigue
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

    // Mechanic accumulates fatigue while working
    const shiftFatigueRate = SHIFT_INFO[mech.shift].fatiguePerHour;
    mech.fatigue = Math.min(100, mech.fatigue + dtHours * shiftFatigueRate);

    // Complete job!
    if (order.progress >= 100) {
      order.status = 'CONCLUIDO';
      order.bayId = null;
      bay.activeOrderId = null;
      mech.completedJobs += 1;
      events.completedRepair = true;
      next.todayStats.repairsCompleted += 1;
      next.totalRepairsCompleted += 1;

      if (order.source === 'CLIENTE') {
        recordFinance(
          next,
          'RECEITA',
          'Oficina',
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
      } else if (order.source === 'STAND_RESTAURO' && order.standCarId) {
        const sCar = next.showroomCars.find((sc) => sc.id === order.standCarId);
        if (sCar) {
          sCar.fixedFaultIds = Array.from(new Set([...sCar.fixedFaultIds, ...order.faultIds]));
          sCar.pendingFaultIds = sCar.pendingFaultIds.filter((f) => !order.faultIds.includes(f));
          sCar.repairQuality = Math.round(
            sCar.repairQuality === 0
              ? order.qualityScore
              : (sCar.repairQuality + order.qualityScore) / 2
          );
          if (order.faultIds.includes('reprogramacao_stage1')) {
            sCar.stage1Tuned = true;
            sCar.marketValue = Math.round((sCar.marketValue * 1.18) / 100) * 100;
            sCar.askingPrice = Math.max(sCar.askingPrice, sCar.marketValue);
          }
          if (sCar.pendingFaultIds.length === 0) {
            sCar.status = 'PRONTO_A_ANUNCIAR';
            sCar.askingPrice = Math.round(
              (sCar.marketValue * WARRANTY_PLANS[sCar.warrantyPlan].buyerPriceBonus) / 100
            ) * 100;
          }
          next.notifications = pushNotification(
            next.notifications,
            next.day,
            next.minuteOfDay,
            'success',
            `Restauro concluído para o Stand: ${sCar.car.brand} ${sCar.car.model} pronto para venda!`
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

  // 5. Passive fatigue recovery for off-shift employees during the day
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
    // Best on-shift manager leads purchasing & negotiates supplier discount (3% per skill point)
    const leadBuyer = activeStockManagers.reduce((best, curr) =>
      curr.skill > best.skill ? curr : best
    );
    const discountMult = Math.max(0.82, 1 - leadBuyer.skill * 0.03);
    const expressMult = restockCfg.express ? 1.25 : 1.0;

    // Count parts already in transit
    const inTransit = {} as Record<PartId, number>;
    for (const po of next.partOrders) {
      inTransit[po.partId] = (inTransit[po.partId] || 0) + po.quantity;
    }

    // Build priority purchase list: 1) Missing parts for Waiting List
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

    // 2) Preventive minimum stock replenishment (checked every 30 simulated minutes)
    if (restockCfg.mode === 'STOCK_MINIMO' && next.minuteOfDay % 30 === 0) {
      const coreParts: PartId[] = [
        'oleo_filtros',
        'pastilhas_discos',
        'bateria_agm',
        'amortecedores',
        'kit_embraiagem',
        ...(next.equipment.includes('maquina_pneus') ? (['jogo_pneus'] as PartId[]) : []),
        ...(next.equipment.includes('diagnostico_obd') ? (['alternador', 'centralina_ecu', 'injetores_hp'] as PartId[]) : []),
        ...(next.equipment.includes('grua_motor') ? (['correia_distribuicao', 'turbo_intercooler', 'kit_junta_cabeca'] as PartId[]) : []),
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

    // Process up to 2 automatic orders per tick while respecting minCashReserve
    let ordersPlacedThisTick = 0;
    for (const item of purchaseQueue) {
      if (ordersPlacedThisTick >= 2) break;
      const def = PARTS_CATALOG[item.partId];
      const useExpress = restockCfg.express || (item.urgent && leadBuyer.quality >= 5 && restockCfg.express);
      const totalCost = Math.round(def.unitCost * item.qty * discountMult * (useExpress ? expressMult : 1.0));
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
      leadBuyer.fatigue = Math.min(100, leadBuyer.fatigue + 2.5);
      ordersPlacedThisTick += 1;
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `Compra automática (${leadBuyer.name}): ${item.qty}x ${def.name} por ${formatEUR(totalCost)}.`
      );
    }

    // Subtle shift fatigue for active stock managers
    for (const mgr of activeStockManagers) {
      mgr.fatigue = Math.min(100, mgr.fatigue + dtHours * (SHIFT_INFO[mgr.shift].fatiguePerHour * 0.55));
    }
  }

  // 6. Showroom buyer visits & offers
  const activeSellers = next.employees.filter(
    (e) => e.role === 'VENDEDOR' && isEmployeeOnShift(e, next.day, next.minuteOfDay)
  );
  const sellerSpeedBonus = activeSellers.reduce((acc, s) => acc + 0.35 + s.skill * 0.12, 1.0);
  const sellerPriceBonus = activeSellers.reduce((acc, s) => acc + 0.02 + s.quality * 0.01, 1.0);

  for (const sCar of next.showroomCars) {
    if (sCar.status !== 'NO_STAND') continue;
    if (sCar.activeOffer) {
      if (sCar.activeOffer.expiresMinute <= next.minuteOfDay) {
        sCar.activeOffer = null;
      }
      continue;
    }

    const plan = WARRANTY_PLANS[sCar.warrantyPlan];
    const effectiveValue = sCar.marketValue * plan.buyerPriceBonus * sellerPriceBonus;
    const priceRatio = sCar.askingPrice / Math.max(1000, effectiveValue);

    // Too overpriced => almost no offers
    if (priceRatio > 1.38) continue;

    const attractiveness = Math.max(0.05, 1.45 - priceRatio);
    const repFactor = 0.7 + (next.reputation / 100) * 0.65;
    const offerProb = 0.024 * attractiveness * plan.demandMultiplier * sellerSpeedBonus * repFactor * (deltaMinutes / 10);

    if (Math.random() < offerProb) {
      // Offer is usually between 92% and 101% of asking price if fairly priced, or discounted if asking is high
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

  // 7. Warranty Claim check (once every ~3 simulated hours)
  if (next.minuteOfDay % 180 === 0 && next.warranties.length > 0) {
    for (const w of next.warranties) {
      if (w.status !== 'ATIVA' || w.durationDays <= 0) continue;
      // Risk rises sharply if repair quality < 75 or if car was sold with unfixed faults!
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
        break; // At most 1 claim per check window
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

    // Overnight rest
    const recovery =
      emp.shift === 'ALARGADO' ? 32 : emp.shift === 'INTEIRO' ? 48 : 65;
    emp.fatigue = Math.max(0, Math.round(emp.fatigue - recovery));

    // If morale hits <= 12, employee quits!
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

  // Expire active warranties whose duration ended
  for (const w of next.warranties) {
    if (w.status === 'ATIVA' && next.day - w.soldDay >= w.durationDays) {
      w.status = 'EXPIRADA';
    }
  }

  next.lastDaySummary = {
    day: next.day,
    revenue: next.todayStats.revenue,
    expenses: next.todayStats.expenses,
    wagesPaid: upkeep.dailyWages,
    upkeepPaid: upkeep.rent + upkeep.baysUpkeep + upkeep.equipmentUpkeep,
    repairsCompleted: next.todayStats.repairsCompleted,
    carsSold: next.todayStats.carsSold,
    quotesAccepted: next.todayStats.quotesAccepted,
    quotesRejected: next.todayStats.quotesRejected,
    warrantyClaims: next.todayStats.warrantyClaims,
    endingCash: next.cash,
  };

  // Bankruptcy check
  if (next.cash < -3500) {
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
  next.minuteOfDay = 480; // 08:00
  next.phase = 'PLAYING';
  next.quotes = [];
  next.todayStats = {
    revenue: 0,
    expenses: 0,
    repairsCompleted: 0,
    carsSold: 0,
    quotesAccepted: 0,
    quotesRejected: 0,
    warrantyClaims: 0,
  };

  // Refresh auction lot & some candidates each morning
  next.auctionCars = [
    generateAuctionCar(next.day),
    generateAuctionCar(next.day),
    generateAuctionCar(next.day),
    generateAuctionCar(next.day),
  ];
  if (next.candidates.length < 4 || next.day % 2 === 0) {
    const hasStockMgr = next.employees.some((e) => e.role === 'GESTOR_STOCK');
    next.candidates = [
      hasStockMgr ? generateCandidate(next.day) : generateCandidate(next.day, 'GESTOR_STOCK'),
      generateCandidate(next.day),
      generateCandidate(next.day),
      generateCandidate(next.day),
    ];
  }

  // Morning starter quote
  const morningQuote = generateQuoteRequest(next);
  next.quotes = [morningQuote];

  next.notifications = pushNotification(
    next.notifications,
    next.day,
    480,
    'info',
    `Dia ${next.day} (${getWeekdayName(next.day)}) iniciado! Novo lote disponível no leilão.`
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
    if (!parsed.autoRestock) {
      parsed.autoRestock = { ...DEFAULT_AUTO_RESTOCK };
    }
    // Ensure older saves also see a Stock Manager candidate ready to hire
    const hasMgrOrCand =
      parsed.employees.some((e) => e.role === 'GESTOR_STOCK') ||
      parsed.candidates.some((c) => c.role === 'GESTOR_STOCK');
    if (!hasMgrOrCand && Array.isArray(parsed.candidates)) {
      const nextCands = parsed.candidates.slice(0, 3);
      nextCands.unshift(generateCandidate(parsed.day || 1, 'GESTOR_STOCK'));
      parsed.candidates = nextCands;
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
