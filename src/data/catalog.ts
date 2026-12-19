import {
  CarModel,
  EmployeeRole,
  EquipmentDefinition,
  EquipmentId,
  FaultDefinition,
  FaultId,
  FleetContractDefinition,
  FleetContractId,
  LiftTier,
  LoanOffer,
  LoanOfferId,
  MarketingCampaignDefinition,
  MarketingCampaignId,
  PartDefinition,
  PartId,
  RestDayPattern,
  ShiftType,
  TuningUpgradeId,
  WarrantyPlanId,
  WorldEventId,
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
  audiA4: `${BASE}src/assets/images/car_audi_a4_avant_1797636890772.jpg`,
  porsche911: `${BASE}src/assets/images/car_porsche_911_1797636890156.jpg`,
  mustang68: `${BASE}src/assets/images/car_mustang_1968_1797636891218.jpg`,
  bmwX5: `${BASE}src/assets/images/car_bmw_x5_1797636892627.jpg`,
  miniClassic: `${BASE}src/assets/images/car_mini_classic_1797636893414.jpg`,
  alfaGiulia: `${BASE}src/assets/images/car_alfa_giulia_1797636894200.jpg`,
} as const;

export function getCarImageUrl(car: { modelId?: string; brand?: string; imageUrl?: string }): string | null {
  const id = car.modelId || '';
  if (id.startsWith('clio')) return CAR_IMAGES.clio;
  if (id.startsWith('peugeot308')) return CAR_IMAGES.peugeot308;
  if (id.startsWith('golf')) return CAR_IMAGES.golf;
  if (id.startsWith('corolla')) return CAR_IMAGES.corolla;
  if (id.startsWith('bmw3')) return CAR_IMAGES.bmw3;
  if (id.startsWith('mercedesA')) return CAR_IMAGES.mercedesA;
  if (id.startsWith('audiA4')) return CAR_IMAGES.audiA4;
  if (id.startsWith('porsche911')) return CAR_IMAGES.porsche911;
  if (id.startsWith('mustang68')) return CAR_IMAGES.mustang68;
  if (id.startsWith('bmwX5')) return CAR_IMAGES.bmwX5;
  if (id.startsWith('miniClassic')) return CAR_IMAGES.miniClassic;
  if (id.startsWith('alfaGiulia')) return CAR_IMAGES.alfaGiulia;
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
  jantes_liga: {
    id: 'jantes_liga',
    name: 'Jogo 4 Jantes Liga Leve 19" Sport',
    category: 'TUNING',
    unitCost: 390,
    retailPrice: 740,
    deliveryHours: 3.5,
    description: 'Jantes forjadas em liga leve com válvulas de competição.',
  },
  kit_escape_sport: {
    id: 'kit_escape_sport',
    name: 'Linha de Escape Inox & Downpipe',
    category: 'TUNING',
    unitCost: 460,
    retailPrice: 880,
    deliveryHours: 4,
    description: 'Sistema de escape em aço inoxidável com válvulas ativas.',
  },
  kit_aero_suspensao: {
    id: 'kit_aero_suspensao',
    name: 'Kit Estético Aero & Molas Sport',
    category: 'TUNING',
    unitCost: 520,
    retailPrice: 980,
    deliveryHours: 4.5,
    description: 'Difusor, saias laterais, spoiler e molas desportivas.',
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
    description: 'Desbloqueia embraiagens, suspensões, turbos e tuning (+18% rapidez).',
  },
  QUATRO_COLUNAS: {
    name: 'Elevador 4 Colunas Alinhamento 5T',
    upgradeCost: 4800,
    speedBonus: 1.32,
    description: 'Suporta alinhamento 3D, SUVs pesados e mecânica avançada (+32% rapidez).',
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
    unlocksText: 'Desbloqueia serviço completo de pneus e jantes 19".',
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
  camiao_reboque: {
    id: 'camiao_reboque',
    name: 'Camião Reboque 24h & Assistência',
    cost: 4900,
    dailyUpkeep: 48,
    category: 'AVANCADA',
    description: 'Viatura pronta-socorro com plataforma hidráulica para resgates na estrada.',
    unlocksText: 'Desbloqueia Urgências na Estrada (+taxa de reboque imediata + reparação VIP).',
  },
  bancada_tuning: {
    id: 'bancada_tuning',
    name: 'Estação de Tuning & Escape Inox',
    cost: 4400,
    dailyUpkeep: 42,
    category: 'AVANCADA',
    description: 'Equipamento de montagem de escapes, kits estéticos e preparação Stage 2.',
    unlocksText: 'Desbloqueia Jantes, Escape, Kit Estético e Stage 2 (clientes e Stand).',
  },
  dinamometro_ecu: {
    id: 'dinamometro_ecu',
    name: 'Dinamómetro & Consola Reprogramação ECU',
    cost: 6200,
    dailyUpkeep: 75,
    category: 'AVANCADA',
    description: 'Banco de potência 4x4 e mapas Stage 1 / Stage 2 para mecânica avançada.',
    unlocksText: 'Desbloqueia Stage 1 (+18% Stand) e Stage 2 (+28% Stand c/ Estação Tuning).',
  },
  cabine_pintura: {
    id: 'cabine_pintura',
    name: 'Cabine de Pintura & Chapa',
    cost: 5400,
    dailyUpkeep: 65,
    category: 'AVANCADA',
    description: 'Estufa pressurizada para repintura, clássicos e acabamentos de stand.',
    unlocksText: 'Desbloqueia reparações de chapa e pintura de alta margem.',
  },
};

export const EQUIPMENT_LIST: EquipmentDefinition[] = Object.values(EQUIPMENT_CATALOG);

export const TUNING_UPGRADES_CATALOG: Record<
  TuningUpgradeId,
  {
    id: TuningUpgradeId;
    label: string;
    shortLabel: string;
    faultId: FaultId;
    valueBonusPct: number; // e.g. 0.08 = +8%
    requiredEquipment: EquipmentId[];
  }
> = {
  JANTES: {
    id: 'JANTES',
    label: 'Jantes Liga Leve 19"',
    shortLabel: 'Jantes 19"',
    faultId: 'jantes_desportivas',
    valueBonusPct: 0.08,
    requiredEquipment: ['bancada_tuning', 'maquina_pneus'],
  },
  ESCAPE: {
    id: 'ESCAPE',
    label: 'Escape Desportivo Inox',
    shortLabel: 'Escape Inox',
    faultId: 'escape_desportivo',
    valueBonusPct: 0.09,
    requiredEquipment: ['bancada_tuning'],
  },
  KIT_AERO: {
    id: 'KIT_AERO',
    label: 'Kit Estético & Molas Sport',
    shortLabel: 'Kit Aero',
    faultId: 'kit_estetico_sport',
    valueBonusPct: 0.1,
    requiredEquipment: ['bancada_tuning'],
  },
  STAGE1: {
    id: 'STAGE1',
    label: 'Reprog. Stage 1 Dyno',
    shortLabel: 'Stage 1',
    faultId: 'reprogramacao_stage1',
    valueBonusPct: 0.16,
    requiredEquipment: ['dinamometro_ecu', 'diagnostico_obd'],
  },
  STAGE2: {
    id: 'STAGE2',
    label: 'Stage 2 + Downpipe Dyno',
    shortLabel: 'Stage 2',
    faultId: 'reprogramacao_stage2',
    valueBonusPct: 0.26,
    requiredEquipment: ['dinamometro_ecu', 'bancada_tuning', 'diagnostico_obd'],
  },
};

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
    tuningUpgradeId: 'STAGE1',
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
  jantes_desportivas: {
    id: 'jantes_desportivas',
    name: 'Tuning: Jantes Liga Leve 19" & Calibração',
    complexity: 'INTERMEDIA',
    requiredParts: [{ partId: 'jantes_liga', qty: 1 }],
    requiredEquipment: ['bancada_tuning', 'maquina_pneus'],
    requiredLift: 'BASICO',
    preferredRole: 'MECANICO',
    workHours: 2.0,
    laborRate: 88,
    description: 'Montagem de jantes desportivas 19" com calibragem laser.',
    tuningUpgradeId: 'JANTES',
  },
  escape_desportivo: {
    id: 'escape_desportivo',
    name: 'Tuning: Linha de Escape Inox Desportiva',
    complexity: 'AVANCADA',
    requiredParts: [{ partId: 'kit_escape_sport', qty: 1 }],
    requiredEquipment: ['bancada_tuning'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'ESPECIALISTA_MOTOR',
    workHours: 3.2,
    laborRate: 110,
    description: 'Instalação de linha de escape inox com válvulas controladas.',
    tuningUpgradeId: 'ESCAPE',
  },
  kit_estetico_sport: {
    id: 'kit_estetico_sport',
    name: 'Tuning: Kit Aerodinâmico & Molas Rebaixadas',
    complexity: 'AVANCADA',
    requiredParts: [{ partId: 'kit_aero_suspensao', qty: 1 }],
    requiredEquipment: ['bancada_tuning'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'MECANICO',
    workHours: 3.8,
    laborRate: 115,
    description: 'Montagem de pacote estético desportivo e suspensão rebaixada.',
    tuningUpgradeId: 'KIT_AERO',
  },
  reprogramacao_stage2: {
    id: 'reprogramacao_stage2',
    name: 'Tuning: Stage 2 + Downpipe em Dinamómetro',
    complexity: 'AVANCADA',
    requiredParts: [{ partId: 'kit_escape_sport', qty: 1 }],
    requiredEquipment: ['dinamometro_ecu', 'bancada_tuning', 'diagnostico_obd'],
    requiredLift: 'DUAS_COLUNAS',
    preferredRole: 'TECNICO_ECU',
    workHours: 4.2,
    laborRate: 175,
    description: 'Preparação completa Stage 2 com downpipe e calibração fina em banco.',
    tuningUpgradeId: 'STAGE2',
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
    id: 'audiA4_tdi',
    brand: 'Audi',
    model: 'A4 Avant 2.0 TDI S-Line',
    yearRange: [2020, 2024],
    bodyStyle: 'wagon',
    baseValue: 31800,
    tier: 2,
    imageUrl: CAR_IMAGES.audiA4,
    colors: [{ name: 'Cinza Nardo', hex: '#8B95A1' }],
  },
  {
    id: 'miniClassic_67',
    brand: 'Mini',
    model: 'Cooper S Mk1 Clássico',
    yearRange: [1966, 1969],
    bodyStyle: 'hatch',
    baseValue: 29500,
    tier: 2,
    isClassic: true,
    imageUrl: CAR_IMAGES.miniClassic,
    colors: [{ name: 'Vermelho Tartan', hex: '#DC2626' }],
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
    id: 'bmwX5_30d',
    brand: 'BMW',
    model: 'X5 xDrive30d M-Sport',
    yearRange: [2020, 2024],
    bodyStyle: 'suv',
    baseValue: 54500,
    tier: 3,
    imageUrl: CAR_IMAGES.bmwX5,
    colors: [{ name: 'Preto Safira', hex: '#1F2937' }],
  },
  {
    id: 'alfaGiulia_qv',
    brand: 'Alfa Romeo',
    model: 'Giulia Quadrifoglio 2.9 V6',
    yearRange: [2021, 2025],
    bodyStyle: 'sedan',
    baseValue: 64000,
    tier: 3,
    imageUrl: CAR_IMAGES.alfaGiulia,
    colors: [{ name: 'Verde Montreal', hex: '#0F766E' }],
  },
  {
    id: 'porsche911_s',
    brand: 'Porsche',
    model: '911 Carrera S (992)',
    yearRange: [2020, 2025],
    bodyStyle: 'coupe',
    baseValue: 96000,
    tier: 3,
    imageUrl: CAR_IMAGES.porsche911,
    colors: [{ name: 'Amarelo Racing', hex: '#EAB308' }],
  },
  {
    id: 'mustang68_fb',
    brand: 'Ford',
    model: 'Mustang Fastback V8 Clássico',
    yearRange: [1967, 1969],
    bodyStyle: 'coupe',
    baseValue: 68500,
    tier: 3,
    isClassic: true,
    imageUrl: CAR_IMAGES.mustang68,
    colors: [{ name: 'Azul Highland', hex: '#1E3A5F' }],
  },
];

export const WARRANTY_PLANS: Record<
  WarrantyPlanId,
  {
    id: WarrantyPlanId;
    label: string;
    durationDays: number;
    buyerPriceBonus: number;
    demandMultiplier: number;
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
  { label: string; shortLabel: string; description: string; department: 'OFICINA' | 'ARMAZEM' | 'STAND' | 'GESTAO' }
> = {
  MECANICO: {
    label: 'Mecânico Geral',
    shortLabel: 'Mecânico',
    description: 'Rápido em revisões, travões, pneus, suspensão, jantes e chapa.',
    department: 'OFICINA',
  },
  ELETROMECANICO: {
    label: 'Eletromecânico',
    shortLabel: 'Eletromec.',
    description: 'Especialista em baterias, alternadores, ar condicionado e cablagens.',
    department: 'OFICINA',
  },
  ESPECIALISTA_MOTOR: {
    label: 'Especialista Motor & Turbo',
    shortLabel: 'Motor/Turbo',
    description: 'Bónus de velocidade e qualidade em embraiagens, turbos, escapes e cabeças.',
    department: 'OFICINA',
  },
  TECNICO_ECU: {
    label: 'Técnico Diagnóstico & ECU',
    shortLabel: 'ECU & Dyno',
    description: 'Mestre em centralinas, sensores e reprogramação Stage 1 & Stage 2.',
    department: 'OFICINA',
  },
  VENDEDOR: {
    label: 'Consultor de Stand',
    shortLabel: 'Vendedor',
    description: 'Acelera visitas no Stand, melhora propostas e pode fechar vendas automaticamente.',
    department: 'STAND',
  },
  GESTOR_STOCK: {
    label: 'Gestor de Armazém & Peças',
    shortLabel: 'Armazém',
    description: 'Compra automaticamente peças em falta e repõe stock mínimo com desconto de fornecedor.',
    department: 'ARMAZEM',
  },
  RECECIONISTA: {
    label: 'Chefe de Receção & Reboque',
    shortLabel: 'Receção',
    description: 'Automatiza orçamentos de clientes, despacha o Camião Reboque e gere reclamações de garantia.',
    department: 'GESTAO',
  },
  DIRETOR_STAND: {
    label: 'Diretor Comercial & Leilão',
    shortLabel: 'Dir. Stand',
    description: 'Automatiza todo o Stand: compra oportunidades no leilão, envia para restauro/tuning, anuncia e fecha vendas.',
    department: 'STAND',
  },
};

export function isMechanicRole(role: EmployeeRole): boolean {
  return (
    role === 'MECANICO' ||
    role === 'ELETROMECANICO' ||
    role === 'ESPECIALISTA_MOTOR' ||
    role === 'TECNICO_ECU'
  );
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

export const FLEET_CONTRACTS_CATALOG: Record<FleetContractId, FleetContractDefinition> = {
  taxis_lisboa: {
    id: 'taxis_lisboa',
    companyName: 'Táxis Metropolitanos',
    sector: 'Transporte Urbano',
    dailyRetainer: 340,
    completionBonus: 190,
    dispatchIntervalDays: 2,
    minBays: 2,
    minReputation: 45,
    requiredEquipment: [],
    carMaxTier: 2,
    description: 'Avença diária fixa + revisões e travões frequentes de viaturas de serviço.',
  },
  express_logistica: {
    id: 'express_logistica',
    companyName: 'Ibéria Express Entregas',
    sector: 'Logística & Estafetas',
    dailyRetainer: 560,
    completionBonus: 260,
    dispatchIntervalDays: 2,
    minBays: 3,
    minReputation: 55,
    requiredEquipment: ['diagnostico_obd'],
    carMaxTier: 2,
    description: 'Contrato empresarial com forte receita diária e reparações mecânicas regulares.',
  },
  rentacar_atlantico: {
    id: 'rentacar_atlantico',
    companyName: 'Rent-a-Car Atlântico',
    sector: 'Aluguer Automóvel',
    dailyRetainer: 840,
    completionBonus: 310,
    dispatchIntervalDays: 1,
    minBays: 4,
    minReputation: 65,
    requiredEquipment: ['maquina_pneus'],
    carMaxTier: 3,
    description: 'Alta rotação de frota turística: envia 1 viatura por dia com excelente avença fixa.',
  },
  frota_executiva: {
    id: 'frota_executiva',
    companyName: 'Executivo VIP Chauffeur',
    sector: 'Mobilidade Premium',
    dailyRetainer: 1250,
    completionBonus: 480,
    dispatchIntervalDays: 2,
    minBays: 5,
    minReputation: 76,
    requiredEquipment: ['diagnostico_obd', 'alinhamento_3d'],
    carMaxTier: 3,
    description: 'Frota de luxo (BMW, Mercedes, Audi, Porsche) com o maior pagamento diário garantido.',
  },
};

export const FLEET_CONTRACT_LIST: FleetContractDefinition[] = Object.values(FLEET_CONTRACTS_CATALOG);

export const LOAN_OFFERS: Record<LoanOfferId, LoanOffer> = {
  tesouraria: {
    id: 'tesouraria',
    name: 'Crédito Tesouraria Rápida',
    principal: 6000,
    interestRate: 0.12,
    termDays: 12,
    dailyPayment: 560,
    description: 'Liquidez imediata para comprar peças, elevadores ou contratar equipa.',
  },
  expansao: {
    id: 'expansao',
    name: 'Crédito Expansão de Pavilhão',
    principal: 18000,
    interestRate: 0.15,
    termDays: 18,
    dailyPayment: 1150,
    description: 'Financiamento ideal para abrir novas baías, reboque ou dinamómetro.',
  },
  concessionario: {
    id: 'concessionario',
    name: 'Crédito Concessionário Premium',
    principal: 40000,
    interestRate: 0.18,
    termDays: 25,
    dailyPayment: 1888,
    description: 'Capital de escala para ampliar o Stand até 12 lugares e comprar desportivos/clássicos.',
  },
};

export const LOAN_OFFER_LIST: LoanOffer[] = Object.values(LOAN_OFFERS);

export const MARKETING_CAMPAIGNS: Record<MarketingCampaignId, MarketingCampaignDefinition> = {
  redes_sociais: {
    id: 'redes_sociais',
    name: 'Campanha Redes Sociais & Anúncios',
    cost: 650,
    durationDays: 3,
    quoteBoost: 1.35,
    standDemandBoost: 1.3,
    standPriceBoost: 1.02,
    repBonusOnStart: 1,
    description: 'Aumenta o fluxo de orçamentos (+35%) e visitas ao Stand (+30%) durante 3 dias.',
  },
  radio_local: {
    id: 'radio_local',
    name: 'Rádio Regional & Outdoors',
    cost: 1450,
    durationDays: 4,
    quoteBoost: 1.55,
    standDemandBoost: 1.48,
    standPriceBoost: 1.04,
    repBonusOnStart: 3,
    description: 'Forte visibilidade local durante 4 dias com +3 Reputação imediata.',
  },
  feira_automovel: {
    id: 'feira_automovel',
    name: 'Portas Abertas & Stand VIP',
    cost: 2800,
    durationDays: 5,
    quoteBoost: 1.65,
    standDemandBoost: 1.85,
    standPriceBoost: 1.07,
    repBonusOnStart: 5,
    description: 'Evento premium de 5 dias: +85% procura no Stand e propostas +7% mais altas.',
  },
};

export const MARKETING_CAMPAIGN_LIST: MarketingCampaignDefinition[] = Object.values(MARKETING_CAMPAIGNS);

export const WORLD_EVENTS_CATALOG: Record<
  WorldEventId,
  { id: WorldEventId; title: string; description: string; effectSummary: string; durationDays: number }
> = {
  tempestade: {
    id: 'tempestade',
    title: 'Tempestade de Inverno na Região',
    description: 'Chuva intensa e piso escorregadio aumentaram drasticamente as avarias na estrada.',
    effectSummary: '+60% pedidos Oficina · +80% Urgências de Reboque',
    durationDays: 2,
  },
  promo_pecas: {
    id: 'promo_pecas',
    title: 'Semana Promocional AutoPeças Ibéria',
    description: 'O fornecedor principal lançou saldos de armazém para oficinas parceiras.',
    effectSummary: '-22% no custo de todas as peças (manuais e automáticas)',
    durationDays: 2,
  },
  feira_stand: {
    id: 'feira_stand',
    title: 'Fim-de-Semana de Feira Automóvel',
    description: 'Grande procura por seminovos, desportivos e clássicos restaurados.',
    effectSummary: '+65% visitas de compradores no Stand · Propostas +7% maiores',
    durationDays: 2,
  },
  onda_calor: {
    id: 'onda_calor',
    title: 'Onda de Calor Intensa',
    description: 'Temperaturas acima dos 38°C provocam falhas de ar condicionado e sobreaquecimento.',
    effectSummary: '+50% pedidos de Ar Condicionado, baterias e motor',
    durationDays: 2,
  },
  revista_tuning: {
    id: 'revista_tuning',
    title: 'Reportagem na Revista Motores & Tuning',
    description: 'A AutoMestre foi destacada como referência em preparação e restauro.',
    effectSummary: '+55% clientes VIP e pedidos de Tuning · +2 Reputação',
    durationDays: 2,
  },
};

export const ROADSIDE_LOCATIONS = [
  'Autoestrada A1 (Km 42)',
  'IC19 Sentido Sintra',
  'Circular Regional Externa',
  'Estrada Nacional N10',
  'Ponte Vasco da Gama (Acesso Sul)',
  'Zona Industrial Norte',
  'Avenida Marginal (Cascais)',
  'Autoestrada A2 (Área de Serviço)',
];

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
    9: 16500,
    12: 26000,
  } as Record<number, number>,
  baseRentDaily: 140,
};

export function liftRank(tier: LiftTier): number {
  if (tier === 'BASICO') return 1;
  if (tier === 'DUAS_COLUNAS') return 2;
  return 3;
}

export function getTrainingCost(currentLevel: number): number {
  return 750 + currentLevel * 650;
}
