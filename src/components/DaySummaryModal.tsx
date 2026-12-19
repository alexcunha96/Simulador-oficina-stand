import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { formatEUR, getWeekdayName } from '../engine/simulation';
import { DailySummary, Difficulty } from '../types/game';

interface DaySummaryModalProps {
  summary: DailySummary;
  autoAdvance: boolean;
  onToggleAutoAdvance: () => void;
  onStartNextDay: () => void;
}

export const DaySummaryModal: React.FC<DaySummaryModalProps> = ({
  summary,
  autoAdvance,
  onToggleAutoAdvance,
  onStartNextDay,
}) => {
  const netToday = summary.revenue - summary.expenses;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-summary-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl">
        <div className="pb-3 border-b border-slate-100">
          <div className="text-xs font-semibold text-[#EA580C]">
            Fecho de Caixa · {getWeekdayName(summary.day)}
          </div>
          <h2 id="day-summary-title" className="font-display text-3xl font-bold text-slate-900 mt-0.5">
            Resumo do Dia {summary.day}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="p-3.5 rounded-xl bg-slate-50">
            <div className="text-xs text-slate-500">Receita Total</div>
            <div className="font-mono text-lg font-bold text-emerald-700 mt-0.5 tabular-nums">
              +{formatEUR(summary.revenue)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50">
            <div className="text-xs text-slate-500">Despesas Totais</div>
            <div className="font-mono text-lg font-bold text-red-700 mt-0.5 tabular-nums">
              -{formatEUR(summary.expenses)}
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-600 border-t border-b border-slate-100 py-3.5">
          <div className="flex justify-between">
            <span>Salários diários pagos à equipa</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              -{formatEUR(summary.wagesPaid)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Renda, energia e manutenção de máquinas</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              -{formatEUR(summary.upkeepPaid)}
            </span>
          </div>
          {summary.fleetIncomeReceived > 0 && (
            <div className="flex justify-between">
              <span>Avenças diárias de contratos de frota</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                +{formatEUR(summary.fleetIncomeReceived)}
              </span>
            </div>
          )}
          {summary.loanPaymentsPaid > 0 && (
            <div className="flex justify-between">
              <span>Prestações de empréstimos bancários</span>
              <span className="font-mono font-semibold text-red-700 tabular-nums">
                -{formatEUR(summary.loanPaymentsPaid)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
            <span className="font-bold text-slate-900">Resultado Líquido do Dia</span>
            <span
              className={`font-mono font-bold tabular-nums ${
                netToday >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {netToday >= 0 ? '+' : ''}
              {formatEUR(netToday)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {summary.repairsCompleted}
            </div>
            <div className="text-slate-500">Arranjos</div>
          </div>
          <div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {summary.carsSold}
            </div>
            <div className="text-slate-500">Vendas Stand</div>
          </div>
          <div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {summary.quotesAccepted}/{summary.quotesAccepted + summary.quotesRejected}
            </div>
            <div className="text-slate-500">Orçamentos</div>
          </div>
          <div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {summary.warrantyClaims}
            </div>
            <div className="text-slate-500">Garantias</div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={onToggleAutoAdvance}
              className="rounded accent-[#EA580C]"
            />
            <span>Avançar dias automaticamente</span>
          </label>
          <button
            type="button"
            onClick={onStartNextDay}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Iniciar Dia {summary.day + 1}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  day: number;
  totalRepairs: number;
  totalCarsSold: number;
  difficulty: Difficulty;
  onRestart: (difficulty: Difficulty) => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  day,
  totalRepairs,
  totalCarsSold,
  difficulty,
  onRestart,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl text-center">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-red-700">Insolvência Financeira</div>
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Oficina Encerrada no Dia {day}
          </h2>
          <p className="text-sm text-slate-600">
            A dívida excedeu o limite de crédito de €5.500. Controla os custos fixos, os empréstimos, os salários e o stock antes de expandir demasiado depressa.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4 text-xs">
          <div>
            <div className="text-slate-500">Reparações Totais</div>
            <div className="font-mono text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {totalRepairs}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Carros Vendidos</div>
            <div className="font-mono text-xl font-bold text-slate-900 mt-0.5 tabular-nums">
              {totalCarsSold}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRestart(difficulty)}
          className="w-full py-3 px-5 text-sm font-semibold rounded-xl bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Jogar Novamente
        </button>
      </div>
    </div>
  );
};
