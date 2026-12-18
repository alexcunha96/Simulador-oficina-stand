import {
  CarModel,
  EmployeeRole,
  EquipmentDefinition,
  EquipmentId,
  FaultDefinition,
  FaultId,
  LiftTier,
  PartDefinition,
  PartId,
  RestDayPattern,
  ShiftType,
  WarrantyPlanId,
} from '../types/game';

const BASE = import.meta.env.BASE_URL;

export const ASSETS = {
  heroWorkshop: `${BASE}src/assets/images/hero_workshop_showroom_1797610705623.jpg`,
  auctionLot: `${BASE}src/assets/images/banner_auction_lot_1797610705883.jpg`,
  partsWarehouse: `${BASE}src/assets/images/banner_parts_warehouse_1797610707192.jpg`,
  advancedDyno: `${BASE}src/assets/images/banner_advanced_dyno_1797610707580.jpg`,
} as const;

export const CAR_IMAGES = {
  clio: `${BASE}src/assets/images/car_renault_clio_1797618561292.jpg`,
  peugeot308: `${BASE}src/assets/images/car_peugeot_308_1797618560824.jpg`,
  golf: `${BASE}src/assets/images/car_vw_golf_1797618561350.jpg`,
  corolla: `${BASE}src/assets/images/car_toyota_corolla_1797618562135.jpg`,
  bmw3: `${BASE}src/assets/images/car_bmw_serie3_1797618564485.jpg`,
  mercedesA: `${BASE}src/assets/images/car_mercedes_classe_a_1797618564998.jpg`,
} as const;

export function getCarImageUrl(car: { modelId?: string; brand?: string; imageUrl?: string }): string | null {
  const id = car.modelId || '';
  if (id.startsWith('clio')) return CAR_IMAGES.clio;
  if (id.startsWith('peugeot308')) return CAR_IMAGES.peugeot308;
  if (id.startsWith('golf')) return CAR_IMAGES.golf;
  if (id.startsWith('corolla')) return CAR_IMAGES.corolla;
  if (id.startsWith('bmw3')) return CAR_IMAGES.bmw3;
  if (id.startsWith('mercedesA')) return CAR_IMAGES.mercedesA;
  if (car.imageUrl) {
    return car.imageUrl.startsWith('/src/') ? `${BASE}${car.imageUrl.slice(1)}` : car.imageUrl;
  }
  return null;
}

export const PARTS_CATALOG: Record<PartId, PartDefinition> = {
  oleo_filtros: {
    id: 'oleo_filtros',
    name: 'Kit Óleo 5W30 & Filtros',
    category: 'REVISAO',
    unitCost: 55,
    retailPrice: 110,
    deliveryHours: 2,
    description: 'Óleo sintético, filtro de óleo, ar e habitáculo.',
  },
  pastilhas_discos: {
    id: 'pastilhas_discos',
    name: 'Jogo Discos & Pastilhas',
    category: 'TRAVOES_SUSPENSAO',
    unitCost: 120,
    retailPrice: 230,
    deliveryHours: 2.5,
    description: 'Discos ventilados e pastilhas de travão de alta fricção.',
  },
  bateria_agm: {
    id: 'bateria_agm',
    name: 'Bateria AGM Start-Stop',
    category: 'REVISAO',
    unitCost: 95,
    retailPrice: 175,
    deliveryHours: 2,
    description: 'Bateria reforçada 70Ah para sistemas modernos.',
  },
  jogo_pneus: {
    id: 'jogo_pneus',
    name: 'Jogo 4 Pneus Turismo',
    category: 'TRAVOES_SUSPENSAO',
    unitCost: 220,
    retailPrice: 380,
    deliveryHours: 3,
    description: 'Conjunto de 4 pneus classe A em piso molhado.',
  },
  amortecedores: {
    id: 'amortecedores',
    name: 'Kit Amortecedores & Molas',
    category: 'TRAVOES_SUSPENSAO',
    unitCost: 210,
    retailPrice: 390,
    deliveryHours: 3,
    description: 'Conjunto dianteiro e traseiro com cabeçotes.',
  },
  alternador: {
    id: 'alternador',
    name: 'Alternador Reconstruído',
    category: 'ELETRONICA_AVANCADA',
    unitCost: 185,
    retailPrice: 340,
    deliveryHours: 3.5,
    description: 'Unidade de carga 140A com regulador eletrónico.',
  },
  kit_embraiagem: {
    id: 'kit_embraiagem',
    name: 'Kit Embraiagem & Bimassa',
    category: 'MOTOR_TRANSMISSAO',
    unitCost: 340,
    retailPrice: 610,
    deliveryHours: 4,
    description: 'Disco, prensa, rolamento hidráulico e volante bimassa.',
  },
  correia_distribuicao: {
    id: 'correia_distribuicao',
    name: 'Kit Distribuição & Bomba Água',
    category: 'MOTOR_TRANSMISSAO',
    unitCost: 195,
    retailPrice: 365,
    deliveryHours: 3.5,
    description: 'Correia dentada, tensores e bomba de água metálica.',
  },
  turbo_intercooler: {
    id: 'turbo_intercooler',
    name: 'Turbocompressor Geometria Variável',
    category: 'MOTOR_TRANSMISSAO',
    unitCost: 580,
    retailPrice: 1050,
    deliveryHours: 5,
    description: 'Turbo calibrado de fábrica com juntas e tubos de óleo.',
  },
  centralina_ecu: {
    id: 'centralina_ecu',
    name: 'Módulo Centralina ECU & Sensores',
    category: 'ELETRONICA_AVANCADA',
    unitCost: 460,
    retailPrice: 860,
    deliveryHours: 5,
    description: 'Unidade de comando eletrónico com sensores de pressão/NOx.',
  },
  injetores_hp: {
    id: 'injetores_hp',
    name: 'Conjunto 4 Injetores Common-Rail',
    category: 'ELETRONICA_AVANCADA',
    unitCost: 490,
    retailPrice: 910,
    deliveryHours: 4.5,
    description: 'Injetores piezoelétricos testados em bancada.',
  },
  kit_junta_cabeca: {
    id: 'kit_junta_cabeca',
    name: 'Kit Junta da Cabeça & Retificação',
    category: 'MOTOR_TRANSMISSAO',
    unitCost: 420,
    retailPrice: 790,
    deliveryHours: 5,
    description: 'Junta multicamada, pernos novos, vedantes e válvulas.',
  },
};

export const PART_LIST: PartDefinition[] = Object.values(PARTS_CATALOG);

export const LIFT_CATALOG: Record<
  LiftTier,
  { name: string; upgradeCost: number; speedBonus: number; description: string }
> = {
  BASICO: {
    name: 'Fosso & Macaco Hidráulico',
    upgradeCost: 0,
    speedBonus: 1.0,
    description: 'Permite revisões, travões, baterias e eletrónica ligeira.',
  },
  DUAS_COLUNAS: {
    name: 'Elevador 2 Colunas 3.5T',
    upgradeCost: 2600,
    speedBonus: 1.18,
    description: 'Desbloqueia embraiagens, suspensões, turbos e mecânica pesada (+18% rapidez).',
  },
  QUATRO_COLUNAS: {
    name: 'Elevador 4 Colunas Alinhamento 5T',
    upgradeCost: 4800,
    speedBonus: 1.32,
    description: 'Suporta alinhamento 3D, viaturas pesadas e mecânica avançada (+32% rapidez).',
  },
};

export const EQUIPMENT_CATALOG: Record<EquipmentId, EquipmentDefinition> = {
  ferramentas_pro: {
    id: 'ferramentas_pro',
    name: 'Bancada de Ferramentas Pneumáticas',
    cost: 1100,
    dailyUpkeep: 18,
    category: 'MECANICA',
    description: 'Chaves de impacto, dinamométricas digitais e extratores.',
    unlocksText: '+12% velocidade global em todas as baías.',
  },
  diagnostico_obd: {
    id: 'diagnostico_obd',
    name: 'Máquina de Diagnóstico OBD-II Pro',
    cost: 1650,
    dailyUpkeep: 25,
    category: 'DIAGNOSTICO',
    description: 'Lê erros de centralina e revela avarias ocultas no leilão de usados.',
    unlocksText: 'Desbloqueia avarias eletrónicas e pré-inspeção de leilão.',
  },
  maquina_pneus: {
    id: 'maquina_pneus',
    name: 'Máquina de Montar & Calibrar Pneus',
    cost: 1950,
    dailyUpkeep: 28,
    category: 'MECANICA',
    description: 'Desmontadora automática e calibradora laser de jantes.',
    unlocksText: 'Desbloqueia serviço completo de substituição de pneus.',
  },
  estacao_ac: {
    id: 'estacao_ac',
    name: 'Estação de Carga de Ar Condicionado',
    cost: 1750,
    dailyUpkeep: 24,
    category: 'MECANICA',
    description: 'Recuperação, teste de fugas e recarga de gás R1234yf.',
    unlocksText: 'Desbloqueia reparação e carga de sistemas de climatização.',
  },
  grua_motor: {
    id: 'grua_motor',
    name: 'Grua de Motor 2T & Suporte Bloco',
    cost: 2850,
    dailyUpkeep: 35,
    category: 'AVANCADA',
    description: 'Extração segura de motores, caixas de velocidades e turbos.',
    unlocksText: 'Desbloqueia Junta da Cabeça, Turbos e Distribuição pesada.',
  },
  alinhamento_3d: {
    id: 'alinhamento_3d',
    name: 'Bancada de Alinhamento 3D Laser',
    cost: 3600,
    dailyUpkeep: 42,
    category: 'AVANCADA',
    description: 'Câmaras óticas para geometria milimétrica de direção e suspensão.',
    unlocksText: 'Desbloqueia Alinhamento 3D (requer Elevador 4 Colunas).',
  },
  dinamometro_ecu: {
    id: 'dinamometro_ecu',
    name: 'Dinamómetro & Consola Reprogramação ECU',
    cost: 6200,
    dailyUpkeep: 75,
    category: 'AVANCADA',
    description: 'Banco de potência e mapas Stage 1 para mecânica avançada.',
    unlocksText: 'Desbloqueia Reprogramação Stage 1 (+18% valor no Stand).',
  },
  cabine_pintura: {
    id: 'cabine_pintura',
    name: 'Cabine de Pintura & Chapa',
    cost: 5400,
    dailyUpkeep: 65,
    category: 'AVANCADA',
    description: 'Estufa pressurizada para repintura e acabamentos de stand.',
    unlocksText: 'Desbloqueia reparações de chapa e pintura de alta margem.',
  },
};

export const EQUIPMENT_LIST: EquipmentDefinition[] = Object.values(EQUIPMENT_CATALOG);

export const FAULTS_CATALOG: Record<FaultId, FaultDefinition> = {
  revisao_completa: {
    id: 'revisao_completa',
    name: 'Revisão Geral & Mudança de Óleo',
    complexity: 'BASICA',
    requiredParts: [{ partId: 'oleo_filtros', qty: 1 }],
    requiredEquipment: [],
    requiredLift: 'BASICO',
    preferredRole: 'MECANICO',
    workHours: 1.8,
    laborRate: 52,
    description: 'Substituição de óleo, filtros e inspeção de 30 pontos.',
  },
  travoes_desgastados: {
    id: 'travoes_desgastados',
    name: 'Substituição de Discos & Pastilhas',
    complexity: 'BASICA',
    requiredParts: [{ partId: 'pastilhas_discos', qty: 1 }],
    requiredEquipment: [],
    requiredLift: 'BASICO',
    preferredRole: 'MECANICO',
    workHours: 2.2,
    laborRate: 55,
    description: 'Troca de discos, pastilhas e purga do circuito hidráulico.',
  },
  bateria_morta: {
    id: 'bateria_morta',
    name: 'Substituição de Bateria & Teste Carga',
    complexity: 'BASICA',
    requiredParts: [{ partId: 'bateria_agm', qty: 1 }],
    requiredEquipment: [],
    requiredLift: 'BASICO',
    preferredRole: 'ELETROMECANICO',
    workHours: 1.2,
    laborRate: 50,
    description: 'Instalação de bateria AGM nova e registo de carga.',
  },
  pneus_carecas: {
    id: 'pneus_carecas',
    name: 'Montagem & Calibragem de 4 Pneus',
    complexity: 'BASICA',
    requiredParts: [{ partId: 'jogo_pneus', qty: 1 }],
    requiredEquipment: ['maquina_pneus'],
    requiredLift: 'BASICO',
    preferredRole: 'MECANICO',
    workHours: 1.6,
    laborRate: 54,
    description: 'Montagem, válvulas novas e calibragem eletrónica.',
  },
  ar_condicionado: {
    id: 'ar_condicionado',
    name: 'Carga & Fugas de Ar Condicionado',
    complexity: 'BASICA',
    requiredParts: [],
    requiredEquipment: ['estacao_ac'],
    requiredLift: 'BASICO',
    preferredRole: 'ELETROMECANICO',
    workHours: 1.5,
    laborRate: 78,
    description: 'Vácuo, deteção de micro-fugas e carga de gás refrigerante.',
  },
  suspensao_gasta: {
    id: 'suspensao_gasta',
    name: 'Troca de Amortecedores & Molas',
    complexity: 'INTERMEDIA',
    requiredParts: [{ partId: 'amortecedores', qty: 1 }],
    requiredEquipment: [],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'MECANICO',
    workHours: 3.2,
    laborRate: 62,
    description: 'Substituição do conjunto de suspensão e cabeçotes.',
  },
  alternador_avariado: {
    id: 'alternador_avariado',
    name: 'Substituição de Alternador & Correia',
    complexity: 'INTERMEDIA',
    requiredParts: [{ partId: 'alternador', qty: 1 }],
    requiredEquipment: ['diagnostico_obd'],
    requiredLift: 'BASICO',
    preferredRole: 'ELETROMECANICO',
    workHours: 2.6,
    laborRate: 64,
    description: 'Diagnóstico do circuito elétrico e montagem de alternador.',
  },
  embraiagem_patinar: {
    id: 'embraiagem_patinar',
    name: 'Substituição de Embraiagem & Bimassa',
    complexity: 'INTERMEDIA',
    requiredParts: [{ partId: 'kit_embraiagem', qty: 1 }],
    requiredEquipment: [],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 4.8,
    laborRate: 68,
    description: 'Desmontagem da caixa de velocidades e kit completo.',
  },
  correia_distribuicao: {
    id: 'correia_distribuicao',
    name: 'Kit de Distribuição & Bomba de Água',
    complexity: 'INTERMEDIA',
    requiredParts: [{ partId: 'correia_distribuicao', qty: 1 }],
    requiredEquipment: ['grua_motor'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 4.2,
    laborRate: 70,
    description: 'Calagem de árvore de cames, correia, tensores e bomba.',
  },
  alinhamento_direcao: {
    id: 'alinhamento_direcao',
    name: 'Alinhamento 3D & Geometria',
    complexity: 'INTERMEDIA',
    requiredParts: [],
    requiredEquipment: ['alinhamento_3d'],
    requiredLift: 'QUATRO_COLUNAS',
    preferredRole: 'MECANICO',
    workHours: 1.8,
    laborRate: 92,
    description: 'Afinação laser de convergência, câmber e cáster.',
  },
  turbo_partido: {
    id: 'turbo_partido',
    name: 'Substituição de Turbo & Limpeza Admissão',
    complexity: 'AVANCADA',
    requiredParts: [
      { partId: 'turbo_intercooler', qty: 1 },
      { partId: 'oleo_filtros', qty: 1 },
    ],
    requiredEquipment: ['grua_motor', 'diagnostico_obd'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 5.5,
    laborRate: 82,
    description: 'Troca de turbocompressor, limpeza de intercooler e mudança de óleo.',
  },
  falha_ecu: {
    id: 'falha_ecu',
    name: 'Reparação de Centralina ECU & Sensores',
    complexity: 'AVANCADA',
    requiredParts: [{ partId: 'centralina_ecu', qty: 1 }],
    requiredEquipment: ['diagnostico_obd'],
    requiredLift: 'BASICO',
    preferredRole: 'TECNICO_ECU',
    workHours: 3.8,
    laborRate: 90,
    description: 'Codificação de módulo eletrónico, sensores e reset CAN-BUS.',
  },
  injetores_entupidos: {
    id: 'injetores_entupidos',
    name: 'Substituição & Codificação de Injetores',
    complexity: 'AVANCADA',
    requiredParts: [{ partId: 'injetores_hp', qty: 1 }],
    requiredEquipment: ['diagnostico_obd'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 4.5,
    laborRate: 84,
    description: 'Extração, substituição e codificação IMA na centralina.',
  },
  junta_cabeca: {
    id: 'junta_cabeca',
    name: 'Reconstrução de Cabeça & Junta Motor',
    complexity: 'AVANCADA',
    requiredParts: [
      { partId: 'kit_junta_cabeca', qty: 1 },
      { partId: 'oleo_filtros', qty: 1 },
    ],
    requiredEquipment: ['grua_motor'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 7.2,
    laborRate: 88,
    description: 'Abertura do bloco, retificação da cabeça e vedação total.',
  },
  reprogramacao_stage1: {
    id: 'reprogramacao_stage1',
    name: 'Reprogramação ECU Stage 1 em Dinamómetro',
    complexity: 'AVANCADA',
    requiredParts: [],
    requiredEquipment: ['dinamometro_ecu', 'diagnostico_obd'],
    requiredLift: 'BASICO',
    preferredRole: 'TECNICO_ECU',
    workHours: 3.0,
    laborRate: 145,
    description: 'Otimização eletrónica de binário e potência com teste em banco.',
  },
  pintura_carrocaria: {
    id: 'pintura_carrocaria',
    name: 'Reparação de Chapa & Pintura em Estufa',
    complexity: 'AVANCADA',
    requiredParts: [],
    requiredEquipment: ['cabine_pintura'],
    requiredLift: 'BASICO',
    preferredRole: 'MECANICO',
    workHours: 4.5,
    laborRate: 118,
    description: 'Desempeno de painéis, primário e verniz cerâmico em cabine.',
  },
};

export const CAR_MODELS: CarModel[] = [
  {
    id: 'clio_dci',
    brand: 'Renault',
    model: 'Clio V 1.5 Blue dCi',
    yearRange: [2019, 2023],
    bodyStyle: 'hatch',
    baseValue: 13200,
    tier: 1,
    imageUrl: CAR_IMAGES.clio,
    colors: [{ name: 'Vermelho Chama', hex: '#C82829' }],
  },
  {
    id: 'clio_tce',
    brand: 'Renault',
    model: 'Clio V 1.0 TCe Techno',
    yearRange: [2020, 2024],
    bodyStyle: 'hatch',
    baseValue: 14600,
    tier: 1,
    imageUrl: CAR_IMAGES.clio,
    colors: [{ name: 'Vermelho Chama', hex: '#C82829' }],
  },
  {
    id: 'peugeot308_hdi',
    brand: 'Peugeot',
    model: '308 1.5 BlueHDi Allure',
    yearRange: [2021, 2024],
    bodyStyle: 'hatch',
    baseValue: 19400,
    tier: 1,
    imageUrl: CAR_IMAGES.peugeot308,
    colors: [{ name: 'Verde Olivine', hex: '#3B6E5C' }],
  },
  {
    id: 'peugeot308_gt',
    brand: 'Peugeot',
    model: '308 1.2 PureTech GT',
    yearRange: [2021, 2024],
    bodyStyle: 'hatch',
    baseValue: 21200,
    tier: 2,
    imageUrl: CAR_IMAGES.peugeot308,
    colors: [{ name: 'Verde Olivine', hex: '#3B6E5C' }],
  },
  {
    id: 'golf_tdi',
    brand: 'Volkswagen',
    model: 'Golf 8 2.0 TDI Life',
    yearRange: [2020, 2024],
    bodyStyle: 'hatch',
    baseValue: 22800,
    tier: 2,
    imageUrl: CAR_IMAGES.golf,
    colors: [{ name: 'Cinza Urano', hex: '#4B5563' }],
  },
  {
    id: 'golf_etsi',
    brand: 'Volkswagen',
    model: 'Golf 8 1.5 eTSI R-Line',
    yearRange: [2020, 2024],
    bodyStyle: 'hatch',
    baseValue: 24900,
    tier: 2,
    imageUrl: CAR_IMAGES.golf,
    colors: [{ name: 'Cinza Urano', hex: '#4B5563' }],
  },
  {
    id: 'corolla_18',
    brand: 'Toyota',
    model: 'Corolla Touring 1.8 Hybrid',
    yearRange: [2019, 2024],
    bodyStyle: 'wagon',
    baseValue: 23400,
    tier: 2,
    imageUrl: CAR_IMAGES.corolla,
    colors: [{ name: 'Prata Metálico', hex: '#A3ACB9' }],
  },
  {
    id: 'corolla_20',
    brand: 'Toyota',
    model: 'Corolla Touring 2.0 Hybrid GR',
    yearRange: [2020, 2024],
    bodyStyle: 'wagon',
    baseValue: 26200,
    tier: 2,
    imageUrl: CAR_IMAGES.corolla,
    colors: [{ name: 'Prata Metálico', hex: '#A3ACB9' }],
  },
  {
    id: 'bmw3_320d',
    brand: 'BMW',
    model: 'Série 3 320d M-Sport',
    yearRange: [2019, 2024],
    bodyStyle: 'sedan',
    baseValue: 33500,
    tier: 3,
    imageUrl: CAR_IMAGES.bmw3,
    colors: [{ name: 'Azul Portimão', hex: '#1D4ED8' }],
  },
  {
    id: 'bmw3_330e',
    brand: 'BMW',
    model: 'Série 3 330e M-Sport',
    yearRange: [2020, 2024],
    bodyStyle: 'sedan',
    baseValue: 36800,
    tier: 3,
    imageUrl: CAR_IMAGES.bmw3,
    colors: [{ name: 'Azul Portimão', hex: '#1D4ED8' }],
  },
  {
    id: 'mercedesA_200d',
    brand: 'Mercedes-Benz',
    model: 'Classe A 200d AMG Line',
    yearRange: [2019, 2024],
    bodyStyle: 'hatch',
    baseValue: 30900,
    tier: 3,
    imageUrl: CAR_IMAGES.mercedesA,
    colors: [{ name: 'Vermelho Patagónia', hex: '#B91C1C' }],
  },
  {
    id: 'mercedesA_250e',
    brand: 'Mercedes-Benz',
    model: 'Classe A 250e AMG Line',
    yearRange: [2020, 2024],
    bodyStyle: 'hatch',
    baseValue: 33800,
    tier: 3,
    imageUrl: CAR_IMAGES.mercedesA,
    colors: [{ name: 'Vermelho Patagónia', hex: '#B91C1C' }],
  },
];

export const WARRANTY_PLANS: Record<
  WarrantyPlanId,
  {
    id: WarrantyPlanId;
    label: string;
    durationDays: number;
    buyerPriceBonus: number; // multiplier on max willingness to pay
    demandMultiplier: number; // buyer visit speed
    description: string;
  }
> = {
  SEM: {
    id: 'SEM',
    label: 'Sem Garantia (Como Está)',
    durationDays: 0,
    buyerPriceBonus: 0.88,
    demandMultiplier: 0.65,
    description: 'Sem responsabilidade pós-venda, mas compradores exigem desconto.',
  },
  MESES_6: {
    id: 'MESES_6',
    label: 'Garantia 6 Meses (8 dias)',
    durationDays: 8,
    buyerPriceBonus: 1.0,
    demandMultiplier: 1.0,
    description: 'Cobertura base de motor e caixa. Equilíbrio padrão de stand.',
  },
  MESES_12: {
    id: 'MESES_12',
    label: 'Garantia 12 Meses (15 dias)',
    durationDays: 15,
    buyerPriceBonus: 1.08,
    demandMultiplier: 1.25,
    description: 'Cobertura alargada. Aumenta procura e permite pedir +8%.',
  },
  MESES_24: {
    id: 'MESES_24',
    label: 'Garantia 24 Meses Premium (26 dias)',
    durationDays: 26,
    buyerPriceBonus: 1.15,
    demandMultiplier: 1.48,
    description: 'Selo de confiança total (+15% valorização). Exige reparação impecável.',
  },
};

export const ROLE_INFO: Record<
  EmployeeRole,
  { label: string; shortLabel: string; description: string }
> = {
  MECANICO: {
    label: 'Mecânico Geral',
    shortLabel: 'Mecânico',
    description: 'Rápido em revisões, travões, pneus, suspensão e chapa.',
  },
  ELETROMECANICO: {
    label: 'Eletromecânico',
    shortLabel: 'Eletromec.',
    description: 'Especialista em baterias, alternadores, ar condicionado e cablagens.',
  },
  ESPECIALISTA_MOTOR: {
    label: 'Especialista Motor & Turbo',
    shortLabel: 'Motor/Turbo',
    description: 'Bónus de velocidade e qualidade em embraiagens, turbos e cabeças.',
  },
  TECNICO_ECU: {
    label: 'Técnico Diagnóstico & ECU',
    shortLabel: 'ECU & Dyno',
    description: 'Mestre em centralinas, sensores e reprogramação Stage 1.',
  },
  VENDEDOR: {
    label: 'Consultor de Stand',
    shortLabel: 'Vendedor',
    description: 'Acelera visitas no Stand e melhora as propostas dos compradores.',
  },
  GESTOR_STOCK: {
    label: 'Gestor de Armazém & Peças',
    shortLabel: 'Armazém',
    description: 'Compra automaticamente peças em falta para a lista de espera e repõe o stock mínimo com desconto de fornecedor.',
  },
};

export function isMechanicRole(role: EmployeeRole): boolean {
  return role !== 'VENDEDOR' && role !== 'GESTOR_STOCK';
}

export const SHIFT_INFO: Record<
  ShiftType,
  {
    label: string;
    startMinute: number;
    endMinute: number;
    hours: number;
    fatiguePerHour: number;
    salaryMultiplier: number;
  }
> = {
  MANHA: {
    label: 'Manhã (08:00–14:00)',
    startMinute: 480,
    endMinute: 840,
    hours: 6,
    fatiguePerHour: 3.0,
    salaryMultiplier: 0.72,
  },
  TARDE: {
    label: 'Tarde (14:00–20:00)',
    startMinute: 840,
    endMinute: 1200,
    hours: 6,
    fatiguePerHour: 3.2,
    salaryMultiplier: 0.75,
  },
  INTEIRO: {
    label: 'Tempo Inteiro (08:00–18:00)',
    startMinute: 480,
    endMinute: 1080,
    hours: 10,
    fatiguePerHour: 4.5,
    salaryMultiplier: 1.0,
  },
  ALARGADO: {
    label: 'Alargado / Extra (08:00–20:00)',
    startMinute: 480,
    endMinute: 1200,
    hours: 12,
    fatiguePerHour: 7.2,
    salaryMultiplier: 1.24,
  },
};

export const REST_PATTERN_INFO: Record<
  RestDayPattern,
  { label: string; description: string; moraleDelta: number }
> = {
  FIM_SEMANA: {
    label: 'Folga Fim-de-Semana (Sáb/Dom)',
    description: 'Equilíbrio ideal. Moral estável e boa recuperação.',
    moraleDelta: 2,
  },
  ROTATIVO: {
    label: 'Folga Rotativa (1 dia/semana)',
    description: 'Trabalha Sábados. Mais cobertura com desgaste ligeiro.',
    moraleDelta: -1,
  },
  SEM_FOLGA: {
    label: 'Sem Folgas (7 dias)',
    description: 'Máxima disponibilidade, mas gera forte fadiga e perda de moral.',
    moraleDelta: -6,
  },
};

export const WEEKDAYS_PT = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export const CUSTOMER_NAMES = [
  'Tiago Ferreira',
  'Mariana Costa',
  'Rui Almeida',
  'Inês Rodrigues',
  'Diogo Martins',
  'Beatriz Sousa',
  'João Pereira',
  'Sofia Mendes',
  'Nuno Carvalho',
  'Catarina Ribeiro',
  'Pedro Oliveira',
  'Ana Gomes',
  'Gonçalo Lopes',
  'Filipa Marques',
  'André Silva',
  'Cláudia Teixeira',
  'Miguel Pinto',
  'Helena Moreira',
  'Vasco Correia',
  'Marta Fonseca',
];

export const STAFF_FIRST_NAMES = [
  'Carlos',
  'Bruno',
  'Ricardo',
  'Fábio',
  'Sérgio',
  'Vítor',
  'Joana',
  'Duarte',
  'Rúben',
  'Telmo',
  'Patrícia',
  'Hélder',
  'Marco',
  'Paulo',
  'Lúcia',
  'Ivo',
];

export const STAFF_LAST_NAMES = [
  'Nogueira',
  'Baptista',
  'Tavares',
  'Mota',
  'Azevedo',
  'Rocha',
  'Monteiro',
  'Faria',
  'Cunha',
  'Cardoso',
  'Pinheiro',
  'Matos',
  'Coelho',
  'Antunes',
];

export const FACILITY_UPGRADES = {
  bayUnlockCosts: [0, 3200, 5800, 8500, 12000, 16500],
  bayDailyUpkeep: 45,
  showroomUpgradeCosts: {
    4: 4800,
    6: 9600,
  } as Record<number, number>,
  baseRentDaily: 140,
};

export function liftRank(tier: LiftTier): number {
  if (tier === 'BASICO') return 1;
  if (tier === 'DUAS_COLUNAS') return 2;
  return 3;
}
