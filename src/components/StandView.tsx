import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gavel,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ASSETS,
  EQUIPMENT_CATALOG,
  FAULTS_CATALOG,
  TUNING_UPGRADES_CATALOG,
  WARRANTY_PLANS,
} from '../data/catalog';
import {
  calculateFaultsCostAndFairPrice,
  formatEUR,
  formatTime,
  isEmployeeOnShift,
} from '../engine/simulation';
import { GameState, NavTab, TuningUpgradeId, WarrantyPlanId } from '../types/game';
import { CarPhoto } from './CarSilhouette';
import { FallbackImage } from './FallbackImage';

interface StandViewProps {
  state: GameState;
  onInspectAuctionCar: (auctionId: string) => void;
  onBuyAuctionCar: (auctionId: string) => void;
  onRefreshAuction: () => void;
  onSendStandCarToRepair: (showroomCarId: string) => void;
  onSendStandCarToTuning: (showroomCarId: string, upgradeId: TuningUpgradeId) => void;
  onUpdateStandCarListing: (
    showroomCarId: string,
    askingPrice: number,
    warrantyPlan: WarrantyPlanId
  ) => void;
  onToggleStandCarListed: (showroomCarId: string, list: boolean) => void;
  onAcceptOffer: (showroomCarId: string) => void;
  onRejectOffer: (showroomCarId: string) => void;
  onResolveWarrantyClaim: (claimId: string, action: 'OFICINA' | 'EXTERNO' | 'RECUSAR') => void;
  onNavigate: (tab: NavTab) => void;
}

type StandSubTab = 'SHOWROOM' | 'LEILAO' | 'GARANTIAS';

const TUNING_ORDER: TuningUpgradeId[] = ['JANTES', 'ESCAPE', 'KIT_AERO', 'STAGE1', 'STAGE2'];

export const StandView: React.FC<StandViewProps> = ({
  state,
  onInspectAuctionCar,
  onBuyAuctionCar,
  onRefreshAuction,
  onSendStandCarToRepair,
  onSendStandCarToTuning,
  onUpdateStandCarListing,
  onToggleStandCarListed,
  onAcceptOffer,
  onRejectOffer,
  onResolveWarrantyClaim,
  onNavigate,
}) => {
  const [subTab, setSubTab] = useState<StandSubTab>(
    state.warrantyClaims.length > 0 ? 'GARANTIAS' : 'SHOWROOM'
  );

  const hasObd = state.equipment.includes('diagnostico_obd');
  const listedCount = state.showroomCars.filter((c) => c.status === 'NO_STAND').length;
  const activeDirector = state.employees.find(
    (e) => e.role === 'DIRETOR_STAND' && isEmployeeOnShift(e, state.day, state.minuteOfDay)
  );
  const activeSalesperson = state.employees.find(
    (e) =>
      (e.role === 'VENDEDOR' || e.role === 'DIRETOR_STAND') &&
      isEmployeeOnShift(e, state.day, state.minuteOfDay)
  );

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Stand Automóvel, Leilão & Garantias
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compra viaturas avariadas no leilão, restaura-as na tua oficina, afina em dinamómetro e vende no Stand com planos de garantia.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start">
          {(
            [
              {
                id: 'SHOWROOM',
                label: `Stand (${listedCount}/${state.maxShowroomSlots})`,
              },
              {
                id: 'LEILAO',
                label: `Leilão (${state.auctionCars.length})`,
              },
              {
                id: 'GARANTIAS',
                label:
                  state.warrantyClaims.length > 0
                    ? `Garantias (${state.warrantyClaims.length}!)`
                    : `Garantias (${state.warranties.filter((w) => w.status === 'ATIVA').length})`,
              },
            ] as { id: StandSubTab; label: string }[]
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

      {/* SUBTAB 1: SHOWROOM & RESTORATION FLEET */}
      {subTab === 'SHOWROOM' && (
        <div className="space-y-5">
          {/* Showroom Capacity & Automation Bar */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>
                Capacidade do Stand:{' '}
                <strong className="font-mono text-slate-900">
                  {listedCount}/{state.maxShowroomSlots}
                </strong>{' '}
                lugares (máx. 12)
              </span>
              <span aria-hidden="true">·</span>
              {activeDirector ? (
                <span className="text-emerald-700 font-semibold">
                  Diretor de Stand ({activeDirector.name}) ativo
                </span>
              ) : activeSalesperson ? (
                <span className="text-emerald-700 font-semibold">
                  Comercial ({activeSalesperson.name}) em turno
                </span>
              ) : (
                <span className="text-slate-500">
                  Contrata um Vendedor ou Diretor de Stand para automatizar compras e vendas
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {state.maxShowroomSlots < 12 && (
                <button
                  type="button"
                  onClick={() => onNavigate('ARMAZEM')}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  Expandir Stand (até 12)
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('EQUIPA')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                Automação Stand
              </button>
            </div>
          </div>

          {state.showroomCars.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <Gavel className="w-7 h-7 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                Ainda não tens viaturas próprias para o Stand
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Visita o Leilão de Carros Avariados para comprar viaturas abaixo do valor de mercado, arranjá-las na tua oficina e vendê-las com lucro.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('LEILAO')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors cursor-pointer"
              >
                Abrir Leilão de Avariados
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {state.showroomCars.map((sc) => {
                const isAlreadyInRepairQueue = state.orders.some(
                  (o) =>
                    o.standCarId === sc.id &&
                    (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
                );
                const plan = WARRANTY_PLANS[sc.warrantyPlan];
                const suggestedPrice =
                  Math.round((sc.marketValue * plan.buyerPriceBonus) / 100) * 100;
                const totalInvested = sc.purchaseCost + sc.repairSpend;
                const projectedNet = sc.askingPrice - totalInvested;
                const minPrice = Math.max(1200, Math.round((sc.marketValue * 0.65) / 100) * 100);
                const maxPrice = Math.round((sc.marketValue * 1.45) / 100) * 100;

                return (
                  <article
                    key={sc.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    {/* Showroom Illustrated Car Portrait */}
                    <div className="relative h-48 bg-[#181E29]">
                      <CarPhoto car={sc.car} className="w-full h-full" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex items-end justify-between p-4">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-white truncate">
                            {sc.car.brand} {sc.car.model}
                          </h3>
                          <div className="text-xs text-slate-200 flex flex-wrap items-center gap-x-2">
                            <span>{sc.car.year}</span>
                            <span aria-hidden="true">·</span>
                            <span>{sc.car.km.toLocaleString('pt-PT')} km</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{sc.car.plate}</span>
                            {sc.isClassicSpecial && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-amber-300">
                                  Clássico de Coleção
                                </span>
                              </>
                            )}
                            {sc.tuningUpgrades && sc.tuningUpgrades.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#FB923C]">
                                  {sc.tuningUpgrades
                                    .map((u) => TUNING_UPGRADES_CATALOG[u].shortLabel)
                                    .join(' + ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <div className="text-[11px] text-slate-300">Estado</div>
                          <div
                            className={`text-xs font-bold ${
                              sc.status === 'NO_STAND'
                                ? 'text-emerald-300'
                                : sc.pendingFaultIds.length === 0
                                  ? 'text-white'
                                  : 'text-amber-300'
                            }`}
                          >
                            {sc.status === 'NO_STAND'
                              ? `No Stand (${sc.daysOnStand}d)`
                              : sc.pendingFaultIds.length === 0
                                ? 'Pronto a Anunciar'
                                : `${sc.pendingFaultIds.length} avaria(s)`}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">

                    {/* Active Buyer Offer Highlight */}
                    {sc.activeOffer && (
                      <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-amber-900">
                            Proposta de Comprador · {sc.activeOffer.buyerName}
                          </span>
                          <span className="font-mono text-xs text-amber-800">
                            Expira {formatTime(sc.activeOffer.expiresMinute)}
                          </span>
                        </div>
                        <p className="text-xs text-amber-900">{sc.activeOffer.message}</p>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div>
                            <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                              {formatEUR(sc.activeOffer.offeredPrice)}
                            </div>
                            <div className="text-[11px] text-slate-600 font-mono tabular-nums">
                              Lucro líquido:{' '}
                              <span
                                className={
                                  sc.activeOffer.offeredPrice - totalInvested >= 0
                                    ? 'text-emerald-700 font-bold'
                                    : 'text-red-700 font-bold'
                                }
                              >
                                {formatEUR(sc.activeOffer.offeredPrice - totalInvested)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onAcceptOffer(sc.id)}
                              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                            >
                              Aceitar & Vender
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectOffer(sc.id)}
                              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              Recusar
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Pending Faults & Repair Controls */}
                    {sc.pendingFaultIds.length > 0 ? (
                      <div className="space-y-2.5 bg-slate-50 rounded-lg p-3.5">
                        <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Avarias por Reparar</span>
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          {sc.pendingFaultIds.map((fid) => (
                            <div key={fid}>· {FAULTS_CATALOG[fid].name}</div>
                          ))}
                        </div>
                        {isAlreadyInRepairQueue ? (
                          <div className="text-xs font-semibold text-[#EA580C] pt-1">
                            Já enviado para a fila/baía da oficina.
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSendStandCarToRepair(sc.id)}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            Enviar p/ Restauro na Oficina
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5 bg-emerald-50/70 border border-emerald-200/70 rounded-lg p-3.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-emerald-800 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            Mecânica 100% restaurada (Qualidade {sc.repairQuality || 80}/100)
                          </span>
                          {isAlreadyInRepairQueue && (
                            <span className="font-semibold text-[#EA580C]">
                              Em curso na oficina (Tuning)
                            </span>
                          )}
                        </div>

                        {sc.status !== 'NO_STAND' && !isAlreadyInRepairQueue && (
                          <div className="pt-2 border-t border-emerald-200/60 space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#EA580C]" />
                              <span>Tuning & Personalização (valoriza o carro no Stand)</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {TUNING_ORDER.map((uid) => {
                                const upg = TUNING_UPGRADES_CATALOG[uid];
                                const installed = (sc.tuningUpgrades || []).includes(uid);
                                const hasEq = upg.requiredEquipment.every((eq) =>
                                  state.equipment.includes(eq)
                                );
                                const missingEqNames = upg.requiredEquipment
                                  .filter((eq) => !state.equipment.includes(eq))
                                  .map((eq) => EQUIPMENT_CATALOG[eq].name)
                                  .join(', ');

                                if (installed) {
                                  return (
                                    <span
                                      key={uid}
                                      className="px-2 py-1 text-[11px] font-semibold text-emerald-800"
                                    >
                                      ✓ {upg.shortLabel}
                                    </span>
                                  );
                                }

                                return (
                                  <button
                                    key={uid}
                                    type="button"
                                    disabled={!hasEq}
                                    onClick={() => onSendStandCarToTuning(sc.id, uid)}
                                    title={
                                      hasEq
                                        ? `${upg.label} (+${Math.round(upg.valueBonusPct * 100)}% valor de mercado)`
                                        : `Requer: ${missingEqNames}`
                                    }
                                    className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    {upg.shortLabel} (+{Math.round(upg.valueBonusPct * 100)}%)
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Cost Summary */}
                    <div className="grid grid-cols-3 gap-3 text-xs pt-1">
                      <div>
                        <div className="text-slate-500">Investido</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatEUR(totalInvested)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Valor Mercado</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatEUR(sc.marketValue)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Lucro Previsto</div>
                        <div
                          className={`font-mono font-bold tabular-nums ${
                            projectedNet >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {formatEUR(projectedNet)}
                        </div>
                      </div>
                    </div>

                    {/* Price & Warranty Plan Controls */}
                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Plano de Garantia Oferecido
                          </label>
                          <select
                            value={sc.warrantyPlan}
                            onChange={(e) =>
                              onUpdateStandCarListing(
                                sc.id,
                                sc.askingPrice,
                                e.target.value as WarrantyPlanId
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                          >
                            {(Object.keys(WARRANTY_PLANS) as WarrantyPlanId[]).map((wp) => (
                              <option key={wp} value={wp}>
                                {WARRANTY_PLANS[wp].label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-700">Preço Stand</span>
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {formatEUR(sc.askingPrice)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={minPrice}
                            max={maxPrice}
                            step={100}
                            value={sc.askingPrice}
                            onChange={(e) =>
                              onUpdateStandCarListing(
                                sc.id,
                                Number(e.target.value),
                                sc.warrantyPlan
                              )
                            }
                            aria-label={`Preço de venda do ${sc.car.brand} ${sc.car.model}`}
                            className="w-full accent-[#EA580C] cursor-pointer"
                          />
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Sugerido c/ garantia: {formatEUR(suggestedPrice)}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-500">{plan.description}</div>

                      {sc.status === 'NO_STAND' ? (
                        <button
                          type="button"
                          onClick={() => onToggleStandCarListed(sc.id, false)}
                          className="w-full py-2 px-4 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          Retirar do Stand (Voltar à Garagem)
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            isAlreadyInRepairQueue || listedCount >= state.maxShowroomSlots
                          }
                          onClick={() => onToggleStandCarListed(sc.id, true)}
                          className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                        >
                          {listedCount >= state.maxShowroomSlots
                            ? `Stand Lotado (${listedCount}/${state.maxShowroomSlots}) — Expande no Armazém`
                            : sc.pendingFaultIds.length > 0
                              ? 'Colocar no Stand (Aviso: com avarias por arranjar!)'
                              : `Colocar à Venda no Stand (${formatEUR(sc.askingPrice)})`}
                        </button>
                      )}
                    </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: DAMAGED CAR AUCTION */}
      {subTab === 'LEILAO' && (
        <div className="space-y-5">
          {/* Auction Editorial Banner */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 h-44">
            <FallbackImage
              src={ASSETS.auctionLot}
              alt="Parque de leilão de carros usados e avariados"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent flex flex-col justify-center p-6 max-w-2xl">
              <div className="font-display text-2xl font-bold text-white tracking-tight">
                Leilão Diário de Viaturas Avariadas
              </div>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                Compra barato, repara com as tuas peças e revende no teu Stand. Com a Máquina de Diagnóstico OBD-II podes inspecionar avarias ocultas antes de comprar!
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {hasObd
                ? 'Diagnóstico OBD-II ativo: podes revelar avarias ocultas gratuitamente antes de comprar.'
                : 'Dica: compra a Máquina OBD-II no Armazém para detetar avarias ocultas nos carros do leilão.'}
            </span>
            <button
              type="button"
              disabled={state.cash < 300}
              onClick={onRefreshAuction}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Novo Lote (€300)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {state.auctionCars.map((ac) => {
              const knownFaults = ac.inspectedWithObd
                ? [...ac.visibleFaultIds, ...ac.hiddenFaultIds]
                : ac.visibleFaultIds;
              const { partsCost } = calculateFaultsCostAndFairPrice(knownFaults, ac.car.tier);
              const potentialProfit = ac.estimatedRestoredValue - ac.purchasePrice - partsCost;

              return (
                <article
                  key={ac.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Auction Car Illustrated Portrait */}
                    <div className="relative h-48 bg-[#181E29]">
                      <CarPhoto car={ac.car} className="w-full h-full" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex items-end justify-between p-4">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-white truncate">
                            {ac.car.brand} {ac.car.model}
                          </h3>
                          <div className="text-xs text-slate-200">
                            {ac.car.year} · {ac.car.km.toLocaleString('pt-PT')} km · {ac.car.colorName}
                            {ac.isClassicSpecial && (
                              <span className="text-amber-300 font-semibold">
                                {' '}
                                · Clássico de Colecionador
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-3">
                          <div className="text-[11px] text-slate-300">Valor Restaurado</div>
                          <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                            ~{formatEUR(ac.estimatedRestoredValue)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">

                    {/* Faults */}
                    <div className="space-y-1.5 text-xs">
                      <div className="font-semibold text-slate-800">Avarias Detetadas:</div>
                      {ac.visibleFaultIds.map((fid) => (
                        <div key={fid} className="text-slate-600">
                          · {FAULTS_CATALOG[fid].name}
                        </div>
                      ))}

                      {ac.inspectedWithObd ? (
                        ac.hiddenFaultIds.length > 0 ? (
                          ac.hiddenFaultIds.map((fid) => (
                            <div key={fid} className="text-red-700 font-semibold">
                              · [OBD-II Oculta] {FAULTS_CATALOG[fid].name}
                            </div>
                          ))
                        ) : (
                          <div className="text-emerald-700 font-semibold">
                            · Diagnóstico OBD-II limpo: sem avarias ocultas!
                          </div>
                        )
                      ) : (
                        <div className="text-amber-700">
                          · Estado eletrónico/oculto por verificar
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-500">
                        Custo peças estimado:{' '}
                        <strong className="font-mono text-slate-800 tabular-nums">
                          {formatEUR(partsCost)}
                        </strong>
                      </span>
                      <span className="text-slate-500">
                        Margem potencial:{' '}
                        <strong className="font-mono text-emerald-700 tabular-nums">
                          +{formatEUR(potentialProfit)}
                        </strong>
                      </span>
                    </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 px-5 pb-5 pt-1">
                    {!ac.inspectedWithObd && (
                      <button
                        type="button"
                        disabled={!hasObd}
                        onClick={() => onInspectAuctionCar(ac.id)}
                        title={
                          hasObd
                            ? 'Ligar máquina OBD-II para detetar avarias ocultas'
                            : 'Compra a Máquina de Diagnóstico OBD-II no Armazém'
                        }
                        className="px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        Testar OBD-II
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={state.cash < ac.purchasePrice}
                      onClick={() => onBuyAuctionCar(ac.id)}
                      className="flex-1 py-2.5 px-4 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                    >
                      Comprar Viatura ({formatEUR(ac.purchasePrice)})
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 3: WARRANTIES & LEDGER */}
      {subTab === 'GARANTIAS' && (
        <div className="space-y-6">
          {/* Active Warranty Claims */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-700" />
              <span>Reclamações de Garantia Pendentes ({state.warrantyClaims.length})</span>
            </h2>

            {state.warrantyClaims.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500 flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Sem reclamações pendentes. Reparações de alta qualidade mantêm o risco de garantia reduzido.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {state.warrantyClaims.map((claim) => (
                  <div
                    key={claim.id}
                    className="bg-white border border-red-200 rounded-xl p-5 space-y-3.5"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {claim.car.brand} {claim.car.model} · {claim.car.plate}
                      </div>
                      <div className="text-xs text-slate-500">
                        Comprador: {claim.buyerName} · Reportado no Dia {claim.createdDay}
                      </div>
                    </div>
                    <div className="bg-red-50/70 rounded-lg p-3 text-xs space-y-1">
                      <div className="font-bold text-red-900">
                        Avaria: {FAULTS_CATALOG[claim.faultId].name}
                      </div>
                      <p className="text-red-800">{claim.reason}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onResolveWarrantyClaim(claim.id, 'OFICINA')}
                        className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                      >
                        Honrar na Oficina (+2 Rep.)
                      </button>
                      <button
                        type="button"
                        disabled={state.cash < claim.externalRepairCost}
                        onClick={() => onResolveWarrantyClaim(claim.id, 'EXTERNO')}
                        className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        Pagar Externo ({formatEUR(claim.externalRepairCost)})
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveWarrantyClaim(claim.id, 'RECUSAR')}
                        className="py-2 px-3 text-xs font-semibold rounded-lg border border-red-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        Recusar (-12 Rep.)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Warranties Ledger Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">
                Registo de Viaturas Vendidas & Garantias ({state.warranties.length})
              </h2>
            </div>
            {state.warranties.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">
                Ainda não vendeste nenhuma viatura no Stand.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4">Viatura & Comprador</th>
                      <th className="py-2.5 px-4">Plano Garantia</th>
                      <th className="py-2.5 px-4 text-right">Valor Venda</th>
                      <th className="py-2.5 px-4 text-center">Qualidade</th>
                      <th className="py-2.5 px-4 text-right">Prazo / Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.warranties.map((w) => {
                      const daysLeft = Math.max(0, w.durationDays - (state.day - w.soldDay));
                      return (
                        <tr key={w.id}>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">
                              {w.car.brand} {w.car.model}
                            </div>
                            <div className="text-slate-500">
                              {w.buyerName} · {w.car.plate}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">
                            {WARRANTY_PLANS[w.planId].label}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {formatEUR(w.soldPrice)}
                          </td>
                          <td className="py-3 px-4 text-center font-mono tabular-nums">
                            {w.repairQuality}/100
                          </td>
                          <td className="py-3 px-4 text-right font-semibold">
                            {w.status === 'EXPIRADA' || w.planId === 'SEM' ? (
                              <span className="text-slate-400">Sem cobertura ativa</span>
                            ) : w.status === 'RECUSADA' ? (
                              <span className="text-red-700">Recusada</span>
                            ) : w.status === 'RECLAMACAO_PENDENTE' ? (
                              <span className="text-red-700">Reclamação aberta</span>
                            ) : w.status === 'EM_OFICINA' ? (
                              <span className="text-amber-700">Em reparação</span>
                            ) : (
                              <span className="text-emerald-700 font-mono tabular-nums">
                                Ativa · {daysLeft}d restantes
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Financial Ledger */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Extrato Financeiro Recente</h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Saldo Atual: {formatEUR(state.cash)}
              </span>
            </div>
            {state.ledger.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">Ainda sem movimentos financeiros.</div>
            ) : (
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-4">Dia/Hora</th>
                      <th className="py-2 px-4">Categoria</th>
                      <th className="py-2 px-4">Descrição</th>
                      <th className="py-2 px-4 text-right">Montante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.ledger.slice(0, 25).map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                          D{entry.day} · {formatTime(entry.minute)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                          {entry.category}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{entry.description}</td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                            entry.type === 'RECEITA' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {entry.type === 'RECEITA' ? '+' : '-'}
                          {formatEUR(entry.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
