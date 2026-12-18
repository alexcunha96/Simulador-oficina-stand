import React from 'react';
import { RefreshCw, Trash2, UserPlus } from 'lucide-react';
import { REST_PATTERN_INFO, ROLE_INFO, SHIFT_INFO, isMechanicRole } from '../data/catalog';
import {
  formatEUR,
  getEffectiveExpectedSalary,
  getWeekdayName,
  isEmployeeOnRestDay,
  isEmployeeOnShift,
} from '../engine/simulation';
import { GameState, RestDayPattern, ShiftType } from '../types/game';

interface TeamViewProps {
  state: GameState;
  onUpdateEmployeeShift: (empId: string, shift: ShiftType) => void;
  onUpdateEmployeeRest: (empId: string, rest: RestDayPattern) => void;
  onUpdateEmployeeSalary: (empId: string, salary: number) => void;
  onAssignEmployeeBay: (empId: string, bayId: string | null) => void;
  onFireEmployee: (empId: string) => void;
  onHireCandidate: (candId: string) => void;
  onRefreshCandidates: () => void;
}

const HOURS_SLOTS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

export const TeamView: React.FC<TeamViewProps> = ({
  state,
  onUpdateEmployeeShift,
  onUpdateEmployeeRest,
  onUpdateEmployeeSalary,
  onAssignEmployeeBay,
  onFireEmployee,
  onHireCandidate,
  onRefreshCandidates,
}) => {
  const unlockedBays = state.bays.filter((b) => b.unlocked);
  const monthlyPayroll = state.employees.reduce((s, e) => s + e.monthlySalary, 0);
  const dailyPayroll = Math.round(monthlyPayroll / 22);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Equipa, Horários & Salários
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Contrata especialistas, organiza turnos para cobrir todo o dia (08:00–20:00) e equilibra salários com moral e fadiga.
          </p>
        </div>
        <div className="text-xs text-slate-600 flex items-center gap-3">
          <span>
            Equipa: <strong className="font-mono text-slate-900">{state.employees.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Folha mensal:{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {formatEUR(monthlyPayroll)}
            </strong>{' '}
            ({formatEUR(dailyPayroll)}/dia)
          </span>
        </div>
      </div>

      {/* Hourly Shift Coverage Matrix (08:00 to 20:00) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Escala Horária de Hoje ({getWeekdayName(state.day)})
          </h2>
          <span className="text-xs text-slate-500">
            Laranja = Oficina · Verde = Armazém · Escuro = Stand
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[600px] space-y-2">
            {/* Hour axis */}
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
                    const isCurrentHour =
                      Math.floor(state.minuteOfDay / 60) === h;
                    return (
                      <div
                        key={h}
                        className={`h-5 rounded-xs transition-colors ${
                          active
                            ? emp.role === 'VENDEDOR'
                              ? 'bg-slate-800'
                              : emp.role === 'GESTOR_STOCK'
                                ? 'bg-emerald-600'
                                : 'bg-[#EA580C]'
                            : 'bg-slate-100'
                        } ${isCurrentHour ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Current Employees Detailed Management */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Funcionários Ativos ({state.employees.length})
        </h2>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {state.employees.map((emp) => {
            const onShift = isEmployeeOnShift(emp, state.day, state.minuteOfDay);
            const onRest = isEmployeeOnRestDay(emp, state.day);
            const expected = getEffectiveExpectedSalary(emp);
            const salaryDiff = emp.monthlySalary - expected;

            return (
              <article
                key={emp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{emp.name}</h3>
                    </div>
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
                      <span>
                        {emp.completedJobs}{' '}
                        {emp.role === 'GESTOR_STOCK' ? 'encomendas auto' : 'serviços'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={state.employees.length <= 1}
                    onClick={() => onFireEmployee(emp.id)}
                    title={
                      state.employees.length <= 1
                        ? 'Deves manter pelo menos 1 funcionário na oficina'
                        : 'Despedir funcionário'
                    }
                    className="p-2 text-slate-400 hover:text-red-700 disabled:opacity-30 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Metrics Grid */}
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

                {/* Schedule & Bay Controls */}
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

                {/* Bay Assignment (Mechanics only) or Stock Manager Perk */}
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
                      <option value="">Rotativo (ajuda em qualquer baía livre)</option>
                      {unlockedBays.map((b) => (
                        <option key={b.id} value={b.id}>
                          Baía {b.index + 1}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : emp.role === 'GESTOR_STOCK' ? (
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 text-xs text-emerald-900">
                    Compras automáticas em turno · Desconto de fornecedor negociado:{' '}
                    <strong className="font-mono">-{emp.skill * 3}%</strong>
                  </div>
                ) : null}

                {/* Interactive Salary Slider */}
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
                      Esperado p/ turno: {formatEUR(expected)} (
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
                  <div className="text-[11px] text-slate-500">
                    {salaryDiff >= 100
                      ? 'Salário acima do mercado — moral a subir e maior dedicação.'
                      : salaryDiff >= 0
                        ? 'Salário justo para o turno atual.'
                        : 'Atenção: salário abaixo da expectativa reduz moral e pode levar a demissão.'}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recruitment Pool */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Candidatos Disponíveis para Contratação
            </h2>
            <p className="text-xs text-slate-500">
              Contrata Gestores de Armazém (compra automática de peças), especialistas em Motor/Turbo, Técnicos ECU ou Consultores de Stand.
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
    </div>
  );
};
