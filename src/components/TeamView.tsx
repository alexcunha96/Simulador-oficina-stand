import React, { useState } from 'react';
import {
  Bot,
  Coffee,
  GraduationCap,
  RefreshCw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  REST_PATTERN_INFO,
  ROLE_INFO,
  SHIFT_INFO,
  WARRANTY_PLANS,
  getTrainingCost,
  isMechanicRole,
} from '../data/catalog';
import {
  DEFAULT_AUTOMATION,
  DEFAULT_AUTO_RESTOCK,
  formatEUR,
  getEffectiveExpectedSalary,
  getWeekdayName,
  isEmployeeOnRestDay,
  isEmployeeOnShift,
} from '../engine/simulation';
import {
  AutoRestockSettings,
  AutomationSettings,
  GameState,
  RestDayPattern,
  ShiftType,
  WarrantyPlanId,
} from '../types/game';

interface TeamViewProps {
  state: GameState;
  onUpdateEmployeeShift: (empId: string, shift: ShiftType) => void;
  onUpdateEmployeeRest: (empId: string, rest: RestDayPattern) => void;
  onUpdateEmployeeSalary: (empId: string, salary: number) => void;
  onAssignEmployeeBay: (empId: string, bayId: string | null) => void;
  onTrainEmployee: (empId: string, stat: 'skill' | 'quality') => void;
  onBoostEmployeeMorale: (empId: string) => void;
  onFireEmployee: (empId: string) => void;
  onHireCandidate: (candId: string) => void;
  onRefreshCandidates: () => void;
  onUpdateAutomation: (patch: Partial<AutomationSettings>) => void;
  onUpdateAutoRestock: (patch: Partial<AutoRestockSettings>) => void;
  onToggleAutoAssignBays: () => void;
  onToggleAutoAdvanceDays: () => void;
  onEnableFullAutopilot: () => void;
}

const HOURS_SLOTS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

type TeamSubTab = 'EQUIPA' | 'AUTOMACAO' | 'RECRUTAMENTO';

export const TeamView: React.FC<TeamViewProps> = ({
  state,
  onUpdateEmployeeShift,
  onUpdateEmployeeRest,
  onUpdateEmployeeSalary,
  onAssignEmployeeBay,
  onTrainEmployee,
  onBoostEmployeeMorale,
  onFireEmployee,
  onHireCandidate,
  onRefreshCandidates,
  onUpdateAutomation,
  onUpdateAutoRestock,
  onToggleAutoAssignBays,
  onToggleAutoAdvanceDays,
  onEnableFullAutopilot,
}) => {
  const [subTab, setSubTab] = useState<TeamSubTab>('EQUIPA');

  const unlockedBays = state.bays.filter((b) => b.unlocked);
  const monthlyPayroll = state.employees.reduce((s, e) => s + e.monthlySalary, 0);
  const dailyPayroll = Math.round(monthlyPayroll / 22);

  const auto = state.automation || DEFAULT_AUTOMATION;
  const restock = state.autoRestock || DEFAULT_AUTO_RESTOCK;

  const hasReceptionist = state.employees.some((e) => e.role === 'RECECIONISTA');
  const hasStockMgr = state.employees.some((e) => e.role === 'GESTOR_STOCK');
  const hasStandDirector = state.employees.some((e) => e.role === 'DIRETOR_STAND');
  const hasSellerOrDir = state.employees.some(
    (e) => e.role === 'VENDEDOR' || e.role === 'DIRETOR_STAND'
  );

  const automatedDeptsCount = [
    hasReceptionist && auto.autoQuotes,
    state.autoAssignBays && auto.autoAssignMechanics,
    hasStockMgr && restock.enabled,
    hasSellerOrDir && auto.autoStandSell,
    hasStandDirector && auto.autoStandRestore && auto.autoStandList,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Equipa, Formação & Automação Total
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gere turnos, treina a perícia dos funcionários e contrata chefes de departamento para automatizar toda a oficina e o stand.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'EQUIPA', label: `Equipa (${state.employees.length})` },
              { id: 'AUTOMACAO', label: `Automação (${automatedDeptsCount}/5)` },
              { id: 'RECRUTAMENTO', label: `Contratar (${state.candidates.length})` },
            ] as { id: TeamSubTab; label: string }[]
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

      {/* TAB 1: ACTIVE TEAM, SCHEDULE & TRAINING */}
      {subTab === 'EQUIPA' && (
        <div className="space-y-6">
          {/* Hourly Shift Coverage Matrix (08:00 to 20:00) */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Escala Horária de Hoje ({getWeekdayName(state.day)}) · Folha {formatEUR(monthlyPayroll)}/mês ({formatEUR(dailyPayroll)}/dia)
              </h2>
              <span className="text-xs text-slate-500">
                Laranja = Oficina · Verde = Armazém · Azul = Receção · Escuro = Stand
              </span>
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-[600px] space-y-2">
                <div className="grid grid-cols-16 gap-1 text-[11px] font-mono text-slate-500">
                  <div className="col-span-4 font-sans font-semibold text-slate-700">Funcionário</div>
                  {HOURS_SLOTS.map((h) => (
                    <div key={h} className="text-center tabular-nums">
                      {String(h).padStart(2, '0')}h
                    </div>
                  ))}
                </div>
                {state.employees.map((emp) => {
                  const restToday = isEmployeeOnRestDay(emp, state.day);
                  const shift = SHIFT_INFO[emp.shift];
                  return (
                    <div key={emp.id} className="grid grid-cols-16 gap-1 items-center">
                      <div className="col-span-4 text-xs font-medium text-slate-800 truncate pr-2">
                        {emp.name}{' '}
                        <span className="text-slate-400">· {ROLE_INFO[emp.role].shortLabel}</span>
                      </div>
                      {HOURS_SLOTS.map((h) => {
                        const m = h * 60 + 5;
                        const active = !restToday && m >= shift.startMinute && m < shift.endMinute;
                        const isCurrentHour = Math.floor(state.minuteOfDay / 60) === h;
                        const barColor = !active
                          ? 'bg-slate-100'
                          : emp.role === 'GESTOR_STOCK'
                            ? 'bg-emerald-600'
                            : emp.role === 'RECECIONISTA'
                              ? 'bg-sky-600'
                              : emp.role === 'VENDEDOR' || emp.role === 'DIRETOR_STAND'
                                ? 'bg-slate-800'
                                : 'bg-[#EA580C]';

                        return (
                          <div
                            key={h}
                            className={`h-5 rounded-xs transition-colors ${barColor} ${
                              isCurrentHour ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Active Employees Cards */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {state.employees.map((emp) => {
              const onShift = isEmployeeOnShift(emp, state.day, state.minuteOfDay);
              const onRest = isEmployeeOnRestDay(emp, state.day);
              const expected = getEffectiveExpectedSalary(emp);
              const salaryDiff = emp.monthlySalary - expected;
              const skillCost = getTrainingCost(emp.skill);
              const qualityCost = getTrainingCost(emp.quality);

              return (
                <article
                  key={emp.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{emp.name}</h3>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span className="font-semibold text-slate-700">
                          {ROLE_INFO[emp.role].label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            onRest
                              ? 'text-slate-500'
                              : onShift
                                ? 'text-emerald-700 font-semibold'
                                : 'text-amber-700'
                          }
                        >
                          {onRest ? 'Em Folga Hoje' : onShift ? 'Em Turno Agora' : 'Fora de Horário'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{emp.completedJobs} tarefas</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={state.employees.length <= 1}
                      onClick={() => onFireEmployee(emp.id)}
                      title={
                        state.employees.length <= 1
                          ? 'Deves manter pelo menos 1 funcionário'
                          : 'Despedir funcionário'
                      }
                      className="p-2 text-slate-400 hover:text-red-700 disabled:opacity-30 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500">Rapidez</div>
                      <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                        {emp.skill}/5
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Qualidade</div>
                      <div className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                        {emp.quality}/5
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Moral</div>
                      <div
                        className={`font-mono font-bold mt-0.5 tabular-nums ${
                          emp.morale >= 65
                            ? 'text-emerald-700'
                            : emp.morale >= 35
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {Math.round(emp.morale)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Fadiga</div>
                      <div
                        className={`font-mono font-bold mt-0.5 tabular-nums ${
                          emp.fatigue >= 75
                            ? 'text-red-700'
                            : emp.fatigue >= 45
                              ? 'text-amber-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {Math.round(emp.fatigue)}%
                      </div>
                    </div>
                  </div>

                  {/* Training & Well-being Courses */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={emp.skill >= 5 || state.cash < skillCost}
                      onClick={() => onTrainEmployee(emp.id, 'skill')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-[#EA580C]" />
                      {emp.skill >= 5 ? 'Rapidez Máx.' : `+1 Rapidez (${formatEUR(skillCost)})`}
                    </button>
                    <button
                      type="button"
                      disabled={emp.quality >= 5 || state.cash < qualityCost}
                      onClick={() => onTrainEmployee(emp.id, 'quality')}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-700" />
                      {emp.quality >= 5
                        ? 'Qualidade Máx.'
                        : `+1 Qualidade (${formatEUR(qualityCost)})`}
                    </button>
                    <button
                      type="button"
                      disabled={state.cash < 180 || (emp.morale >= 98 && emp.fatigue <= 5)}
                      onClick={() => onBoostEmployeeMorale(emp.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Coffee className="w-3.5 h-3.5 text-amber-700" />
                      Bónus & Descanso (€180)
                    </button>
                  </div>

                  {/* Schedule Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Turno Diário
                      </label>
                      <select
                        value={emp.shift}
                        onChange={(e) => onUpdateEmployeeShift(emp.id, e.target.value as ShiftType)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                      >
                        {(Object.keys(SHIFT_INFO) as ShiftType[]).map((st) => (
                          <option key={st} value={st}>
                            {SHIFT_INFO[st].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Regime de Folgas
                      </label>
                      <select
                        value={emp.restPattern}
                        onChange={(e) =>
                          onUpdateEmployeeRest(emp.id, e.target.value as RestDayPattern)
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                      >
                        {(Object.keys(REST_PATTERN_INFO) as RestDayPattern[]).map((rp) => (
                          <option key={rp} value={rp}>
                            {REST_PATTERN_INFO[rp].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Bay assignment or Department Automation Perk */}
                  {isMechanicRole(emp.role) ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Baía Atribuída
                      </label>
                      <select
                        value={emp.assignedBayId || ''}
                        onChange={(e) => onAssignEmployeeBay(emp.id, e.target.value || null)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                      >
                        <option value="">Rotativo (cobre qualquer baía livre)</option>
                        {unlockedBays.map((b) => (
                          <option key={b.id} value={b.id}>
                            Baía {b.index + 1}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-700">
                      {emp.role === 'GESTOR_STOCK' && (
                        <>
                          Compra automática de peças em turno · Desconto fornecedor:{' '}
                          <strong className="font-mono text-emerald-700">-{emp.skill * 3}%</strong>
                        </>
                      )}
                      {emp.role === 'RECECIONISTA' && (
                        <>
                          Automatiza Orçamentos (+{Math.round(emp.skill * 2.5)}% aceitação), Reboque 24h e Garantias.
                        </>
                      )}
                      {emp.role === 'DIRETOR_STAND' && (
                        <>
                          Automatiza todo o Stand: Leilão, Restauro, Tuning, Anúncios e Fecho de Vendas.
                        </>
                      )}
                      {emp.role === 'VENDEDOR' && (
                        <>
                          Acelera compradores no Stand e fecha propostas automaticamente quando ativo.
                        </>
                      )}
                    </div>
                  )}

                  {/* Salary Slider */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        Salário Mensal:{' '}
                        <span className="font-mono text-slate-900 tabular-nums">
                          {formatEUR(emp.monthlySalary)}
                        </span>
                      </span>
                      <span
                        className={`font-mono tabular-nums ${
                          salaryDiff >= 0 ? 'text-emerald-700' : 'text-red-700 font-semibold'
                        }`}
                      >
                        Esperado: {formatEUR(expected)} (
                        {salaryDiff >= 0 ? `+${formatEUR(salaryDiff)}` : formatEUR(salaryDiff)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(650, Math.round(expected * 0.65))}
                      max={Math.round(expected * 1.5)}
                      step={25}
                      value={emp.monthlySalary}
                      onChange={(e) => onUpdateEmployeeSalary(emp.id, Number(e.target.value))}
                      aria-label={`Ajustar salário mensal de ${emp.name}`}
                      className="w-full accent-[#EA580C] cursor-pointer"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: FULL AUTOMATION CONTROL CENTER */}
      {subTab === 'AUTOMACAO' && (
        <div className="space-y-5">
          <div className="bg-[#141922] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-display text-lg font-bold">
                <Bot className="w-5 h-5 text-[#FB923C]" />
                <span>Central de Automação Total da Empresa</span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl">
                Contrata um <strong>Chefe de Receção</strong>, um <strong>Gestor de Armazém</strong> e um <strong>Diretor de Stand</strong> para pôr a oficina, o reboque, as peças e o concessionário a funcionar sozinhos.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnableFullAutopilot}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ativar Piloto Automático Total
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 1. Workshop & Days Automation */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">1. Oficina, Baías & Fluxo Diário</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Funciona imediatamente com qualquer mecânico contratado.
                </p>
              </div>
              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Entrada Automática nas Baías</div>
                    <div className="text-slate-500">Move viaturas da Lista de Espera para elevadores livres.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.autoAssignBays}
                    onChange={onToggleAutoAssignBays}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Reatribuição Inteligente de Mecânicos</div>
                    <div className="text-slate-500">Coloca mecânicos livres em turno nas baías com trabalho ativo.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={auto.autoAssignMechanics}
                    onChange={(e) => onUpdateAutomation({ autoAssignMechanics: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Avançar Dias Automaticamente</div>
                    <div className="text-slate-500">Inicia o dia seguinte às 20:00 sem pausar no resumo diário.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.autoAdvanceDays}
                    onChange={onToggleAutoAdvanceDays}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
              </div>
            </section>

            {/* 2. Reception, Tow & Warranties Automation */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">2. Receção, Reboque 24h & Garantias</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Requer <strong>Chefe de Receção & Reboque</strong> em turno.
                  </p>
                </div>
                {hasReceptionist ? (
                  <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    Contratado
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubTab('RECRUTAMENTO')}
                    className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Contratar
                  </button>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Responder Orçamentos Automaticamente</div>
                    <div className="text-slate-500">Envia propostas de preço e agenda reparações viáveis.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={auto.autoQuotes}
                    onChange={(e) => onUpdateAutomation({ autoQuotes: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="font-semibold text-slate-700">Margem de Orçamento Automático</span>
                  <select
                    value={auto.quoteMargin}
                    onChange={(e) => onUpdateAutomation({ quoteMargin: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value={0.95}>Competitivo (-5%)</option>
                    <option value={1.0}>Preço Justo (100%)</option>
                    <option value={1.05}>Lucro Equilibrado (+5%)</option>
                    <option value={1.12}>Margem Alta (+12%)</option>
                  </select>
                </div>
                <label className="flex items-center justify-between gap-3 py-2 border-t border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Despachar Reboque 24h Automático</div>
                    <div className="text-slate-500">Aceita urgências na estrada assim que chegam.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={auto.autoTowDispatch}
                    onChange={(e) => onUpdateAutomation({ autoTowDispatch: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-2 border-t border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Honrar Garantias Automaticamente</div>
                    <div className="text-slate-500">Encaminha reclamações para a oficina sem perder reputação.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={auto.autoWarrantyHonor}
                    onChange={(e) => onUpdateAutomation({ autoWarrantyHonor: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
              </div>
            </section>

            {/* 3. Warehouse Auto-Restock */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">3. Armazém & Compra de Peças</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Requer <strong>Gestor de Armazém & Peças</strong> em turno.
                  </p>
                </div>
                {hasStockMgr ? (
                  <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    Contratado
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubTab('RECRUTAMENTO')}
                    className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Contratar
                  </button>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 cursor-pointer">
                  <div>
                    <div className="font-semibold text-slate-900">Reposição Automática de Peças</div>
                    <div className="text-slate-500">Compra peças para lista de espera e stock mínimo com desconto.</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={restock.enabled}
                    onChange={(e) => onUpdateAutoRestock({ enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Modo</label>
                    <select
                      value={restock.mode}
                      onChange={(e) =>
                        onUpdateAutoRestock({
                          mode: e.target.value as AutoRestockSettings['mode'],
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="APENAS_ESPERA">Só Lista de Espera</option>
                      <option value="STOCK_MINIMO">Espera + Stock Mínimo</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Reserva Caixa</label>
                    <select
                      value={restock.minCashReserve}
                      onChange={(e) =>
                        onUpdateAutoRestock({ minCashReserve: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value={500}>€500</option>
                      <option value={1500}>€1.500</option>
                      <option value={3000}>€3.000</option>
                      <option value={5000}>€5.000</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. Stand, Tuning & Auction Automation */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">4. Stand Automóvel, Tuning & Leilão</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Requer <strong>Diretor Comercial & Leilão</strong> (ou Vendedor para vendas).
                  </p>
                </div>
                {hasStandDirector ? (
                  <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    Diretor Ativo
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubTab('RECRUTAMENTO')}
                    className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Contratar Diretor
                  </button>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-900">Enviar carros do Leilão para Restauro Auto</span>
                  <input
                    type="checkbox"
                    checked={auto.autoStandRestore}
                    onChange={(e) => onUpdateAutomation({ autoStandRestore: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-900">Aplicar Tuning/Stage 1 antes de anunciar</span>
                  <input
                    type="checkbox"
                    checked={auto.autoStandTuning}
                    onChange={(e) => onUpdateAutomation({ autoStandTuning: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-900">Anunciar carros prontos no Stand</span>
                  <input
                    type="checkbox"
                    checked={auto.autoStandList}
                    onChange={(e) => onUpdateAutomation({ autoStandList: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-900">Aceitar propostas no Stand automaticamente</span>
                  <input
                    type="checkbox"
                    checked={auto.autoStandSell}
                    onChange={(e) => onUpdateAutomation({ autoStandSell: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-900">Comprar oportunidades no Leilão Auto</span>
                  <input
                    type="checkbox"
                    checked={auto.autoAuctionBuy}
                    onChange={(e) => onUpdateAutomation({ autoAuctionBuy: e.target.checked })}
                    className="w-4 h-4 accent-[#EA580C] cursor-pointer"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Garantia Padrão</label>
                    <select
                      value={auto.defaultWarrantyPlan}
                      onChange={(e) =>
                        onUpdateAutomation({
                          defaultWarrantyPlan: e.target.value as WarrantyPlanId,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {(Object.keys(WARRANTY_PLANS) as WarrantyPlanId[]).map((wp) => (
                        <option key={wp} value={wp}>
                          {WARRANTY_PLANS[wp].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Aceitar Propostas ≥</label>
                    <select
                      value={auto.minOfferPercent}
                      onChange={(e) =>
                        onUpdateAutomation({ minOfferPercent: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value={90}>90% do pedido</option>
                      <option value={95}>95% do pedido</option>
                      <option value={98}>98% do pedido</option>
                      <option value={100}>100% do pedido</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: RECRUITMENT POOL */}
      {subTab === 'RECRUTAMENTO' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Candidatos Disponíveis ({state.candidates.length})
              </h2>
              <p className="text-xs text-slate-500">
                Inclui especialistas técnicos e cargos de gestão (Chefe de Receção, Gestor de Armazém e Diretor de Stand) para automatizar o negócio.
              </p>
            </div>
            <button
              type="button"
              disabled={state.cash < 250}
              onClick={onRefreshCandidates}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-45 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Procurar Novos Candidatos (€250)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.candidates.map((cand) => (
              <div
                key={cand.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{cand.name}</h3>
                    <div className="text-xs font-semibold text-[#EA580C]">
                      {ROLE_INFO[cand.role].label}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{cand.bio}</p>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500">Rapidez: </span>
                      <strong className="font-mono text-slate-900">{cand.skill}/5</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Qualidade: </span>
                      <strong className="font-mono text-slate-900">{cand.quality}/5</strong>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 font-mono tabular-nums">
                    Salário base: {formatEUR(cand.expectedSalary)}/mês
                  </div>
                </div>

                <button
                  type="button"
                  disabled={state.cash < cand.hiringFee}
                  onClick={() => onHireCandidate(cand.id)}
                  className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Contratar ({formatEUR(cand.hiringFee)})
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
