import React, { useState } from 'react';
import { Check, Package, Plus, Truck, Wrench } from 'lucide-react';
import {
  ASSETS,
  EQUIPMENT_LIST,
  FACILITY_UPGRADES,
  LIFT_CATALOG,
  PART_LIST,
  PARTS_CATALOG,
} from '../data/catalog';
import {
  DEFAULT_AUTO_RESTOCK,
  formatEUR,
  formatTime,
  getRequiredPartsForFaults,
  isEmployeeOnShift,
} from '../engine/simulation';
import {
  AutoRestockSettings,
  EquipmentId,
  GameState,
  LiftTier,
  NavTab,
  PartCategory,
  PartId,
} from '../types/game';
import { FallbackImage } from './FallbackImage';

interface WarehouseViewProps {
  state: GameState;
  onOrderPart: (partId: PartId, qty: number, express: boolean) => void;
  onQuickBuyMissingParts: (list: { partId: PartId; qty: number }[], express: boolean) => void;
  onUpdateAutoRestock: (patch: Partial<AutoRestockSettings>) => void;
  onBuyEquipment: (equipmentId: EquipmentId) => void;
  onUnlockBay: (bayId: string) => void;
  onUpgradeBayLift: (bayId: string, nextTier: LiftTier) => void;
  onExpandShowroom: (targetSlots: number) => void;
  onNavigate: (tab: NavTab) => void;
}

type SubTab = 'STOCK' | 'MAQUINARIA' | 'EXPANSAO';

const CATEGORY_LABELS: Record<'TODAS' | PartCategory, string> = {
  TODAS: 'Todas',
  REVISAO: 'Revisão',
  TRAVOES_SUSPENSAO: 'Travões & Susp.',
  MOTOR_TRANSMISSAO: 'Motor & Caixa',
  ELETRONICA_AVANCADA: 'Eletrónica',
  TUNING: 'Tuning & Sport',
};

export const WarehouseView: React.FC<WarehouseViewProps> = ({
  state,
  onOrderPart,
  onQuickBuyMissingParts,
  onUpdateAutoRestock,
  onBuyEquipment,
  onUnlockBay,
  onUpgradeBayLift,
  onExpandShowroom,
  onNavigate,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('STOCK');
  const [partFilter, setPartFilter] = useState<'TODAS' | PartCategory>('TODAS');
  const promoMult = state.worldEvent?.id === 'promo_pecas' ? 0.78 : 1.0;

  const stockManagers = state.employees.filter((e) => e.role === 'GESTOR_STOCK');
  const activeStockManagers = stockManagers.filter((e) =>
    isEmployeeOnShift(e, state.day, state.minuteOfDay)
  );
  const bestDiscount = stockManagers.reduce((max, e) => Math.max(max, e.skill * 3), 0);
  const restock = state.autoRestock || DEFAULT_AUTO_RESTOCK;

  // Compute parts demanded by cars currently in the Waiting List
  const waitingDemand = {} as Record<PartId, number>;
  for (const order of state.orders) {
    if (order.status === 'ESPERA' && !order.partsReserved) {
      const req = getRequiredPartsForFaults(order.faultIds);
      for (const [pid, qty] of Object.entries(req) as [PartId, number][]) {
        waitingDemand[pid] = (waitingDemand[pid] || 0) + qty;
      }
    }
  }

  const missingForWaitingList: { partId: PartId; qty: number }[] = [];
  for (const [pid, needed] of Object.entries(waitingDemand) as [PartId, number][]) {
    const have = state.partsStock[pid] || 0;
    if (have < needed) {
      missingForWaitingList.push({ partId: pid, qty: needed - have });
    }
  }

  const totalMissingStandard = Math.round(
    missingForWaitingList.reduce(
      (sum, item) => sum + PARTS_CATALOG[item.partId].unitCost * item.qty,
      0
    ) * promoMult
  );
  const totalMissingExpress = Math.round(totalMissingStandard * 1.25);

  const filteredParts =
    partFilter === 'TODAS'
      ? PART_LIST
      : PART_LIST.filter((p) => p.category === partFilter);

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation Segmented Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Armazém, Elevadores & Maquinaria
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Mantém peças em stock para evitar atrasos na lista de espera e investe em elevadores e maquinaria de mecânica avançada.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start">
          {(
            [
              { id: 'STOCK', label: 'Stock de Peças' },
              { id: 'MAQUINARIA', label: 'Elevadores & Máquinas' },
              { id: 'EXPANSAO', label: 'Expansão Pavilhão' },
            ] as { id: SubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                subTab === t.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: PARTS STOCK */}
      {subTab === 'STOCK' && (
        <div className="space-y-5">
          {/* Warehouse editorial header + missing parts alert */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 min-h-[160px]">
              <FallbackImage
                src={ASSETS.partsWarehouse}
                alt="Armazém de peças automóveis"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex flex-col justify-end p-4">
                <div className="text-white font-bold text-base">Fornecedor AutoPeças Ibéria</div>
                <div className="text-slate-200 text-xs mt-0.5">
                  Entrega normal sem portes (2h–5h) · Express (+25%) entra imediatamente em stock
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              {missingForWaitingList.length > 0 ? (
                <>
                  <div>
                    <h2 className="text-sm font-bold text-amber-900">
                      Peças em falta para carros na Lista de Espera
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      {missingForWaitingList
                        .map((m) => `${m.qty}x ${PARTS_CATALOG[m.partId].name}`)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={state.cash < totalMissingExpress}
                      onClick={() => onQuickBuyMissingParts(missingForWaitingList, true)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      Comprar Tudo Express Agora ({formatEUR(totalMissingExpress)})
                    </button>
                    <button
                      type="button"
                      disabled={state.cash < totalMissingStandard}
                      onClick={() => onQuickBuyMissingParts(missingForWaitingList, false)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      Encomenda Normal ({formatEUR(totalMissingStandard)})
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-slate-900">
                    Logística de Peças Operacional
                  </h2>
                  <p className="text-xs text-slate-600">
                    Nenhuma peça em falta para os carros atualmente em lista de espera. Mantém stock preventivo das peças de maior rotação (Óleo, Travões, Baterias, Embraiagens).
                  </p>
                </div>
              )}

              {/* In-Transit Orders */}
              {state.partOrders.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                    <Truck className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>Encomendas em Trânsito ({state.partOrders.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    {state.partOrders.map((po) => (
                      <span key={po.id} className="font-mono tabular-nums">
                        +{po.quantity} {PARTS_CATALOG[po.partId].name.split(' ')[0]} (Dia {po.arrivalDay} ·{' '}
                        {formatTime(po.arrivalMinute)})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Automatic Stock Purchasing Control Panel (Gestor de Armazém) */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Compra Automática de Peças (Gestor de Armazém)
                </h2>
                {stockManagers.length === 0 ? (
                  <p className="text-xs text-slate-600 mt-1">
                    Contrata um <strong>Gestor de Armazém & Peças</strong> na secção Equipa & Turnos para comprar peças em falta automaticamente e negociar até 15% de desconto nos fornecedores.
                  </p>
                ) : (
                  <p className="text-xs text-slate-600 mt-1">
                    Equipa de Armazém: {stockManagers.map((m) => m.name).join(', ')} ·{' '}
                    <span
                      className={
                        activeStockManagers.length > 0
                          ? 'text-emerald-700 font-semibold'
                          : 'text-amber-700 font-semibold'
                      }
                    >
                      {activeStockManagers.length > 0
                        ? `${activeStockManagers.length} em turno agora`
                        : 'Fora de turno / folga'}
                    </span>{' '}
                    · Desconto negociado: <strong className="font-mono">-{bestDiscount}%</strong>
                  </p>
                )}
              </div>

              {stockManagers.length === 0 ? (
                <button
                  type="button"
                  onClick={() => onNavigate('EQUIPA')}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Contratar Gestor de Armazém
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateAutoRestock({ enabled: !restock.enabled })}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    restock.enabled
                      ? 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Compra Automática: {restock.enabled ? 'Ativa' : 'Pausada'}
                </button>
              )}
            </div>

            {stockManagers.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Regra de Compra
                  </label>
                  <select
                    value={restock.mode}
                    onChange={(e) =>
                      onUpdateAutoRestock({
                        mode: e.target.value as AutoRestockSettings['mode'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  >
                    <option value="APENAS_ESPERA">Apenas peças em falta (Lista de Espera)</option>
                    <option value="STOCK_MINIMO">Lista de Espera + Repor Stock Mínimo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Tipo de Entrega
                  </label>
                  <select
                    value={restock.express ? 'EXPRESS' : 'NORMAL'}
                    onChange={(e) =>
                      onUpdateAutoRestock({ express: e.target.value === 'EXPRESS' })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  >
                    <option value="NORMAL">Normal (sem taxa · chega em 2h–5h)</option>
                    <option value="EXPRESS">Expressa (+25% · entra na hora)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Stock Mínimo Alvo
                  </label>
                  <select
                    disabled={restock.mode !== 'STOCK_MINIMO'}
                    value={restock.minStockTarget}
                    onChange={(e) =>
                      onUpdateAutoRestock({ minStockTarget: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  >
                    <option value={1}>1 unidade por peça</option>
                    <option value={2}>2 unidades por peça</option>
                    <option value={3}>3 unidades por peça</option>
                    <option value={4}>4 unidades por peça</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Reserva Mínima de Caixa
                  </label>
                  <select
                    value={restock.minCashReserve}
                    onChange={(e) =>
                      onUpdateAutoRestock({ minCashReserve: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  >
                    <option value={500}>Manter pelo menos €500</option>
                    <option value={1500}>Manter pelo menos €1.500</option>
                    <option value={3000}>Manter pelo menos €3.000</option>
                    <option value={5000}>Manter pelo menos €5.000</option>
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CATEGORY_LABELS) as ('TODAS' | PartCategory)[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPartFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  partFilter === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {/* Active Supplier Promotion Notice */}
          {promoMult < 1 && state.worldEvent && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{state.worldEvent.title}:</strong> {state.worldEvent.description}
              </span>
              <span className="font-mono font-bold text-emerald-800 whitespace-nowrap">
                -22% aplicado nos preços abaixo
              </span>
            </div>
          )}

          {/* Parts Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Peça & Aplicação</th>
                    <th className="py-3 px-4 text-right">Custo Fornecedor</th>
                    <th className="py-3 px-4 text-right">PVP Cliente</th>
                    <th className="py-3 px-4 text-center">Em Stock</th>
                    <th className="py-3 px-4 text-right">Encomendar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredParts.map((part) => {
                    const stock = state.partsStock[part.id] || 0;
                    const demanded = waitingDemand[part.id] || 0;
                    const effectiveUnitCost = Math.round(part.unitCost * promoMult);
                    const express1 = Math.round(effectiveUnitCost * 1.25);

                    return (
                      <tr key={part.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{part.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{part.description}</div>
                          {demanded > 0 && (
                            <div className="text-xs text-amber-700 font-semibold mt-0.5">
                              Necessário na Lista de Espera: {demanded} un.
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-800 tabular-nums whitespace-nowrap">
                          {promoMult < 1 ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="text-emerald-700 font-semibold">
                                {formatEUR(effectiveUnitCost)}
                              </span>
                              <span className="text-[10px] text-slate-400 line-through">
                                {formatEUR(part.unitCost)}
                              </span>
                            </div>
                          ) : (
                            formatEUR(effectiveUnitCost)
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-medium tabular-nums whitespace-nowrap">
                          {formatEUR(part.retailPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              stock === 0
                                ? 'text-red-700'
                                : stock < demanded
                                  ? 'text-amber-700'
                                  : 'text-slate-900'
                            }`}
                          >
                            {stock} un.
                          </span>
                          <div className="text-[11px] text-slate-400">
                            Entrega {part.deliveryHours}h
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={state.cash < effectiveUnitCost}
                              onClick={() => onOrderPart(part.id, 1, false)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              title={`Entrega normal em ${part.deliveryHours}h`}
                            >
                              +1 Normal
                            </button>
                            <button
                              type="button"
                              disabled={state.cash < effectiveUnitCost * 3}
                              onClick={() => onOrderPart(part.id, 3, false)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            >
                              +3 Pack
                            </button>
                            <button
                              type="button"
                              disabled={state.cash < express1}
                              onClick={() => onOrderPart(part.id, 1, true)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                              title="Entrada imediata em stock (+25%)"
                            >
                              +1 Express ({formatEUR(express1)})
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIFTS & MACHINERY */}
      {subTab === 'MAQUINARIA' && (
        <div className="space-y-6">
          {/* Dyno Banner */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 h-44">
            <FallbackImage
              src={ASSETS.advancedDyno}
              alt="Banco de potência e mecânica avançada"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent flex flex-col justify-center p-6 max-w-xl">
              <div className="font-display text-2xl font-bold text-white tracking-tight">
                Equipamento Profissional & Mecânica Avançada
              </div>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Compra elevadores de 2 e 4 colunas, máquina OBD-II, grua de motor e dinamómetro ECU para aceitar serviços de alta margem e valorizar os carros do teu Stand.
              </p>
            </div>
          </div>

          {/* Bay Lift Upgrades */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Elevadores das Baías Desbloqueadas
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Elevadores superiores aceleram as reparações e desbloqueiam suspensões, embraiagens, turbos e alinhamento 3D.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {state.bays
                .filter((b) => b.unlocked)
                .map((bay) => {
                  const currentLift = LIFT_CATALOG[bay.liftTier];
                  const nextTier: LiftTier | null =
                    bay.liftTier === 'BASICO'
                      ? 'DUAS_COLUNAS'
                      : bay.liftTier === 'DUAS_COLUNAS'
                        ? 'QUATRO_COLUNAS'
                        : null;
                  const nextLift = nextTier ? LIFT_CATALOG[nextTier] : null;

                  return (
                    <div
                      key={bay.id}
                      className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-500">
                          Baía {bay.index + 1} · Velocidade {Math.round(currentLift.speedBonus * 100)}%
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5">
                          {currentLift.name}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{currentLift.description}</p>
                      </div>

                      {nextTier && nextLift ? (
                        <button
                          type="button"
                          disabled={state.cash < nextLift.upgradeCost}
                          onClick={() => onUpgradeBayLift(bay.id, nextTier)}
                          className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                        >
                          Instalar {nextLift.name.split(' ')[0]} {nextLift.name.split(' ')[1]} ({formatEUR(nextLift.upgradeCost)})
                        </button>
                      ) : (
                        <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          <span>Nível máximo instalado</span>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Specialized Machinery Grid */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Maquinaria Especializada ({state.equipment.length}/{EQUIPMENT_LIST.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {EQUIPMENT_LIST.map((eq) => {
                const owned = state.equipment.includes(eq.id);
                return (
                  <div
                    key={eq.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                      owned
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500">
                        {eq.category === 'AVANCADA'
                          ? 'Mecânica Avançada'
                          : eq.category === 'DIAGNOSTICO'
                            ? 'Diagnóstico'
                            : 'Equipamento Oficina'}{' '}
                        · Manut. {formatEUR(eq.dailyUpkeep)}/dia
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{eq.name}</h3>
                      <p className="text-xs text-slate-600">{eq.description}</p>
                      <p className="text-xs font-medium text-[#EA580C] pt-1">{eq.unlocksText}</p>
                    </div>

                    {owned ? (
                      <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 pt-2 border-t border-emerald-100">
                        <Check className="w-4 h-4" />
                        <span>Instalado na Oficina</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={state.cash < eq.cost}
                        onClick={() => onBuyEquipment(eq.id)}
                        className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                      >
                        Comprar ({formatEUR(eq.cost)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: FACILITY EXPANSION */}
      {subTab === 'EXPANSAO' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Expand Workshop Bays */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Wrench className="w-5 h-5 text-[#EA580C]" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Expansão de Baías da Oficina ({state.bays.filter((b) => b.unlocked).length}/6)
                </h2>
                <p className="text-xs text-slate-500">
                  Cada nova baía permite reparar mais viaturas em simultâneo (+{formatEUR(FACILITY_UPGRADES.bayDailyUpkeep)}/dia de custos fixos).
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {state.bays.map((bay) => {
                const cost = FACILITY_UPGRADES.bayUnlockCosts[bay.index];
                const prevUnlocked = bay.index === 0 || state.bays[bay.index - 1].unlocked;
                return (
                  <div
                    key={bay.id}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Baía de Trabalho #{bay.index + 1}
                      </div>
                      <div className="text-xs text-slate-500">
                        {bay.unlocked
                          ? `Ativa · ${LIFT_CATALOG[bay.liftTier].name}`
                          : 'Espaço pronto para obras e instalação de fosso/elevador'}
                      </div>
                    </div>

                    {bay.unlocked ? (
                      <span className="text-xs font-semibold text-emerald-700">Operacional</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!prevUnlocked || state.cash < cost}
                        onClick={() => onUnlockBay(bay.id)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Desbloquear ({formatEUR(cost)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Expand Showroom Capacity */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Package className="w-5 h-5 text-[#EA580C]" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Expansão da Ala do Stand ({state.maxShowroomSlots}/12 lugares)
                </h2>
                <p className="text-xs text-slate-500">
                  Amplia o Stand até 12 viaturas em exposição simultânea (inclui zona de desportivos e clássicos de coleção).
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  slots: 2,
                  prevSlots: 0,
                  title: 'Showroom Compacto (2 Viaturas)',
                  desc: 'Espaço inicial envidraçado junto à receção.',
                  cost: 0,
                },
                {
                  slots: 4,
                  prevSlots: 2,
                  title: 'Showroom Profissional (4 Viaturas)',
                  desc: 'Duplica a exposição e atrai compradores de gama média/alta (+€70/dia).',
                  cost: FACILITY_UPGRADES.showroomUpgradeCosts[4],
                },
                {
                  slots: 6,
                  prevSlots: 4,
                  title: 'Concessionário AutoMestre (6 Viaturas)',
                  desc: 'Salão amplo com iluminação LED dedicada para seminovos e premium (+€140/dia).',
                  cost: FACILITY_UPGRADES.showroomUpgradeCosts[6],
                },
                {
                  slots: 9,
                  prevSlots: 6,
                  title: 'Mega Stand AutoMestre (9 Viaturas)',
                  desc: 'Nova galeria 3×3 com zona dedicada a tuning e clássicos restaurados (+€245/dia).',
                  cost: FACILITY_UPGRADES.showroomUpgradeCosts[9],
                },
                {
                  slots: 12,
                  prevSlots: 9,
                  title: 'Concessionário Flagship (12 Viaturas)',
                  desc: 'Capacidade máxima 3×4 em exposição permanente com rotação contínua de vendas (+€350/dia).',
                  cost: FACILITY_UPGRADES.showroomUpgradeCosts[12],
                },
              ].map((tier) => {
                const owned = state.maxShowroomSlots >= tier.slots;
                const isNext = state.maxShowroomSlots === tier.prevSlots;

                return (
                  <div
                    key={tier.slots}
                    className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{tier.title}</div>
                      <p className="text-xs text-slate-500 mt-0.5">{tier.desc}</p>
                    </div>
                    {owned ? (
                      <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        Instalado
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isNext || state.cash < tier.cost}
                        onClick={() => onExpandShowroom(tier.slots)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Expandir ({formatEUR(tier.cost)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
