export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'DAY_SUMMARY' | 'GAME_OVER';
export type Difficulty = 'APRENDIZ' | 'EMPRESARIO' | 'DESAFIO';
export type NavTab = 'OFICINA' | 'RECECAO' | 'ARMAZEM' | 'EQUIPA' | 'STAND' | 'FINANCAS';

export type PartCategory =
  | 'REVISAO'
  | 'TRAVOES_SUSPENSAO'
  | 'MOTOR_TRANSMISSAO'
  | 'ELETRONICA_AVANCADA'
  | 'TUNING';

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
  | 'kit_junta_cabeca'
  | 'jantes_liga'
  | 'kit_escape_sport'
  | 'kit_aero_suspensao';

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
  | 'cabine_pintura'
  | 'camiao_reboque'
  | 'bancada_tuning';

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
  | 'pintura_carrocaria'
  | 'jantes_desportivas'
  | 'escape_desportivo'
  | 'kit_estetico_sport'
  | 'reprogramacao_stage2';

export type TuningUpgradeId = 'JANTES' | 'ESCAPE' | 'KIT_AERO' | 'STAGE1' | 'STAGE2';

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
  tuningUpgradeId?: TuningUpgradeId;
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
  isClassic?: boolean;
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
  isClassic?: boolean;
  baseMarketValue: number;
  imageUrl?: string;
}

export type OrderSource = 'CLIENTE' | 'STAND_RESTAURO' | 'GARANTIA' | 'REBOQUE' | 'FROTA';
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
  fleetContractId?: string;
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
  isVip?: boolean;
  feedback?: { accepted: boolean; message: string };
}

export interface RoadsideCall {
  id: string;
  customerName: string;
  location: string;
  distanceKm: number;
  car: CarSpec;
  faultIds: FaultId[];
  towFee: number;
  repairReward: number;
  arrivedMinute: number;
  expiresAtMinute: number;
}

export type EmployeeRole =
  | 'MECANICO'
  | 'ELETROMECANICO'
  | 'ESPECIALISTA_MOTOR'
  | 'TECNICO_ECU'
  | 'VENDEDOR'
  | 'GESTOR_STOCK'
  | 'RECECIONISTA'
  | 'DIRETOR_STAND';

export interface AutoRestockSettings {
  enabled: boolean;
  mode: 'APENAS_ESPERA' | 'STOCK_MINIMO';
  express: boolean;
  minStockTarget: number;
  minCashReserve: number;
}

export interface AutomationSettings {
  autoQuotes: boolean;
  quoteMargin: number; // 0.95 | 1.0 | 1.08 | 1.15
  autoTowDispatch: boolean;
  autoWarrantyHonor: boolean;
  autoAssignMechanics: boolean;
  autoStandRestore: boolean;
  autoStandTuning: boolean;
  autoStandList: boolean;
  defaultWarrantyPlan: WarrantyPlanId;
  autoStandSell: boolean;
  minOfferPercent: number; // 90 | 95 | 98 | 100
  autoAuctionBuy: boolean;
  auctionMinCashReserve: number;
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
  isClassicSpecial?: boolean;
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
  tuningUpgrades: TuningUpgradeId[];
  isClassicSpecial?: boolean;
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

export type FleetContractId =
  | 'taxis_lisboa'
  | 'express_logistica'
  | 'rentacar_atlantico'
  | 'frota_executiva';

export interface FleetContractDefinition {
  id: FleetContractId;
  companyName: string;
  sector: string;
  dailyRetainer: number;
  completionBonus: number;
  dispatchIntervalDays: number;
  minBays: number;
  minReputation: number;
  requiredEquipment: EquipmentId[];
  carMaxTier: 1 | 2 | 3;
  description: string;
}

export interface ActiveFleetContract {
  id: FleetContractId;
  signedDay: number;
  lastDispatchedDay: number;
  completedVehicles: number;
}

export type LoanOfferId = 'tesouraria' | 'expansao' | 'concessionario';

export interface LoanOffer {
  id: LoanOfferId;
  name: string;
  principal: number;
  interestRate: number; // e.g. 0.12 = 12%
  termDays: number;
  dailyPayment: number;
  description: string;
}

export interface ActiveLoan {
  id: string;
  offerId: LoanOfferId;
  name: string;
  principal: number;
  totalRepayable: number;
  remainingBalance: number;
  dailyPayment: number;
  daysRemaining: number;
  takenDay: number;
}

export type MarketingCampaignId = 'redes_sociais' | 'radio_local' | 'feira_automovel';

export interface MarketingCampaignDefinition {
  id: MarketingCampaignId;
  name: string;
  cost: number;
  durationDays: number;
  quoteBoost: number; // multiplier e.g. 1.35
  standDemandBoost: number; // multiplier e.g. 1.25
  standPriceBoost: number; // e.g. 1.05
  repBonusOnStart: number;
  description: string;
}

export interface ActiveMarketingCampaign {
  id: MarketingCampaignId;
  name: string;
  startedDay: number;
  endsDay: number;
}

export type WorldEventId =
  | 'tempestade'
  | 'promo_pecas'
  | 'feira_stand'
  | 'onda_calor'
  | 'revista_tuning';

export interface WorldEvent {
  id: WorldEventId;
  title: string;
  description: string;
  effectSummary: string;
  startedDay: number;
  endsDay: number;
}

export interface DailyHistoryPoint {
  day: number;
  revenue: number;
  expenses: number;
  net: number;
  endingCash: number;
  repairs: number;
  carsSold: number;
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
  loanPaymentsPaid: number;
  fleetIncomeReceived: number;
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
  automation: AutomationSettings;

  bays: Bay[];
  maxShowroomSlots: number;
  equipment: EquipmentId[];
  partsStock: Record<PartId, number>;
  partOrders: PartOrder[];

  quotes: QuoteRequest[];
  roadsideCalls: RoadsideCall[];
  orders: RepairOrder[];
  employees: Employee[];
  candidates: Candidate[];

  auctionCars: AuctionCar[];
  showroomCars: ShowroomCar[];
  warranties: ActiveWarranty[];
  warrantyClaims: WarrantyClaim[];

  fleetContracts: ActiveFleetContract[];
  activeLoans: ActiveLoan[];
  marketingCampaign: ActiveMarketingCampaign | null;
  worldEvent: WorldEvent | null;
  dailyHistory: DailyHistoryPoint[];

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
  totalTowsCompleted: number;
}
