import React from 'react';
import { EQUIPMENT_CATALOG, isMechanicRole } from '../data/catalog';
import { checkOrderReadiness, formatEUR, isEmployeeOnShift } from '../engine/simulation';
import { EquipmentId, GameState } from '../types/game';
import { TopDownCarSVG } from './CarSilhouette';

export type FloorSelection =
  | { type: 'BAY'; bayId: string }
  | { type: 'WAITING'; orderId: string }
  | { type: 'SHOWROOM'; carId: string }
  | null;

interface WorkshopFloorProps {
  state: GameState;
  selection: FloorSelection;
  onSelect: (sel: FloorSelection) => void;
  onGoToExpansion: () => void;
}

const EQUIP_SLOTS: { id: EquipmentId; short: string; x: number }[] = [
  { id: 'ferramentas_pro', short: 'Pneum.', x: 22 },
  { id: 'diagnostico_obd', short: 'OBD-II', x: 85 },
  { id: 'maquina_pneus', short: 'Pneus', x: 148 },
  { id: 'estacao_ac', short: 'A/C', x: 211 },
  { id: 'grua_motor', short: 'Grua 2T', x: 274 },
  { id: 'alinhamento_3d', short: 'Alinh.3D', x: 337 },
  { id: 'camiao_reboque', short: 'Reboque', x: 400 },
  { id: 'bancada_tuning', short: 'Tuning', x: 463 },
  { id: 'dinamometro_ecu', short: 'Dyno', x: 526 },
  { id: 'cabine_pintura', short: 'Pintura', x: 589 },
];

export const WorkshopFloor: React.FC<WorkshopFloorProps> = ({
  state,
  selection,
  onSelect,
  onGoToExpansion,
}) => {
  const waitingOrders = state.orders.filter((o) => o.status === 'ESPERA');
  const showroomListed = state.showroomCars.filter((c) => c.status === 'NO_STAND');
  const isMegaStand = state.maxShowroomSlots > 6;

  // Bay coordinates (2 rows x 3 columns inside left workshop hall)
  const bayCoords = [
    { x: 38, y: 78 },
    { x: 242, y: 78 },
    { x: 446, y: 78 },
    { x: 38, y: 244 },
    { x: 242, y: 244 },
    { x: 446, y: 244 },
  ];

  // Showroom display slots: 2x3 when <= 6 slots, 3x4 (12 places!) when expanded to Mega Stand
  const standSlotsCount = isMegaStand ? 12 : 6;
  const standCoords = isMegaStand
    ? Array.from({ length: 12 }, (_, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        return {
          x: 686 + col * 102,
          y: 44 + row * 110,
          w: 94,
          h: 102,
        };
      })
    : Array.from({ length: 6 }, (_, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        return {
          x: 688 + col * 150,
          y: 46 + row * 144,
          w: 138,
          h: 132,
        };
      });

  return (
    <div className="bg-[#141922] border border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 bg-[#1B222E] border-b border-slate-800/80 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white">Planta da Oficina & Mega Stand</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span>{state.bays.filter((b) => b.unlocked).length}/6 baías ativas</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span>{waitingOrders.length} em lista de espera</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span>
            {showroomListed.length}/{state.maxShowroomSlots} no Stand
          </span>
        </div>
        <span className="text-slate-400">Clica numa baía, carro em espera ou lugar do stand</span>
      </div>

      <div className="p-2 sm:p-3 overflow-x-auto">
        <svg
          viewBox="0 0 1004 500"
          className="w-full h-auto min-w-[720px] select-none"
          role="img"
          aria-label="Planta interativa da oficina mecânica e stand automóvel"
        >
          <defs>
            <pattern id="workshopGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(148, 163, 184, 0.06)"
                strokeWidth="1"
              />
            </pattern>
            <pattern id="showroomTile" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="rgba(226, 232, 240, 0.08)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          {/* Workshop Epoxy Floor */}
          <rect x="8" y="8" width="656" height="484" rx="8" fill="#19202B" stroke="#2D3748" strokeWidth="1.5" />
          <rect x="8" y="8" width="656" height="484" rx="8" fill="url(#workshopGrid)" />

          {/* Expanded Showroom Polished Floor (Right Wing — 322px wide!) */}
          <rect x="674" y="8" width="322" height="484" rx="8" fill="#212938" stroke="#3B475C" strokeWidth="1.5" />
          <rect x="674" y="8" width="322" height="484" rx="8" fill="url(#showroomTile)" />

          {/* Glass Partition Mullions */}
          <line x1="669" y1="22" x2="669" y2="478" stroke="#60A5FA" strokeOpacity="0.35" strokeWidth="3" />
          {[70, 160, 250, 340, 430].map((my) => (
            <rect key={my} x="666" y={my} width="6" height="6" fill="#94A3B8" opacity="0.6" />
          ))}

          {/* Section Labels */}
          <text x="22" y="28" fill="#94A3B8" fontSize="11" fontWeight="600" letterSpacing="0.04em">
            MAQUINARIA & EQUIPAMENTOS ({state.equipment.length}/10)
          </text>
          <text x="688" y="28" fill="#CBD5E1" fontSize="11" fontWeight="600" letterSpacing="0.04em">
            ALA DO STAND ({showroomListed.length}/{state.maxShowroomSlots} lugares)
          </text>

          {/* Top Machinery Bench Strip (10 items) */}
          {EQUIP_SLOTS.map((slot) => {
            const owned = state.equipment.includes(slot.id);
            const def = EQUIPMENT_CATALOG[slot.id];
            return (
              <g key={slot.id} onClick={onGoToExpansion} className="cursor-pointer">
                <title>{owned ? `${def.name} (Instalada)` : `${def.name} (Por comprar)`}</title>
                <rect
                  x={slot.x}
                  y={36}
                  width={59}
                  height={26}
                  rx={4}
                  fill={owned ? '#263244' : '#151B24'}
                  stroke={owned ? '#EA580C' : '#334155'}
                  strokeWidth={owned ? 1.3 : 1}
                  strokeDasharray={owned ? undefined : '3 2'}
                />
                <text
                  x={slot.x + 29.5}
                  y={52}
                  textAnchor="middle"
                  fill={owned ? '#F8FAFC' : '#64748B'}
                  fontSize="8.8"
                  fontWeight={owned ? '600' : '500'}
                >
                  {slot.short}
                </text>
              </g>
            );
          })}

          {/* 6 Repair Bays */}
          {state.bays.map((bay, i) => {
            const pos = bayCoords[i];
            const isSelected = selection?.type === 'BAY' && selection.bayId === bay.id;
            const order = bay.activeOrderId
              ? state.orders.find((o) => o.id === bay.activeOrderId)
              : null;
            const assignedEmp = bay.assignedEmployeeId
              ? state.employees.find((e) => e.id === bay.assignedEmployeeId)
              : null;
            const empOnShift = assignedEmp
              ? isEmployeeOnShift(assignedEmp, state.day, state.minuteOfDay)
              : false;
            const backupOnShift =
              !empOnShift &&
              state.employees.some(
                (e) =>
                  isMechanicRole(e.role) &&
                  !e.assignedBayId &&
                  isEmployeeOnShift(e, state.day, state.minuteOfDay)
              );
            const isActivelyWorking = Boolean(order && (empOnShift || backupOnShift));

            if (!bay.unlocked) {
              return (
                <g key={bay.id} onClick={onGoToExpansion} className="cursor-pointer group">
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={184}
                    height={148}
                    rx={6}
                    fill="#141A23"
                    stroke="#334155"
                    strokeWidth="1.2"
                    strokeDasharray="5 4"
                  />
                  <text x={pos.x + 92} y={pos.y + 68} textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="600">
                    Baía {i + 1} Bloqueada
                  </text>
                  <text x={pos.x + 92} y={pos.y + 88} textAnchor="middle" fill="#EA580C" fontSize="10.5" fontWeight="600">
                    + Expandir no Armazém
                  </text>
                </g>
              );
            }

            return (
              <g key={bay.id} onClick={() => onSelect({ type: 'BAY', bayId: bay.id })} className="cursor-pointer">
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={184}
                  height={148}
                  rx={6}
                  fill={isSelected ? '#232D3F' : '#1E2634'}
                  stroke={isSelected ? '#EA580C' : order ? '#475569' : '#2D3849'}
                  strokeWidth={isSelected ? 2.2 : 1.3}
                />

                <path
                  d={`M ${pos.x + 8} ${pos.y + 26} L ${pos.x + 8} ${pos.y + 12} L ${pos.x + 24} ${pos.y + 12}`}
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <path
                  d={`M ${pos.x + 176} ${pos.y + 26} L ${pos.x + 176} ${pos.y + 12} L ${pos.x + 160} ${pos.y + 12}`}
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />

                {bay.liftTier === 'BASICO' && (
                  <rect x={pos.x + 68} y={pos.y + 40} width={48} height={74} rx={3} fill="#141922" stroke="#334155" strokeWidth="1" />
                )}
                {bay.liftTier === 'DUAS_COLUNAS' && (
                  <g>
                    <rect x={pos.x + 44} y={pos.y + 66} width={9} height={24} rx={2} fill="#EA580C" />
                    <rect x={pos.x + 131} y={pos.y + 66} width={9} height={24} rx={2} fill="#EA580C" />
                    <line x1={pos.x + 53} y1={pos.y + 72} x2={pos.x + 74} y2={pos.y + 56} stroke="#94A3B8" strokeWidth="2.2" />
                    <line x1={pos.x + 53} y1={pos.y + 84} x2={pos.x + 74} y2={pos.y + 100} stroke="#94A3B8" strokeWidth="2.2" />
                    <line x1={pos.x + 131} y1={pos.y + 72} x2={pos.x + 110} y2={pos.y + 56} stroke="#94A3B8" strokeWidth="2.2" />
                    <line x1={pos.x + 131} y1={pos.y + 84} x2={pos.x + 110} y2={pos.y + 100} stroke="#94A3B8" strokeWidth="2.2" />
                  </g>
                )}
                {bay.liftTier === 'QUATRO_COLUNAS' && (
                  <g>
                    <rect x={pos.x + 58} y={pos.y + 34} width={14} height={86} rx={2} fill="#334155" stroke="#64748B" strokeWidth="1" />
                    <rect x={pos.x + 112} y={pos.y + 34} width={14} height={86} rx={2} fill="#334155" stroke="#64748B" strokeWidth="1" />
                    <rect x={pos.x + 52} y={pos.y + 34} width={7} height={9} rx={1} fill="#3B82F6" />
                    <rect x={pos.x + 125} y={pos.y + 34} width={7} height={9} rx={1} fill="#3B82F6" />
                    <rect x={pos.x + 52} y={pos.y + 111} width={7} height={9} rx={1} fill="#3B82F6" />
                    <rect x={pos.x + 125} y={pos.y + 111} width={7} height={9} rx={1} fill="#3B82F6" />
                  </g>
                )}

                <text x={pos.x + 16} y={pos.y + 22} fill="#E2E8F0" fontSize="10.5" fontWeight="700">
                  BAÍA {i + 1}
                </text>
                <text x={pos.x + 168} y={pos.y + 22} textAnchor="end" fill="#94A3B8" fontSize="9.5">
                  {bay.liftTier === 'QUATRO_COLUNAS'
                    ? 'Elev. 4 Col.'
                    : bay.liftTier === 'DUAS_COLUNAS'
                      ? 'Elev. 2 Col.'
                      : 'Fosso Básico'}
                </text>

                {order ? (
                  <g>
                    <TopDownCarSVG
                      colorHex={order.car.colorHex}
                      bodyStyle={order.car.bodyStyle}
                      x={pos.x + 92}
                      y={pos.y + 76}
                      scale={0.76}
                    />
                    {isActivelyWorking ? (
                      <g className="animate-work-spark" style={{ transformOrigin: `${pos.x + 136}px ${pos.y + 56}px` }}>
                        <circle cx={pos.x + 136} cy={pos.y + 56} r={9} fill="#EA580C" fillOpacity="0.22" />
                        <circle cx={pos.x + 136} cy={pos.y + 56} r={4} fill="#FB923C" />
                      </g>
                    ) : (
                      <g>
                        <rect x={pos.x + 12} y={pos.y + 32} width={160} height={16} rx={3} fill="#78350F" fillOpacity="0.9" />
                        <text x={pos.x + 92} y={pos.y + 43} textAnchor="middle" fill="#FEF3C7" fontSize="8.8" fontWeight="600">
                          Pausado · Mecânico fora de turno
                        </text>
                      </g>
                    )}

                    <rect x={pos.x + 12} y={pos.y + 124} width={160} height={6} rx={3} fill="#0F172A" />
                    <rect
                      x={pos.x + 12}
                      y={pos.y + 124}
                      width={Math.max(4, (160 * order.progress) / 100)}
                      height={6}
                      rx={3}
                      fill={
                        order.source === 'GARANTIA'
                          ? '#F59E0B'
                          : order.source === 'REBOQUE'
                            ? '#38BDF8'
                            : '#10B981'
                      }
                    />
                    <text x={pos.x + 12} y={pos.y + 141} fill="#CBD5E1" fontSize="9.2" fontWeight="600">
                      {order.car.brand} {order.car.model.split(' ')[0]}
                    </text>
                    <text x={pos.x + 172} y={pos.y + 141} textAnchor="end" fill="#F8FAFC" fontSize="9.2" fontWeight="700">
                      {Math.round(order.progress)}%
                    </text>
                  </g>
                ) : (
                  <g>
                    <text x={pos.x + 92} y={pos.y + 82} textAnchor="middle" fill="#64748B" fontSize="10.5" fontWeight="600">
                      Livre
                    </text>
                    <text x={pos.x + 92} y={pos.y + 138} textAnchor="middle" fill="#94A3B8" fontSize="9">
                      {assignedEmp
                        ? `${assignedEmp.name.split(' ')[0]} (${empOnShift ? 'Em turno' : 'Fora turno'})`
                        : 'Sem mecânico atribuído'}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Waiting Park Strip */}
          <rect x="24" y="406" width="624" height="74" rx="6" fill="#141922" stroke="#2B3547" strokeWidth="1.2" />
          <text x="36" y="423" fill="#94A3B8" fontSize="10" fontWeight="600">
            LISTA DE ESPERA ({waitingOrders.length})
          </text>

          {waitingOrders.length === 0 ? (
            <text x="336" y="454" textAnchor="middle" fill="#64748B" fontSize="11">
              Parque de espera vazio — aceita orçamentos na Receção, reboques ou carros do Leilão.
            </text>
          ) : (
            waitingOrders.slice(0, 5).map((wo, idx) => {
              const wx = 34 + idx * 122;
              const readiness = checkOrderReadiness(wo, state);
              const isSelected = selection?.type === 'WAITING' && selection.orderId === wo.id;
              const statusColor = readiness.canStart
                ? '#10B981'
                : readiness.missingParts.length > 0
                  ? '#F59E0B'
                  : '#EF4444';
              const statusShort = readiness.canStart
                ? 'Pronto'
                : readiness.missingParts.length > 0
                  ? 'Falta Peça'
                  : readiness.missingEquipment.length > 0
                    ? 'Falta Máq.'
                    : 'Sem Baía';
              const srcShort =
                wo.source === 'GARANTIA'
                  ? 'Garant.'
                  : wo.source === 'REBOQUE'
                    ? 'Reboque'
                    : wo.source === 'FROTA'
                      ? 'Frota'
                      : wo.source === 'STAND_RESTAURO'
                        ? 'Stand'
                        : 'Cliente';

              return (
                <g key={wo.id} onClick={() => onSelect({ type: 'WAITING', orderId: wo.id })} className="cursor-pointer">
                  <rect
                    x={wx}
                    y={430}
                    width={114}
                    height={42}
                    rx={4}
                    fill={isSelected ? '#273247' : '#1C2432'}
                    stroke={isSelected ? '#EA580C' : '#334155'}
                    strokeWidth={isSelected ? 1.8 : 1}
                  />
                  <rect x={wx + 7} y={438} width={10} height={10} rx={2} fill={wo.car.colorHex} stroke="#0F172A" />
                  <text x={wx + 22} y={446} fill="#F1F5F9" fontSize="9.5" fontWeight="600">
                    {wo.car.brand.slice(0, 10)}
                  </text>
                  <text x={wx + 8} y={463} fill={statusColor} fontSize="8.8" fontWeight="600">
                    {statusShort}
                  </text>
                  <text x={wx + 106} y={463} textAnchor="end" fill="#94A3B8" fontSize="8.2">
                    {srcShort}
                  </text>
                </g>
              );
            })
          )}

          {/* Showroom Display Spots (Right Wing — 6 or 12 slots!) */}
          {standCoords.slice(0, standSlotsCount).map((pos, idx) => {
            const isUnlocked = idx < state.maxShowroomSlots;
            const car = showroomListed[idx];
            const isSelected = Boolean(car && selection?.type === 'SHOWROOM' && selection.carId === car.id);
            const cx = pos.x + pos.w / 2;

            if (!isUnlocked) {
              return (
                <g key={idx} onClick={onGoToExpansion} className="cursor-pointer">
                  <rect
                    x={pos.x}
                    y={pos.y}
                    width={pos.w}
                    height={pos.h}
                    rx={6}
                    fill="#181F2C"
                    stroke="#334155"
                    strokeDasharray="4 3"
                    strokeWidth="1"
                  />
                  <text x={cx} y={pos.y + pos.h / 2 - 4} textAnchor="middle" fill="#64748B" fontSize="9.5" fontWeight="600">
                    Stand #{idx + 1}
                  </text>
                  <text x={cx} y={pos.y + pos.h / 2 + 12} textAnchor="middle" fill="#EA580C" fontSize="9">
                    + Expandir
                  </text>
                </g>
              );
            }

            return (
              <g
                key={idx}
                onClick={() => car && onSelect({ type: 'SHOWROOM', carId: car.id })}
                className={car ? 'cursor-pointer' : undefined}
              >
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={pos.w}
                  height={pos.h}
                  rx={6}
                  fill={isSelected ? '#2B364B' : '#1E2736'}
                  stroke={isSelected ? '#EA580C' : car?.activeOffer ? '#F59E0B' : '#3B475C'}
                  strokeWidth={isSelected || car?.activeOffer ? 1.8 : 1}
                />
                {car ? (
                  <g>
                    <TopDownCarSVG
                      colorHex={car.car.colorHex}
                      bodyStyle={car.car.bodyStyle}
                      x={cx}
                      y={pos.y + (isMegaStand ? 36 : 48)}
                      scale={isMegaStand ? 0.48 : 0.64}
                      rotate={-10}
                    />
                    <text x={cx} y={pos.y + pos.h - 21} textAnchor="middle" fill="#F8FAFC" fontSize={isMegaStand ? '8.8' : '9.8'} fontWeight="700">
                      {formatEUR(car.askingPrice)}
                    </text>
                    <text
                      x={cx}
                      y={pos.y + pos.h - 9}
                      textAnchor="middle"
                      fill={car.activeOffer ? '#FBBF24' : '#94A3B8'}
                      fontSize="8.2"
                      fontWeight="600"
                    >
                      {car.activeOffer ? 'Proposta!' : car.car.brand.slice(0, 11)}
                    </text>
                  </g>
                ) : (
                  <text x={cx} y={pos.y + pos.h / 2 + 3} textAnchor="middle" fill="#64748B" fontSize="9.2">
                    Lugar Livre
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
