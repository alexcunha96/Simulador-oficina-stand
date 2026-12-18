import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ASSETS } from '../data/catalog';
import { Difficulty } from '../types/game';
import { FallbackImage } from './FallbackImage';

interface TitleScreenProps {
  hasSavedGame: boolean;
  onStartNewGame: (difficulty: Difficulty) => void;
  onContinueGame: () => void;
}

const DIFFICULTIES: {
  id: Difficulty;
  name: string;
  capital: string;
  summary: string;
}[] = [
  {
    id: 'APRENDIZ',
    name: 'Arranque Seguro',
    capital: '€24.000',
    summary: '2 baías desbloqueadas, bancada pneumática e folga financeira para explorar o stand.',
  },
  {
    id: 'EMPRESARIO',
    name: 'Empresário (Recomendado)',
    capital: '€14.500',
    summary: '1 baía com elevador 2 colunas, 1 mecânico e capital equilibrado para crescer.',
  },
  {
    id: 'DESAFIO',
    name: 'Oficina de Garagem',
    capital: '€8.500',
    summary: 'Orçamento apertado. Cada peça em stock, turno e garantia faz a diferença.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  onStartNewGame,
  onContinueGame,
}) => {
  const [selected, setSelected] = useState<Difficulty>('EMPRESARIO');

  return (
    <div className="min-h-screen bg-[#11161F] text-slate-100 flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-6 py-10 lg:py-14 flex-1 flex flex-col justify-center gap-10">
        {/* Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[#FB923C] tracking-wide">
                Simulador de Gestão Automóvel · Oficina & Stand
              </div>
              <h1 className="font-display text-5xl sm:text-6xl font-bold text-white leading-[1.02] tracking-tight">
                AutoMestre — Oficina & Stand
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Constrói o teu negócio automóvel do zero. Compra elevadores e maquinaria de mecânica avançada, gere stock de peças e lista de espera, define horários e salários da tua equipa, negocia orçamentos na receção e restaura carros avariados para vender com garantia no teu stand.
              </p>
            </div>

            {/* Difficulty Selection */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-400">Escolhe o Capital Inicial</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {DIFFICULTIES.map((diff) => {
                  const active = selected === diff.id;
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => setSelected(diff.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D2534] border-[#EA580C]'
                          : 'bg-[#161D29] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{diff.name}</div>
                      <div className="font-mono text-lg font-bold text-[#FB923C] mt-1 tabular-nums">
                        {diff.capital}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {diff.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartNewGame(selected)}
                className="px-6 py-3.5 text-sm font-semibold rounded-xl bg-[#EA580C] text-white hover:bg-[#D44D08] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Iniciar Nova Oficina
              </button>
              {hasSavedGame && (
                <button
                  type="button"
                  onClick={onContinueGame}
                  className="px-5 py-3.5 text-sm font-semibold rounded-xl border border-slate-700 bg-[#1B2331] text-white hover:bg-[#232D3F] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Continuar Jogo Guardado
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800 min-h-[280px]">
            <FallbackImage
              src={ASSETS.heroWorkshop}
              alt="Oficina mecânica moderna ligada a stand automóvel"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#11161F]/90 via-transparent to-transparent flex items-end p-6">
              <div className="text-xs text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Elevadores 2 & 4 Colunas</span>
                <span aria-hidden="true">·</span>
                <span>Dinamómetro Stage 1</span>
                <span aria-hidden="true">·</span>
                <span>Turnos & Salários</span>
                <span aria-hidden="true">·</span>
                <span>Stand com Garantias</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column core pillars strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-6 border-t border-slate-800/80 text-sm">
          <div>
            <h2 className="font-bold text-white">Orçamentos & Lista de Espera</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Clientes avaliam o teu preço. Sem stock de peças ou elevador livre, os carros aguardam na fila até comprares o necessário.
            </p>
          </div>
          <div>
            <h2 className="font-bold text-white">Equipamentos & Mecânica Avançada</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Desbloqueia OBD-II, Grua de Motor, Alinhamento 3D, Cabine de Pintura e Dinamómetro para reparações complexas e Stage 1.
            </p>
          </div>
          <div>
            <h2 className="font-bold text-white">Gestão Detalhada de Equipa</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Contrata mecânicos, eletromecânicos, técnicos ECU e vendedores. Define turnos, folgas e salários controlando moral e fadiga.
            </p>
          </div>
          <div>
            <h2 className="font-bold text-white">Leilão, Stand & Garantias</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Compra carros avariados, restaura-os e vende com garantia de 6 a 24 meses. A qualidade da reparação define o risco de reclamações.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
