export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'DAY_SUMMARY' | 'GAME_OVER';
export type Difficulty = 'APRENDIZ' | 'EMPRESARIO' | 'DESAFIO';
export type NavTab = 'OFICINA' | 'RECECAO' | 'ARMAZEM' | 'EQUIPA' | 'STAND';

export type PartCategory = 'REVISAO' | 'TRAVOES_SUSPENSAO' | 'MOTOR_TRANSMISSAO' | 'ELETRONICA_AVANCADA';

export type PartId =
  | 'oleo_filtros'
  | 'pastilhas_discos'
  | 'bateria_agm'
  | 'jogo_pneus'
  | 'amortecedores'
  | 'kit_embraiagem'
  | 'correia_distribuicao'
  | 'alternador'
  | 'turbo_intercooler'
  | 'centralina_ecu'
  | 'injetores_hp'
  | 'kit_junta_cabeca';

export interface PartDefinition {
  id: PartId;
  name: string;
  category: PartCategory;
  unitCost: number;
  retailPrice: number;
  deliveryHours: number;
  description: string;
}

export interface PartOrder {
  id: string;
  partId: PartId;
  quantity: number;
  totalCost: number;
  arrivalDay: number;
  arrivalMinute: number;
}

export type LiftTier = 'BASICO' | 'DUAS_COLUNAS' | 'QUATRO_COLUNAS';

export type EquipmentId =
  | 'ferramentas_pro'
  | 'diagnostico_obd'
  | 'maquina_pneus'
  | 'estacao_ac'
  | 'grua_motor'
  | 'alinhamento_3d'
  | 'dinamometro_ecu'
  | 'cabine_pintura';

export interface EquipmentDefinition {
  id: EquipmentId;
  name: string;
  cost: number;
  dailyUpkeep: number;
  category: 'DIAGNOSTICO' | 'MECANICA' | 'AVANCADA';
  description: string;
  unlocksText: string;
}

export interface Bay {
  id: string;
  index: number;
  unlocked: boolean;
  liftTier: LiftTier;
  activeOrderId: string | null;
  assignedEmployeeId: string | null;
}

export type FaultComplexity = 'BASICA' | 'INTERMEDIA' | 'AVANCADA';

export type FaultId =
  | 'revisao_completa'
  | 'travoes_desgastados'
  | 'bateria_morta'
  | 'pneus_carecas'
  | 'suspensao_gasta'
  | 'alternador_avariado'
  | 'embraiagem_patinar'
  | 'correia_distribuicao'
  | 'alinhamento_direcao'
  | 'ar_condicionado'
  | 'turbo_partido'
  | 'falha_ecu'
  | 'injetores_entupidos'
  | 'junta_cabeca'
  | 'reprogramacao_stage1'
  | 'pintura_carrocaria';

export interface FaultDefinition {
  id: FaultId;
  name: string;
  complexity: FaultComplexity;
  requiredParts: { partId: PartId; qty: number }[];
  requiredEquipment: EquipmentId[];
  requiredLift: LiftTier;
  preferredRole: EmployeeRole;
  workHours: number;
  laborRate: number;
  description: string;
}

export type BodyStyle = 'hatch' | 'sedan' | 'wagon' | 'coupe' | 'suv';

export interface CarModel {
  id: string;
  brand: string;
  model: string;
  yearRange: [number, number];
  bodyStyle: BodyStyle;
  baseValue: number;
  tier: 1 | 2 | 3;
  imageUrl: string;
  colors: { name: string; hex: string }[];
}

export interface CarSpec {
  modelId: string;
  brand: string;
  model: string;
  year: number;
  km: number;
  plate: string;
  colorName: string;
  colorHex: string;
  bodyStyle: BodyStyle;
  tier: 1 | 2 | 3;
  baseMarketValue: number;
  imageUrl?: string;
}

export type OrderSource = 'CLIENTE' | 'STAND_RESTAURO' | 'GARANTIA';
export type OrderStatus = 'ESPERA' | 'EM_REPARACAO' | 'CONCLUIDO';

export interface RepairOrder {
  id: string;
  source: OrderSource;
  status: OrderStatus;
  car: CarSpec;
  customerName: string;
  faultIds: FaultId[];
  agreedPrice: number;
  partsCostAtQuote: number;
  partsReserved: boolean;
  progress: number; // 0 to 100
  totalWorkHours: number;
  qualityScore: number; // 0 to 100 accumulated from mechanic quality
  bayId: string | null;
  createdDay: number;
  waitReason?: string;
  standCarId?: string;
  warrantyId?: string;
}

export interface QuoteRequest {
  id: string;
  customerName: string;
  car: CarSpec;
  faultIds: FaultId[];
  partsCost: number;
  fairPrice: number;
  quotedPrice: number;
  priceSensitivity: number; // 0.7 (flexible) to 1.35 (strict)
  expiresAtMinute: number;
  arrivedDay: number;
  arrivedMinute: number;
  feedback?: { accepted: boolean; message: string };
}

export type EmployeeRole =
  | 'MECANICO'
  | 'ELETROMECANICO'
  | 'ESPECIALISTA_MOTOR'
  | 'TECNICO_ECU'
  | 'VENDEDOR'
  | 'GESTOR_STOCK';

export interface AutoRestockSettings {
  enabled: boolean;
  mode: 'APENAS_ESPERA' | 'STOCK_MINIMO';
  express: boolean;
  minStockTarget: number;
  minCashReserve: number;
}

export type ShiftType = 'MANHA' | 'TARDE' | 'INTEIRO' | 'ALARGADO';
export type RestDayPattern = 'FIM_SEMANA' | 'ROTATIVO' | 'SEM_FOLGA';

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  skill: number; // 1 to 5 (speed)
  quality: number; // 1 to 5 (reduces warranty failures)
  monthlySalary: number;
  expectedSalary: number;
  shift: ShiftType;
  restPattern: RestDayPattern;
  morale: number; // 0 to 100
  fatigue: number; // 0 to 100
  assignedBayId: string | null;
  hiredDay: number;
  completedJobs: number;
}

export interface Candidate {
  id: string;
  name: string;
  role: EmployeeRole;
  skill: number;
  quality: number;
  expectedSalary: number;
  hiringFee: number;
  bio: string;
}

export interface AuctionCar {
  id: string;
  car: CarSpec;
  visibleFaultIds: FaultId[];
  hiddenFaultIds: FaultId[];
  inspectedWithObd: boolean;
  purchasePrice: number;
  estimatedRestoredValue: number;
}

export type WarrantyPlanId = 'SEM' | 'MESES_6' | 'MESES_12' | 'MESES_24';

export interface BuyerOffer {
  id: string;
  buyerName: string;
  offeredPrice: number;
  expiresMinute: number;
  message: string;
}

export interface ShowroomCar {
  id: string;
  car: CarSpec;
  purchaseCost: number;
  repairSpend: number;
  pendingFaultIds: FaultId[];
  fixedFaultIds: FaultId[];
  repairQuality: number; // 0 to 100
  stage1Tuned: boolean;
  status: 'NA_OFICINA' | 'PRONTO_A_ANUNCIAR' | 'NO_STAND';
  askingPrice: number;
  marketValue: number;
  warrantyPlan: WarrantyPlanId;
  daysOnStand: number;
  activeOffer: BuyerOffer | null;
}

export interface ActiveWarranty {
  id: string;
  car: CarSpec;
  buyerName: string;
  soldPrice: number;
  soldDay: number;
  durationDays: number;
  planId: WarrantyPlanId;
  repairQuality: number;
  unfixedFaultCount: number;
  claimsCount: number;
  status: 'ATIVA' | 'RECLAMACAO_PENDENTE' | 'EM_OFICINA' | 'EXPIRADA' | 'RECUSADA';
}

export interface WarrantyClaim {
  id: string;
  warrantyId: string;
  car: CarSpec;
  buyerName: string;
  faultId: FaultId;
  externalRepairCost: number;
  createdDay: number;
  reason: string;
}

export interface FinancialEntry {
  id: string;
  day: number;
  minute: number;
  type: 'RECEITA' | 'DESPESA';
  category: string;
  description: string;
  amount: number;
}

export interface DailySummary {
  day: number;
  revenue: number;
  expenses: number;
  wagesPaid: number;
  upkeepPaid: number;
  repairsCompleted: number;
  carsSold: number;
  quotesAccepted: number;
  quotesRejected: number;
  warrantyClaims: number;
  endingCash: number;
}

export interface GameNotification {
  id: string;
  day: number;
  minute: number;
  tone: 'info' | 'success' | 'warning' | 'danger';
  text: string;
}

export interface GameState {
  phase: GamePhase;
  difficulty: Difficulty;
  cash: number;
  reputation: number; // 0 to 100
  day: number; // starts at 1
  minuteOfDay: number; // 480 (08:00) to 1200 (20:00)
  speed: 1 | 2 | 3;
  soundEnabled: boolean;
  autoAssignBays: boolean;
  autoAdvanceDays: boolean;
  autoRestock: AutoRestockSettings;

  bays: Bay[];
  maxShowroomSlots: number;
  equipment: EquipmentId[];
  partsStock: Record<PartId, number>;
  partOrders: PartOrder[];

  quotes: QuoteRequest[];
  orders: RepairOrder[];
  employees: Employee[];
  candidates: Candidate[];

  auctionCars: AuctionCar[];
  showroomCars: ShowroomCar[];
  warranties: ActiveWarranty[];
  warrantyClaims: WarrantyClaim[];

  ledger: FinancialEntry[];
  todayStats: {
    revenue: number;
    expenses: number;
    repairsCompleted: number;
    carsSold: number;
    quotesAccepted: number;
    quotesRejected: number;
    warrantyClaims: number;
  };
  lastDaySummary: DailySummary | null;
  notifications: GameNotification[];

  // Lifetime KPIs
  totalRepairsCompleted: number;
  totalCarsSold: number;
  totalProfit: number;
}
