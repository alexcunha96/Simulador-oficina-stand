import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Landmark,
  Megaphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  FLEET_CONTRACT_LIST,
  LOAN_OFFER_LIST,
  MARKETING_CAMPAIGN_LIST,
  MARKETING_CAMPAIGNS,
} from '../data/catalog';
import { calculateDailyUpkeep, formatEUR } from '../engine/simulation';
import {
  FleetContractId,
  GameState,
  LoanOfferId,
  MarketingCampaignId,
} from '../types/game';

interface FinancasViewProps {
  state: GameState;
  onSignFleetContract: (contractId: FleetContractId) => void;
  onCancelFleetContract: (contractId: FleetContractId) => void;
  onTakeLoan: (offerId: LoanOfferId) => void;
  onPayOffLoan: (loanId: string) => void;
  onStartMarketing: (campaignId: MarketingCampaignId) => void;
}

type FinanceSubTab = 'RESUMO' | 'FROTAS' | 'BANCO' | 'MARKETING';

export const FinancasView: React.FC<FinancasViewProps> = ({
  state,
  onSignFleetContract,
  onCancelFleetContract,
  onTakeLoan,
  onPayOffLoan,
  onStartMarketing,
}) => {
  const [subTab, setSubTab] = useState<FinanceSubTab>('RESUMO');

  const upkeep = calculateDailyUpkeep(state);
  const unlockedBaysCount = state.bays.filter((b) => b.unlocked).length;
  const totalDebt = state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0);
  const history = state.dailyHistory || [];

  // Build SVG financial evolution chart metrics
  const maxBarValue = Math.max(
    1000,
    ...history.map((h) => Math.max(h.revenue, h.expenses)),
    Math.max(state.todayStats.revenue, state.todayStats.expenses)
  );
  const chartPoints = [
    ...history,
    {
      day: state.day,
      revenue: state.todayStats.revenue,
      expenses: state.todayStats.expenses,
      net: state.todayStats.revenue - state.todayStats.expenses,
      endingCash: state.cash,
      repairs: state.todayStats.repairsCompleted,
      carsSold: state.todayStats.carsSold,
    },
  ].slice(-12);

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Finanças, Frotas & Marketing
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Analisa a evolução de lucros, assina contratos de manutenção de frotas, gere crédito bancário e lança campanhas publicitárias.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'RESUMO', label: 'Gráficos & Balanço' },
              { id: 'FROTAS', label: `Frotas (${state.fleetContracts.length})` },
              { id: 'BANCO', label: `Banco (${state.activeLoans.length})` },
              { id: 'MARKETING', label: 'Marketing & Eventos' },
            ] as { id: FinanceSubTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Saldo Atual</div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              state.cash < 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {formatEUR(state.cash)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
            Lucro acumulado: {formatEUR(state.totalProfit)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Receita Fixa Frotas</div>
          <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            +{formatEUR(upkeep.fleetRetainers)}/dia
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {state.fleetContracts.length} contrato(s) empresarial(ais)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Custos Fixos Diários</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            -{formatEUR(upkeep.total)}/dia
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
            Salários {formatEUR(upkeep.dailyWages)} · Créd. {formatEUR(upkeep.loanPayments)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Dívida Bancária</div>
          <div
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              totalDebt > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {formatEUR(totalDebt)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {state.activeLoans.length}/2 empréstimos ativos
          </div>
        </div>
      </div>

      {/* TAB 1: CHARTS & BREAKDOWN */}
      {subTab === 'RESUMO' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#EA580C]" />
                  <span>Receitas vs Despesas por Dia</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Evolução dos últimos {chartPoints.length} dia(s) de operação (inclui o dia atual em curso).
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-emerald-600 inline-block" />
                  Receitas
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-slate-800 inline-block" />
                  Despesas
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[540px]">
                <svg
                  viewBox="0 0 720 230"
                  className="w-full h-56"
                  role="img"
                  aria-label="Gráfico de receitas e despesas diárias"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = 190 - frac * 165;
                    const val = Math.round(maxBarValue * frac);
                    return (
                      <g key={frac}>
                        <line
                          x1={56}
                          y1={y}
                          x2={704}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={frac === 0 ? undefined : '3 3'}
                        />
                        <text
                          x={50}
                          y={y + 4}
                          textAnchor="end"
                          fill="#64748B"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        </text>
                      </g>
                    );
                  })}

                  {chartPoints.map((pt, i) => {
                    const slotW = (704 - 64) / Math.max(1, chartPoints.length);
                    const centerX = 64 + i * slotW + slotW / 2;
                    const barW = Math.min(20, slotW * 0.32);
                    const revH = Math.max(2, (pt.revenue / maxBarValue) * 165);
                    const expH = Math.max(2, (pt.expenses / maxBarValue) * 165);

                    return (
                      <g key={pt.day}>
                        <title>
                          {`Dia ${pt.day}: Receita ${formatEUR(pt.revenue)} · Despesa ${formatEUR(pt.expenses)} · Lucro ${formatEUR(pt.net)}`}
                        </title>
                        <rect
                          x={centerX - barW - 2}
                          y={190 - revH}
                          width={barW}
                          height={revH}
                          rx={3}
                          fill="#059669"
                        />
                        <rect
                          x={centerX + 2}
                          y={190 - expH}
                          width={barW}
                          height={expH}
                          rx={3}
                          fill="#1E293B"
                        />
                        <text
                          x={centerX}
                          y={208}
                          textAnchor="middle"
                          fill={pt.day === state.day ? '#EA580C' : '#475569'}
                          fontSize="10.5"
                          fontWeight={pt.day === state.day ? '700' : '500'}
                          fontFamily="monospace"
                        >
                          D{pt.day}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {history.length > 0 && (
              <div className="overflow-x-auto pt-2 border-t border-slate-100">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200">
                      <th className="py-2 pr-4">Dia</th>
                      <th className="py-2 px-3 text-right">Receitas</th>
                      <th className="py-2 px-3 text-right">Despesas</th>
                      <th className="py-2 px-3 text-right">Resultado</th>
                      <th className="py-2 px-3 text-center">Reparações</th>
                      <th className="py-2 pl-3 text-center">Vendas Stand</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {[...history].reverse().slice(0, 7).map((row) => (
                      <tr key={row.day}>
                        <td className="py-2 pr-4 font-semibold text-slate-900">Dia {row.day}</td>
                        <td className="py-2 px-3 text-right text-emerald-700">
                          +{formatEUR(row.revenue)}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700">
                          -{formatEUR(row.expenses)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-bold ${
                            row.net >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {row.net >= 0 ? '+' : ''}
                          {formatEUR(row.net)}
                        </td>
                        <td className="py-2 px-3 text-center text-slate-700">{row.repairs}</td>
                        <td className="py-2 pl-3 text-center text-slate-700">{row.carsSold}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Daily Fixed Cost Breakdown */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Estrutura de Custos & Avenças Diárias</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
              <div>
                <div className="text-slate-500">Renda & Stand</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatEUR(upkeep.rent)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Baías ({unlockedBaysCount})</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatEUR(upkeep.baysUpkeep)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Maquinaria</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatEUR(upkeep.equipmentUpkeep)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Salários/Dia</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                  {formatEUR(upkeep.dailyWages)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Balanço Fixo/Dia</div>
                <div
                  className={`font-mono font-bold mt-0.5 tabular-nums ${
                    upkeep.fleetRetainers - upkeep.total >= 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {formatEUR(upkeep.fleetRetainers - upkeep.total)}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: CORPORATE FLEET CONTRACTS */}
      {subTab === 'FROTAS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {FLEET_CONTRACT_LIST.map((contract) => {
            const active = state.fleetContracts.find((c) => c.id === contract.id);
            const meetsBays = unlockedBaysCount >= contract.minBays;
            const meetsRep = state.reputation >= contract.minReputation;
            const missingEq = contract.requiredEquipment.filter(
              (eq) => !state.equipment.includes(eq)
            );
            const eligible = meetsBays && meetsRep && missingEq.length === 0;

            return (
              <article
                key={contract.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                  active ? 'bg-emerald-50/40 border-emerald-200' : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>{contract.sector}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {contract.companyName}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                        +{formatEUR(contract.dailyRetainer)}/dia
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        +{formatEUR(contract.completionBonus)} por entrega
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600">{contract.description}</p>

                  <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
                    <div className="text-slate-600">
                      Frequência: 1 viatura a cada{' '}
                      <strong className="text-slate-900">
                        {contract.dispatchIntervalDays === 1
                          ? 'dia'
                          : `${contract.dispatchIntervalDays} dias`}
                      </strong>
                    </div>
                    <div className={meetsBays ? 'text-emerald-700' : 'text-red-700'}>
                      · Mínimo {contract.minBays} baías ativas (tens {unlockedBaysCount})
                    </div>
                    <div className={meetsRep ? 'text-emerald-700' : 'text-red-700'}>
                      · Mínimo {contract.minReputation} reputação (tens {state.reputation})
                    </div>
                    {contract.requiredEquipment.length > 0 && (
                      <div className={missingEq.length === 0 ? 'text-emerald-700' : 'text-red-700'}>
                        · Equipamento:{' '}
                        {contract.requiredEquipment
                          .map((eq) => EQUIPMENT_CATALOG[eq].name)
                          .join(', ')}
                      </div>
                    )}
                  </div>
                </div>

                {active ? (
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-emerald-200/70">
                    <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Ativo desde Dia {active.signedDay} ({active.completedVehicles} entregas)
                    </span>
                    <button
                      type="button"
                      onClick={() => onCancelFleetContract(contract.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      Rescindir
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!eligible}
                    onClick={() => onSignFleetContract(contract.id)}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                  >
                    {eligible
                      ? `Assinar Contrato (+${formatEUR(contract.dailyRetainer)}/dia)`
                      : 'Requisitos por cumprir'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 3: BANK LOANS */}
      {subTab === 'BANCO' && (
        <div className="space-y-6">
          {state.activeLoans.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Empréstimos em Curso ({state.activeLoans.length}/2)
              </h2>
              <div className="divide-y divide-slate-100">
                {state.activeLoans.map((loan) => (
                  <div
                    key={loan.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{loan.name}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        Prestação: {formatEUR(loan.dailyPayment)}/dia · Faltam {loan.daysRemaining} dia(s) · Em dívida:{' '}
                        <strong className="text-slate-900">
                          {formatEUR(loan.remainingBalance)}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={state.cash < loan.remainingBalance}
                      onClick={() => onPayOffLoan(loan.id)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      Liquidar Total ({formatEUR(loan.remainingBalance)})
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {LOAN_OFFER_LIST.map((offer) => {
              const totalRepay = Math.round(offer.principal * (1 + offer.interestRate));
              const limitReached = state.activeLoans.length >= 2;
              return (
                <article
                  key={offer.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Landmark className="w-4 h-4 text-[#EA580C]" />
                      <span>Banco AutoCrédito</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{offer.name}</h3>
                    <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                      {formatEUR(offer.principal)}
                    </div>
                    <p className="text-xs text-slate-600">{offer.description}</p>
                    <div className="pt-2 border-t border-slate-100 text-xs space-y-1 font-mono tabular-nums text-slate-600">
                      <div>Juro fixo: {Math.round(offer.interestRate * 100)}% (Total {formatEUR(totalRepay)})</div>
                      <div>Prazo: {offer.termDays} dias</div>
                      <div>Prestação diária: {formatEUR(offer.dailyPayment)}/dia</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={limitReached}
                    onClick={() => onTakeLoan(offer.id)}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                  >
                    {limitReached
                      ? 'Limite de 2 créditos atingido'
                      : `Contratar ${formatEUR(offer.principal)}`}
                  </button>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* TAB 4: MARKETING & WORLD EVENTS */}
      {subTab === 'MARKETING' && (
        <div className="space-y-6">
          {/* Active World Event */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-[#EA580C]" />
              <span>Evento Dinâmico do Mercado</span>
            </div>
            {state.worldEvent ? (
              <div className="pt-1 space-y-1">
                <div className="text-base font-bold text-slate-900">
                  {state.worldEvent.title}{' '}
                  <span className="text-xs font-mono text-[#EA580C]">
                    (Até Dia {state.worldEvent.endsDay})
                  </span>
                </div>
                <p className="text-xs text-slate-600">{state.worldEvent.description}</p>
                <div className="text-xs font-semibold text-emerald-700 pt-1">
                  Efeito: {state.worldEvent.effectSummary}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Mercado estável hoje. Eventos dinâmicos (tempestades, promoções de peças, feiras automóveis ou ondas de calor) surgem aleatoriamente a cada poucos dias.
              </p>
            )}
          </section>

          {/* Active Marketing Banner */}
          {state.marketingCampaign && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-emerald-900">
                  Campanha Ativa: {state.marketingCampaign.name}
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">
                  {MARKETING_CAMPAIGNS[state.marketingCampaign.id].description}
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-900 tabular-nums">
                Termina no Dia {state.marketingCampaign.endsDay}
              </span>
            </div>
          )}

          {/* Available Campaigns */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MARKETING_CAMPAIGN_LIST.map((camp) => {
              const isActive = state.marketingCampaign?.id === camp.id;
              const blocked = Boolean(state.marketingCampaign) || state.cash < camp.cost;
              return (
                <article
                  key={camp.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Megaphone className="w-4 h-4 text-[#EA580C]" />
                      <span>Duração: {camp.durationDays} dias</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{camp.name}</h3>
                    <p className="text-xs text-slate-600">{camp.description}</p>
                    <div className="pt-2 border-t border-slate-100 text-xs space-y-1 text-slate-600">
                      <div>· Orçamentos Oficina: +{Math.round((camp.quoteBoost - 1) * 100)}%</div>
                      <div>· Procura Stand: +{Math.round((camp.standDemandBoost - 1) * 100)}%</div>
                      <div>· Bónus Reputação: +{camp.repBonusOnStart}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={blocked}
                    onClick={() => onStartMarketing(camp.id)}
                    className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
                  >
                    {isActive
                      ? 'Campanha em Curso'
                      : state.marketingCampaign
                        ? 'Já tens uma campanha ativa'
                        : `Lançar Campanha (${formatEUR(camp.cost)})`}
                  </button>
                </article>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
};
