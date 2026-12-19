import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  Play,
  Sparkles,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  FAULTS_CATALOG,
  LIFT_CATALOG,
  PARTS_CATALOG,
  ROLE_INFO,
  isMechanicRole,
} from '../data/catalog';
import {
  checkOrderReadiness,
  formatEUR,
  formatTime,
  isEmployeeOnShift,
} from '../engine/simulation';
import { GameState, NavTab, PartId } from '../types/game';
import { CarPhoto } from './CarSilhouette';
import { FloorSelection, WorkshopFloor } from './WorkshopFloor';

interface OficinaViewProps {
  state: GameState;
  onStartOrder: (orderId: string, preferredBayId?: string) => void;
  onAssignMechanicToBay: (bayId: string, employeeId: string | null) => void;
  onQuickBuyMissingParts: (partList: { partId: PartId; qty: number }[], express: boolean) => void;
  onToggleAutoAssign: () => void;
  onNavigate: (tab: NavTab) => void;
  onAcceptOffer: (carId: string) => void;
  onRejectOffer: (carId: string) => void;
}

export const OficinaView: React.FC<OficinaViewProps> = ({
  state,
  onStartOrder,
  onAssignMechanicToBay,
  onQuickBuyMissingParts,
  onToggleAutoAssign,
  onNavigate,
  onAcceptOffer,
  onRejectOffer,
}) => {
  const [selection, setSelection] = useState<FloorSelection>({ type: 'BAY', bayId: 'bay_1' });

  const waitingOrders = state.orders.filter((o) => o.status === 'ESPERA');
  const activeOrders = state.orders.filter((o) => o.status === 'EM_REPARACAO');
  const mechanics = state.employees.filter((e) => isMechanicRole(e.role));

  const selectedBay =
    selection?.type === 'BAY' ? state.bays.find((b) => b.id === selection.bayId) : null;
  const selectedWaiting =
    selection?.type === 'WAITING'
      ? state.orders.find((o) => o.id === selection.orderId && o.status === 'ESPERA')
      : null;
  const selectedShowroom =
    selection?.type === 'SHOWROOM'
      ? state.showroomCars.find((c) => c.id === selection.carId)
      : null;

  return (
    <div className="space-y-5">
      {/* Live World Event & Roadside Emergency Alert Strip */}
      {(state.worldEvent || state.roadsideCalls.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {state.roadsideCalls.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Truck className="w-4 h-4 text-[#EA580C] shrink-0" />
                <div className="text-xs min-w-0">
                  <div className="font-bold text-amber-950 truncate">
                    {state.roadsideCalls.length} Urgência(s) na Estrada a aguardar Reboque
                  </div>
                  <div className="text-amber-800 truncate">
                    {state.roadsideCalls[0].car.brand} {state.roadsideCalls[0].car.model} ·{' '}
                    {state.roadsideCalls[0].location}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('RECECAO')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir Reboque
              </button>
            </div>
          )}

          {state.worldEvent && (
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0" />
                <div className="text-xs min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    Evento: {state.worldEvent.title} (
                    {Math.max(1, state.worldEvent.endsDay - state.day + 1)}d)
                  </div>
                  <div className="text-slate-600 truncate">{state.worldEvent.description}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('FINANCAS')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ver Detalhes
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Floor + Contextual Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          <WorkshopFloor
            state={state}
            selection={selection}
            onSelect={setSelection}
            onGoToExpansion={() => onNavigate('ARMAZEM')}
          />

          {/* Waiting List Full Action Panel */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Lista de Espera da Oficina ({waitingOrders.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Viaturas a aguardar peças em stock, equipamento especializado ou elevador livre.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleAutoAssign}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.autoAssignBays
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Entrada Automática: {state.autoAssignBays ? 'Ativa' : 'Manual'}
              </button>
            </div>

            {waitingOrders.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Não tens carros em lista de espera.{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('RECECAO')}
                  className="text-[#EA580C] font-semibold hover:underline cursor-pointer"
                >
                  Ver pedidos na Receção
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {waitingOrders.map((order) => {
                  const readiness = checkOrderReadiness(order, state);
                  const missingList = readiness.missingParts.map((m) => ({
                    partId: m.partId,
                    qty: m.needed - m.have,
                  }));
                  const expressCost = missingList.reduce(
                    (sum, m) => sum + Math.round(PARTS_CATALOG[m.partId].unitCost * m.qty * 1.25),
                    0
                  );

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelection({ type: 'WAITING', orderId: order.id })}
                      className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <CarPhoto
                          car={order.car}
                          compact
                          className="w-20 h-14 rounded-lg border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {order.car.brand} {order.car.model} ·{' '}
                            <span className="font-mono text-xs text-slate-500">{order.car.plate}</span>
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span>
                              {order.source === 'GARANTIA'
                                ? 'Reclamação Garantia'
                                : order.source === 'STAND_RESTAURO'
                                  ? 'Restauro Stand'
                                  : order.source === 'REBOQUE'
                                    ? `Reboque · ${order.customerName}`
                                    : order.source === 'FROTA'
                                      ? `Frota · ${order.customerName}`
                                      : order.customerName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {order.faultIds.map((f) => FAULTS_CATALOG[f].name).join(' + ')}
                            </span>
                          </div>
                          <div
                            className={`text-xs font-medium mt-1 flex items-center gap-1.5 ${
                              readiness.canStart
                                ? 'text-emerald-700'
                                : readiness.missingParts.length > 0
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {readiness.canStart ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{readiness.reason}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {missingList.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickBuyMissingParts(missingList, true);
                            }}
                            disabled={state.cash < expressCost}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 disabled:opacity-45 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Comprar Peça Express ({formatEUR(expressCost)})
                          </button>
                        )}
                        {readiness.missingEquipment.length > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigate('ARMAZEM');
                            }}
                            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Comprar Maquinaria
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartOrder(order.id);
                          }}
                          disabled={!readiness.canStart}
                          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Colocar na Baía
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Contextual Inspector Panel */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Selected Element Inspector */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            {selectedBay ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Baía {selectedBay.index + 1} · {LIFT_CATALOG[selectedBay.liftTier].name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Velocidade do elevador: {Math.round(LIFT_CATALOG[selectedBay.liftTier].speedBonus * 100)}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('ARMAZEM')}
                    className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Melhorar
                  </button>
                </div>

                {/* Mechanic assignment */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mecânico Responsável pela Baía
                  </label>
                  <select
                    value={selectedBay.assignedEmployeeId || ''}
                    onChange={(e) =>
                      onAssignMechanicToBay(selectedBay.id, e.target.value || null)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 focus:border-[#EA580C]"
                  >
                    <option value="">Sem mecânico fixo (usa livre em turno)</option>
                    {mechanics.map((m) => {
                      const onShift = isEmployeeOnShift(m, state.day, state.minuteOfDay);
                      const busyElsewhere = m.assignedBayId && m.assignedBayId !== selectedBay.id;
                      return (
                        <option key={m.id} value={m.id}>
                          {m.name} · {ROLE_INFO[m.role].shortLabel} ({onShift ? 'Em turno' : 'Fora turno'})
                          {busyElsewhere ? ' [Outra baía]' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Active Repair Order in this bay */}
                {selectedBay.activeOrderId ? (
                  (() => {
                    const order = state.orders.find((o) => o.id === selectedBay.activeOrderId);
                    if (!order) return null;
                    return (
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <CarPhoto
                          car={order.car}
                          className="w-full h-36 rounded-lg border border-slate-200"
                        />
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {order.car.brand} {order.car.model}
                          </div>
                          <div className="text-xs text-slate-500">
                            {order.customerName} · {order.car.plate} · {order.car.colorName}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-600 font-medium">Progresso da reparação</span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {Math.round(order.progress)}%
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 transition-all duration-200"
                              style={{ width: `${Math.round(order.progress)}%` }}
                            />
                          </div>
                        </div>

                        <div className="text-xs text-slate-600 space-y-1">
                          <div className="font-semibold text-slate-800">Serviços em curso:</div>
                          {order.faultIds.map((fid) => (
                            <div key={fid} className="flex justify-between">
                              <span>{FAULTS_CATALOG[fid].name}</span>
                              <span className="font-mono text-slate-500">
                                {FAULTS_CATALOG[fid].workHours}h
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                          <span className="text-slate-500">Qualidade estimada</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {Math.round(order.qualityScore || 75)}/100
                          </span>
                        </div>
                        {(order.source === 'CLIENTE' ||
                          order.source === 'REBOQUE' ||
                          order.source === 'FROTA') && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Valor a faturar</span>
                            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                              {formatEUR(order.agreedPrice)}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs text-slate-500">
                      Baía livre e pronta a receber viatura.
                    </p>
                    {waitingOrders.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-semibold text-slate-800">
                          Colocar da Lista de Espera:
                        </div>
                        {waitingOrders.slice(0, 3).map((wo) => {
                          const r = checkOrderReadiness(wo, state);
                          return (
                            <button
                              key={wo.id}
                              type="button"
                              disabled={!r.canStart}
                              onClick={() => onStartOrder(wo.id, selectedBay.id)}
                              className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-[#EA580C] disabled:opacity-50 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {wo.car.brand} {wo.car.model}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">{r.reason}</div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : selectedWaiting ? (
              <div className="space-y-4">
                <CarPhoto
                  car={selectedWaiting.car}
                  className="w-full h-36 rounded-lg border border-slate-200"
                />
                <div className="pb-3 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    Viatura em Lista de Espera
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedWaiting.car.brand} {selectedWaiting.car.model} · {selectedWaiting.car.plate}
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  {selectedWaiting.faultIds.map((fid) => {
                    const f = FAULTS_CATALOG[fid];
                    return (
                      <div key={fid} className="py-1.5 border-b border-slate-100 last:border-0">
                        <div className="font-semibold text-slate-900">{f.name}</div>
                        <div className="text-slate-500 mt-0.5">
                          Elevador: {LIFT_CATALOG[f.requiredLift].name} · {f.workHours}h
                        </div>
                        {f.requiredEquipment.length > 0 && (
                          <div className="text-slate-500">
                            Máquina: {f.requiredEquipment.map((eq) => EQUIPMENT_CATALOG[eq].name).join(', ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onStartOrder(selectedWaiting.id)}
                  disabled={!checkOrderReadiness(selectedWaiting, state).canStart}
                  className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                >
                  Iniciar Reparação Agora
                </button>
              </div>
            ) : selectedShowroom ? (
              <div className="space-y-4">
                <CarPhoto
                  car={selectedShowroom.car}
                  className="w-full h-36 rounded-lg border border-slate-200"
                />
                <div className="pb-3 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    Viatura no Stand · {selectedShowroom.car.brand} {selectedShowroom.car.model}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedShowroom.car.year} · {selectedShowroom.car.km.toLocaleString('pt-PT')} km ·{' '}
                    {formatEUR(selectedShowroom.askingPrice)}
                  </p>
                </div>
                {selectedShowroom.activeOffer ? (
                  <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5">
                    <div className="text-xs font-bold text-amber-900">
                      Proposta de {selectedShowroom.activeOffer.buyerName}
                    </div>
                    <p className="text-xs text-amber-800">{selectedShowroom.activeOffer.message}</p>
                    <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatEUR(selectedShowroom.activeOffer.offeredPrice)}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onAcceptOffer(selectedShowroom.id)}
                        className="flex-1 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Vender Agora
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectOffer(selectedShowroom.id)}
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Recusar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Em exposição há {selectedShowroom.daysOnStand} dia(s). A aguardar comprador interessado.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('STAND')}
                  className="w-full py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Gerir Preço & Garantia no Stand
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Seleciona qualquer baía, viatura em espera ou carro do stand na planta ao lado.
              </p>
            )}
          </div>

          {/* Quick Operational Snapshot */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Atividade Recente</h3>
            <div className="grid grid-cols-3 gap-2 text-center pb-3 border-b border-slate-100">
              <div>
                <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  {activeOrders.length}
                </div>
                <div className="text-[11px] text-slate-500">Em Curso</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  {state.quotes.filter((q) => !q.feedback).length}
                </div>
                <div className="text-[11px] text-slate-500">Orçamentos</div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  {state.warrantyClaims.length}
                </div>
                <div className="text-[11px] text-slate-500">Garantias</div>
              </div>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {state.notifications.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className="text-xs py-1.5 border-b border-slate-100 last:border-0 flex items-start gap-2"
                >
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {formatTime(n.minute)}
                  </span>
                  <span
                    className={
                      n.tone === 'danger'
                        ? 'text-red-700 font-medium'
                        : n.tone === 'success'
                          ? 'text-emerald-800'
                          : n.tone === 'warning'
                            ? 'text-amber-800'
                            : 'text-slate-600'
                    }
                  >
                    {n.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick shortcuts */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('RECECAO')}
                className="py-2 px-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg flex flex-col items-center gap-1 transition-colors cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Receção</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ARMAZEM')}
                className="py-2 px-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg flex flex-col items-center gap-1 transition-colors cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Peças</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('EQUIPA')}
                className="py-2 px-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg flex flex-col items-center gap-1 transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Turnos</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
