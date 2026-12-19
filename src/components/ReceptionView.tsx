import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  FAULTS_CATALOG,
  LIFT_CATALOG,
  PARTS_CATALOG,
  liftRank,
} from '../data/catalog';
import {
  calculateQuoteAcceptanceChance,
  formatEUR,
  formatTime,
  getRequiredEquipmentForFaults,
  getRequiredLiftForFaults,
  hasAllPartsInStock,
  isEmployeeOnShift,
} from '../engine/simulation';
import { GameState, NavTab } from '../types/game';
import { CarPhoto } from './CarSilhouette';

interface ReceptionViewProps {
  state: GameState;
  onUpdateQuotePrice: (quoteId: string, price: number) => void;
  onSubmitQuote: (quoteId: string) => void;
  onDeclineQuote: (quoteId: string) => void;
  onDismissQuoteFeedback: (quoteId: string) => void;
  onDispatchTow: (callId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export const ReceptionView: React.FC<ReceptionViewProps> = ({
  state,
  onUpdateQuotePrice,
  onSubmitQuote,
  onDeclineQuote,
  onDismissQuoteFeedback,
  onDispatchTow,
  onNavigate,
}) => {
  const bestLift = state.bays
    .filter((b) => b.unlocked)
    .reduce(
      (best, b) => (liftRank(b.liftTier) > liftRank(best) ? b.liftTier : best),
      state.bays[0].liftTier
    );

  const pendingQuotes = state.quotes.filter((q) => !q.feedback);
  const answeredQuotes = state.quotes.filter((q) => Boolean(q.feedback));
  const hasTowTruck = state.equipment.includes('camiao_reboque');
  const activeReceptionist = state.employees.find(
    (e) => e.role === 'RECECIONISTA' && isEmployeeOnShift(e, state.day, state.minuteOfDay)
  );

  return (
    <div className="space-y-6">
      {/* Warranty Claims Alert Strip */}
      {state.warrantyClaims.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-red-900">
                Tens {state.warrantyClaims.length} reclamação(ões) de garantia pendente(s)
              </h2>
              <p className="text-xs text-red-800 mt-0.5">
                Compradores do teu Stand reportaram avarias cobertas. Decide se honras na oficina, pagas fora ou recusas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('STAND')}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-700 text-white hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Resolver Garantias
          </button>
        </div>
      )}

      {/* Header Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Receção, Orçamentos & Reboque 24h
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Atende pedidos de orçamento e urgências na estrada. Com um Chefe de Receção, podes automatizar este balcão.
          </p>
        </div>
        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
          <span>
            Aceites hoje:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {state.todayStats.quotesAccepted}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Reboques:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {state.totalTowsCompleted || 0}
            </strong>
          </span>
          {activeReceptionist && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-semibold">
                Receção Auto: {activeReceptionist.name}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Roadside Tow Truck Emergencies Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#EA580C]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Serviço de Reboque & Urgências na Estrada ({state.roadsideCalls?.length || 0})
              </h2>
              <p className="text-xs text-slate-500">
                {hasTowTruck
                  ? 'Camião Reboque operacional: aceita chamadas antes de expirarem para receber taxa de reboque imediata + reparação VIP (+35%).'
                  : 'Compra o Camião Reboque 24h no Armazém para desbloquear resgates de urgência na estrada.'}
              </p>
            </div>
          </div>
          {!hasTowTruck && (
            <button
              type="button"
              onClick={() => onNavigate('ARMAZEM')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              Comprar Reboque (€4.900)
            </button>
          )}
        </div>

        {hasTowTruck && (
          (state.roadsideCalls || []).length === 0 ? (
            <div className="text-xs text-slate-500 py-2">
              Linha de emergência livre. Novas chamadas de assistência surgem durante o dia (ainda mais frequentes em dias de Tempestade).
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {state.roadsideCalls.map((call) => (
                <div
                  key={call.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <CarPhoto
                      car={call.car}
                      compact
                      className="w-24 h-16 rounded-lg border border-amber-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {call.car.brand} {call.car.model}
                        </span>
                        <span className="font-mono text-xs font-bold text-red-700 whitespace-nowrap tabular-nums">
                          Até {formatTime(call.expiresAtMinute)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                        <span className="truncate">
                          {call.location} ({call.distanceKm} km) · {call.customerName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 font-medium mt-1">
                        Avaria: {call.faultIds.map((fid) => FAULTS_CATALOG[fid].name).join(' + ')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-amber-200/70">
                    <div className="text-xs font-mono tabular-nums text-slate-700">
                      Reboque: <strong className="text-emerald-700">+{formatEUR(call.towFee)}</strong> · Reparação:{' '}
                      <strong className="text-slate-900">{formatEUR(call.repairReward)}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDispatchTow(call.id)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Enviar Reboque Agora
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </section>

      {/* Recent Feedback Responses */}
      {answeredQuotes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {answeredQuotes.map((q) => (
            <div
              key={q.id}
              className={`rounded-xl border p-4 flex items-start justify-between gap-3 ${
                q.feedback?.accepted
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {q.feedback?.accepted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {q.customerName} · {q.car.brand} {q.car.model}
                  </div>
                  <p className="text-xs text-slate-700 mt-0.5">{q.feedback?.message}</p>
                  <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                    Orçamento apresentado: {formatEUR(q.quotedPrice)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismissQuoteFeedback(q.id)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 whitespace-nowrap cursor-pointer"
              >
                Fechar
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Pending Customer Quote Cards */}
      {pendingQuotes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Clock className="w-7 h-7 text-slate-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">
            Sem clientes na fila neste momento
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Novos pedidos de orçamento chegam automaticamente durante o dia. Lançar campanhas de marketing em Finanças & Frotas atrai mais clientes!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {pendingQuotes.map((quote) => {
            const partsCheck = hasAllPartsInStock(quote.faultIds, state.partsStock);
            const reqEquip = getRequiredEquipmentForFaults(quote.faultIds);
            const missingEquip = reqEquip.filter((eq) => !state.equipment.includes(eq));
            const reqLift = getRequiredLiftForFaults(quote.faultIds);
            const hasLift = liftRank(bestLift) >= liftRank(reqLift);

            const chance = Math.round(
              calculateQuoteAcceptanceChance(quote, state.reputation) * 100
            );
            const estimatedProfit = quote.quotedPrice - quote.partsCost;
            const minSlider = Math.max(50, Math.round((quote.fairPrice * 0.65) / 10) * 10);
            const maxSlider = Math.round((quote.fairPrice * 1.65) / 10) * 10;

            return (
              <article
                key={quote.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-[#181E29]">
                    <CarPhoto car={quote.car} className="w-full h-full" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end justify-between p-4">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-white truncate">
                          {quote.car.brand} {quote.car.model}
                        </h3>
                        <div className="text-xs text-slate-200 flex flex-wrap items-center gap-x-2">
                          <span>{quote.customerName}</span>
                          {quote.isVip && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#FB923C]">Cliente VIP</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{quote.car.year}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{quote.car.plate}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <div className="text-[11px] text-slate-300">Expira às</div>
                        <div className="font-mono text-xs font-semibold text-white tabular-nums">
                          {formatTime(quote.expiresAtMinute)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-700">
                        Avarias & Serviços Solicitados
                      </div>
                      {quote.faultIds.map((fid) => {
                        const f = FAULTS_CATALOG[fid];
                        return (
                          <div
                            key={fid}
                            className="flex items-start justify-between gap-3 text-xs bg-slate-50 rounded-lg px-3 py-2"
                          >
                            <div>
                              <div className="font-semibold text-slate-900">{f.name}</div>
                              <div className="text-slate-500 mt-0.5">
                                {f.complexity === 'AVANCADA'
                                  ? 'Mecânica Avançada'
                                  : f.complexity === 'INTERMEDIA'
                                    ? 'Mecânica Intermédia'
                                    : 'Manutenção Básica'}{' '}
                                · {f.workHours}h · {LIFT_CATALOG[f.requiredLift].name}
                              </div>
                            </div>
                            <div className="text-right shrink-0 text-slate-600">
                              {f.requiredParts.length > 0
                                ? f.requiredParts
                                    .map(
                                      (p) =>
                                        `${p.qty}x ${PARTS_CATALOG[p.partId].name.split(' ')[0]}`
                                    )
                                    .join(', ')
                                : 'Sem peças'}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {partsCheck.ok ? (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Todas as peças necessárias estão disponíveis em stock.</span>
                        </div>
                      ) : (
                        <div className="flex items-start gap-1.5 text-amber-800 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Sem stock de{' '}
                            {partsCheck.missing.map((m) => PARTS_CATALOG[m.partId].name).join(', ')} — se aceite, entra em Lista de Espera.
                          </span>
                        </div>
                      )}

                      {missingEquip.length > 0 && (
                        <div className="flex items-start gap-1.5 text-red-700 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Falta equipamento:{' '}
                            {missingEquip.map((eq) => EQUIPMENT_CATALOG[eq].name).join(', ')}.
                          </span>
                        </div>
                      )}

                      {!hasLift && (
                        <div className="flex items-start gap-1.5 text-red-700 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Nenhuma baía possui {LIFT_CATALOG[reqLift].name}.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-500">Preço do Orçamento</span>
                          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                            {formatEUR(quote.quotedPrice)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Prob. Aceitação</div>
                          <div
                            className={`font-mono text-lg font-bold tabular-nums ${
                              chance >= 70
                                ? 'text-emerald-700'
                                : chance >= 40
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {chance}%
                          </div>
                        </div>
                      </div>

                      <input
                        type="range"
                        min={minSlider}
                        max={maxSlider}
                        step={10}
                        value={quote.quotedPrice}
                        onChange={(e) => onUpdateQuotePrice(quote.id, Number(e.target.value))}
                        aria-label={`Definir valor do orçamento para ${quote.customerName}`}
                        className="w-full accent-[#EA580C] cursor-pointer"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          {[
                            { label: '-10%', mult: 0.9 },
                            { label: 'Justo', mult: 1.0 },
                            { label: '+15%', mult: 1.15 },
                            { label: '+30%', mult: 1.3 },
                          ].map((preset) => {
                            const target = Math.round((quote.fairPrice * preset.mult) / 10) * 10;
                            const active = Math.abs(quote.quotedPrice - target) <= 10;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => onUpdateQuotePrice(quote.id, target)}
                                className={`px-2.5 py-1 rounded-md font-medium border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          Peças: {formatEUR(quote.partsCost)} · Margem:{' '}
                          <span
                            className={
                              estimatedProfit >= 0
                                ? 'text-emerald-700 font-semibold'
                                : 'text-red-700 font-semibold'
                            }
                          >
                            {formatEUR(estimatedProfit)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => onSubmitQuote(quote.id)}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors cursor-pointer"
                  >
                    Enviar Orçamento ({formatEUR(quote.quotedPrice)})
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineQuote(quote.id)}
                    className="py-2.5 px-4 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Recusar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
