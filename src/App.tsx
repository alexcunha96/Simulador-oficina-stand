import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Car,
  ClipboardList,
  FastForward,
  Home,
  Landmark,
  Menu,
  Package,
  Pause,
  Play,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_CATALOG,
  FACILITY_UPGRADES,
  FLEET_CONTRACTS_CATALOG,
  LIFT_CATALOG,
  LOAN_OFFERS,
  MARKETING_CAMPAIGNS,
  PARTS_CATALOG,
  WARRANTY_PLANS,
  getTrainingCost,
  isMechanicRole,
} from './data/catalog';
import {
  DEFAULT_AUTOMATION,
  DEFAULT_AUTO_RESTOCK,
  advanceSimulationTick,
  calculateDailyUpkeep,
  calculateFaultsCostAndFairPrice,
  calculateQuoteAcceptanceChance,
  checkOrderReadiness,
  clearSavedGame,
  createInitialGameState,
  dispatchRoadsideCallInPlace,
  formatEUR,
  formatTime,
  generateAuctionBatch,
  generateCandidatePool,
  getPartEventPriceMultiplier,
  getWeekdayName,
  loadGameFromStorage,
  makeId,
  pushNotification,
  queueStandTuningInPlace,
  recordFinance,
  saveGameToStorage,
  startNextDay,
  startRepairOnBay,
} from './engine/simulation';
import {
  ActiveWarranty,
  AutoRestockSettings,
  AutomationSettings,
  Difficulty,
  Employee,
  EquipmentId,
  FleetContractId,
  GameState,
  LiftTier,
  LoanOfferId,
  MarketingCampaignId,
  NavTab,
  PartId,
  RepairOrder,
  RestDayPattern,
  ShiftType,
  ShowroomCar,
  TuningUpgradeId,
  WarrantyPlanId,
} from './types/game';
import { soundFx } from './utils/sound';
import { DaySummaryModal, GameOverModal } from './components/DaySummaryModal';
import { FinancasView } from './components/FinancasView';
import { OficinaView } from './components/OficinaView';
import { ReceptionView } from './components/ReceptionView';
import { StandView } from './components/StandView';
import { TeamView } from './components/TeamView';
import { TitleScreen } from './components/TitleScreen';
import { WarehouseView } from './components/WarehouseView';

export default function App() {
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => Boolean(loadGameFromStorage()));
  const [state, setState] = useState<GameState>(() => {
    const initial = createInitialGameState('EMPRESARIO');
    return { ...initial, phase: 'TITLE_MENU' };
  });
  const [activeTab, setActiveTab] = useState<NavTab>('OFICINA');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const soundEnabledRef = useRef(state.soundEnabled);
  soundEnabledRef.current = state.soundEnabled;

  // Auto-save whenever active game state changes meaningfully
  useEffect(() => {
    if (state.phase === 'PLAYING' || state.phase === 'PAUSED' || state.phase === 'DAY_SUMMARY') {
      saveGameToStorage(state);
      setHasSavedGame(true);
    }
  }, [state]);

  // Core simulation loop (interval scaled by 1x / 2x / 3x speed)
  useEffect(() => {
    if (state.phase !== 'PLAYING') return;
    const intervalMs = state.speed === 3 ? 280 : state.speed === 2 ? 520 : 900;

    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.phase !== 'PLAYING') return prev;
        const { state: next, events } = advanceSimulationTick(prev, 10);
        const sfx = soundEnabledRef.current;
        if (events.completedRepair) soundFx.complete(sfx);
        else if (events.warrantyClaim || events.newRoadsideCall) soundFx.alert(sfx);
        else if (events.newBuyerOffer) soundFx.cash(sfx);
        else if (events.partsDelivered) soundFx.accept(sfx);
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [state.phase, state.speed]);

  const handleStartNewGame = useCallback((difficulty: Difficulty) => {
    clearSavedGame();
    const fresh = createInitialGameState(difficulty);
    setState(fresh);
    setActiveTab('OFICINA');
    soundFx.accept(true);
  }, []);

  const handleContinueGame = useCallback(() => {
    const saved = loadGameFromStorage();
    if (saved) {
      setState({ ...saved, phase: saved.phase === 'GAME_OVER' ? 'GAME_OVER' : 'PLAYING' });
      setActiveTab('OFICINA');
      soundFx.accept(saved.soundEnabled);
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    setState((prev) => {
      if (prev.phase === 'PLAYING') return { ...prev, phase: 'PAUSED' };
      if (prev.phase === 'PAUSED') return { ...prev, phase: 'PLAYING' };
      return prev;
    });
  }, []);

  const handleSetSpeed = useCallback((speed: 1 | 2 | 3) => {
    setState((prev) => ({ ...prev, speed, phase: prev.phase === 'PAUSED' ? 'PLAYING' : prev.phase }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  // --- RECEPTION / QUOTES ---
  const handleUpdateQuotePrice = useCallback((quoteId: string, price: number) => {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === quoteId ? { ...q, quotedPrice: price } : q)),
    }));
  }, []);

  const handleSubmitQuote = useCallback((quoteId: string) => {
    setState((prev) => {
      const next: GameState = structuredClone(prev);
      const quote = next.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.feedback) return prev;

      const chance = calculateQuoteAcceptanceChance(quote, next.reputation);
      const accepted = Math.random() < chance;

      if (accepted) {
        soundFx.accept(next.soundEnabled);
        next.todayStats.quotesAccepted += 1;
        quote.feedback = {
          accepted: true,
          message: 'Orçamento aceite! O cliente deixou a chave na receção.',
        };

        const { totalWorkHours } = calculateFaultsCostAndFairPrice(
          quote.faultIds,
          quote.car.tier
        );
        const newOrder: RepairOrder = {
          id: makeId('ord'),
          source: 'CLIENTE',
          status: 'ESPERA',
          car: quote.car,
          customerName: quote.customerName,
          faultIds: quote.faultIds,
          agreedPrice: quote.quotedPrice,
          partsCostAtQuote: quote.partsCost,
          partsReserved: false,
          progress: 0,
          totalWorkHours,
          qualityScore: 0,
          bayId: null,
          createdDay: next.day,
        };
        next.orders = [newOrder, ...next.orders];

        // If ready right away and a bay is free, place on bay automatically if autoAssign is on, else wait list
        const readiness = checkOrderReadiness(newOrder, next);
        if (readiness.canStart && next.autoAssignBays) {
          const started = startRepairOnBay(next, newOrder.id);
          return started.state;
        }

        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          readiness.canStart ? 'success' : 'warning',
          readiness.canStart
            ? `Orçamento aceite (${formatEUR(quote.quotedPrice)}): ${quote.car.brand} pronto para entrar na baía.`
            : `Orçamento aceite, mas ${quote.car.brand} entrou em Lista de Espera (${readiness.reason}).`
        );
      } else {
        soundFx.reject(next.soundEnabled);
        next.todayStats.quotesRejected += 1;
        const ratio = quote.quotedPrice / Math.max(1, quote.fairPrice);
        quote.feedback = {
          accepted: false,
          message:
            ratio > 1.15
              ? 'Demasiado caro! O cliente decidiu pedir orçamento noutra oficina.'
              : 'O cliente achou o valor acima do que esperava e recusou.',
        };
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'warning',
          `${quote.customerName} recusou o orçamento de ${formatEUR(quote.quotedPrice)}.`
        );
      }
      return next;
    });
  }, []);

  const handleDeclineQuote = useCallback((quoteId: string) => {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== quoteId),
    }));
  }, []);

  const handleDismissQuoteFeedback = useCallback((quoteId: string) => {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== quoteId),
    }));
  }, []);

  const handleDispatchTow = useCallback((callId: string) => {
    setState((prev) => {
      const next: GameState = structuredClone(prev);
      const ok = dispatchRoadsideCallInPlace(next, callId);
      if (!ok) return prev;
      soundFx.cash(next.soundEnabled);
      return next;
    });
  }, []);

  // --- WORKSHOP & BAYS ---
  const handleStartOrder = useCallback((orderId: string, preferredBayId?: string) => {
    setState((prev) => {
      const res = startRepairOnBay(prev, orderId, preferredBayId);
      if (res.started) {
        soundFx.wrench(prev.soundEnabled);
        return res.state;
      }
      return prev;
    });
  }, []);

  const handleAssignMechanicToBay = useCallback((bayId: string, employeeId: string | null) => {
    setState((prev) => {
      const next: GameState = structuredClone(prev);
      const bay = next.bays.find((b) => b.id === bayId);
      if (!bay) return prev;

      // Release previous employee from this bay
      if (bay.assignedEmployeeId) {
        const oldEmp = next.employees.find((e) => e.id === bay.assignedEmployeeId);
        if (oldEmp) oldEmp.assignedBayId = null;
      }

      if (employeeId) {
        const newEmp = next.employees.find((e) => e.id === employeeId);
        if (newEmp) {
          // If employee was assigned to another bay, clear that bay
          if (newEmp.assignedBayId) {
            const otherBay = next.bays.find((b) => b.id === newEmp.assignedBayId);
            if (otherBay) otherBay.assignedEmployeeId = null;
          }
          newEmp.assignedBayId = bay.id;
          bay.assignedEmployeeId = newEmp.id;
        }
      } else {
        bay.assignedEmployeeId = null;
      }
      return next;
    });
  }, []);

  // --- WAREHOUSE / PARTS / MACHINERY / EXPANSION ---
  const handleOrderPart = useCallback((partId: PartId, qty: number, express: boolean) => {
    setState((prev) => {
      const def = PARTS_CATALOG[partId];
      const promoMult = getPartEventPriceMultiplier(prev);
      const unitEff = Math.round(def.unitCost * promoMult);
      const cost = express ? Math.round(unitEff * qty * 1.25) : unitEff * qty;
      if (prev.cash < cost) return prev;

      const next: GameState = structuredClone(prev);
      recordFinance(
        next,
        'DESPESA',
        'Peças',
        `${express ? 'Compra Express' : 'Encomenda'} ${qty}x ${def.name}`,
        cost
      );

      if (express) {
        next.partsStock[partId] = (next.partsStock[partId] || 0) + qty;
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `Stock atualizado imediatamente: +${qty}x ${def.name}.`
        );
      } else {
        const deliveryMins = Math.round(def.deliveryHours * 60);
        let arrivalMinute = next.minuteOfDay + deliveryMins;
        let arrivalDay = next.day;
        if (arrivalMinute >= 1200) {
          arrivalDay += 1;
          arrivalMinute = 480 + (arrivalMinute - 1200);
        }
        next.partOrders.push({
          id: makeId('po'),
          partId,
          quantity: qty,
          totalCost: cost,
          arrivalDay,
          arrivalMinute,
        });
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'info',
          `Encomenda enviada: ${qty}x ${def.name} (chega Dia ${arrivalDay} às ${formatTime(arrivalMinute)}).`
        );
      }
      soundFx.cash(next.soundEnabled);
      return next;
    });
  }, []);

  const handleQuickBuyMissingParts = useCallback(
    (list: { partId: PartId; qty: number }[], express: boolean) => {
      setState((prev) => {
        const promoMult = getPartEventPriceMultiplier(prev);
        const totalCost = list.reduce((sum, item) => {
          const unitEff = Math.round(PARTS_CATALOG[item.partId].unitCost * promoMult);
          return sum + (express ? Math.round(unitEff * item.qty * 1.25) : unitEff * item.qty);
        }, 0);
        if (prev.cash < totalCost || list.length === 0) return prev;

        const next: GameState = structuredClone(prev);
        recordFinance(
          next,
          'DESPESA',
          'Peças',
          `${express ? 'Peças Express' : 'Encomenda Peças'} para Lista de Espera (${list.length} ref.)`,
          totalCost
        );

        for (const item of list) {
          if (express) {
            next.partsStock[item.partId] = (next.partsStock[item.partId] || 0) + item.qty;
          } else {
            const def = PARTS_CATALOG[item.partId];
            const unitEff = Math.round(def.unitCost * promoMult);
            let arrivalMinute = next.minuteOfDay + Math.round(def.deliveryHours * 60);
            let arrivalDay = next.day;
            if (arrivalMinute >= 1200) {
              arrivalDay += 1;
              arrivalMinute = 480 + (arrivalMinute - 1200);
            }
            next.partOrders.push({
              id: makeId('po'),
              partId: item.partId,
              quantity: item.qty,
              totalCost: unitEff * item.qty,
              arrivalDay,
              arrivalMinute,
            });
          }
        }
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          express
            ? 'Peças em falta entregues em stock! Já podes colocar as viaturas nas baías.'
            : 'Encomenda das peças em falta enviada ao fornecedor.'
        );
        soundFx.cash(next.soundEnabled);
        return next;
      });
    },
    []
  );

  const handleBuyEquipment = useCallback((equipmentId: EquipmentId) => {
    setState((prev) => {
      const def = EQUIPMENT_CATALOG[equipmentId];
      if (!def || prev.equipment.includes(equipmentId) || prev.cash < def.cost) return prev;
      const next: GameState = structuredClone(prev);
      recordFinance(next, 'DESPESA', 'Maquinaria', `Aquisição: ${def.name}`, def.cost);
      next.equipment.push(equipmentId);
      next.reputation = Math.min(100, next.reputation + 2);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Nova maquinaria instalada: ${def.name} (+2 Reputação).`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  const handleUnlockBay = useCallback((bayId: string) => {
    setState((prev) => {
      const bay = prev.bays.find((b) => b.id === bayId);
      if (!bay || bay.unlocked) return prev;
      const cost = FACILITY_UPGRADES.bayUnlockCosts[bay.index];
      if (prev.cash < cost) return prev;
      const next: GameState = structuredClone(prev);
      const target = next.bays.find((b) => b.id === bayId)!;
      target.unlocked = true;
      recordFinance(next, 'DESPESA', 'Expansão', `Obras Baía #${target.index + 1}`, cost);
      next.reputation = Math.min(100, next.reputation + 3);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Baía #${target.index + 1} inaugurada e pronta a operar!`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  const handleUpgradeBayLift = useCallback((bayId: string, nextTier: LiftTier) => {
    setState((prev) => {
      const lift = LIFT_CATALOG[nextTier];
      if (prev.cash < lift.upgradeCost) return prev;
      const next: GameState = structuredClone(prev);
      const target = next.bays.find((b) => b.id === bayId);
      if (!target || !target.unlocked) return prev;
      target.liftTier = nextTier;
      recordFinance(
        next,
        'DESPESA',
        'Equipamento',
        `${lift.name} na Baía #${target.index + 1}`,
        lift.upgradeCost
      );
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Baía #${target.index + 1} atualizada para ${lift.name}.`
      );
      soundFx.wrench(next.soundEnabled);
      return next;
    });
  }, []);

  const handleExpandShowroom = useCallback((targetSlots: number) => {
    setState((prev) => {
      const cost = FACILITY_UPGRADES.showroomUpgradeCosts[targetSlots];
      if (!cost || prev.maxShowroomSlots >= targetSlots || prev.cash < cost) return prev;
      const next: GameState = structuredClone(prev);
      next.maxShowroomSlots = targetSlots;
      recordFinance(
        next,
        'DESPESA',
        'Expansão',
        `Ampliação do Stand para ${targetSlots} lugares`,
        cost
      );
      next.reputation = Math.min(100, next.reputation + 3);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Stand ampliado para ${targetSlots} viaturas em exposição!`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  // --- TEAM MANAGEMENT ---
  const handleUpdateEmployeeShift = useCallback((empId: string, shift: ShiftType) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === empId ? { ...e, shift } : e)),
    }));
  }, []);

  const handleUpdateEmployeeRest = useCallback((empId: string, restPattern: RestDayPattern) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === empId ? { ...e, restPattern } : e)),
    }));
  }, []);

  const handleUpdateEmployeeSalary = useCallback((empId: string, monthlySalary: number) => {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === empId ? { ...e, monthlySalary } : e)),
    }));
  }, []);

  const handleAssignEmployeeBay = useCallback((empId: string, bayId: string | null) => {
    setState((prev) => {
      const next: GameState = structuredClone(prev);
      const emp = next.employees.find((e) => e.id === empId);
      if (!emp) return prev;

      if (emp.assignedBayId) {
        const oldBay = next.bays.find((b) => b.id === emp.assignedBayId);
        if (oldBay) oldBay.assignedEmployeeId = null;
      }

      if (bayId) {
        const targetBay = next.bays.find((b) => b.id === bayId);
        if (targetBay) {
          if (targetBay.assignedEmployeeId) {
            const displaced = next.employees.find((e) => e.id === targetBay.assignedEmployeeId);
            if (displaced) displaced.assignedBayId = null;
          }
          targetBay.assignedEmployeeId = emp.id;
          emp.assignedBayId = targetBay.id;
        }
      } else {
        emp.assignedBayId = null;
      }
      return next;
    });
  }, []);

  const handleFireEmployee = useCallback((empId: string) => {
    setState((prev) => {
      if (prev.employees.length <= 1) return prev;
      const next: GameState = structuredClone(prev);
      const emp = next.employees.find((e) => e.id === empId);
      if (!emp) return prev;
      if (emp.assignedBayId) {
        const bay = next.bays.find((b) => b.id === emp.assignedBayId);
        if (bay) bay.assignedEmployeeId = null;
      }
      next.employees = next.employees.filter((e) => e.id !== empId);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `${emp.name} saiu da equipa.`
      );
      return next;
    });
  }, []);

  const handleHireCandidate = useCallback((candId: string) => {
    setState((prev) => {
      const cand = prev.candidates.find((c) => c.id === candId);
      if (!cand || prev.cash < cand.hiringFee) return prev;
      const next: GameState = structuredClone(prev);
      recordFinance(next, 'DESPESA', 'Recrutamento', `Contratação: ${cand.name}`, cand.hiringFee);

      const freeBay = isMechanicRole(cand.role)
        ? next.bays.find((b) => b.unlocked && !b.assignedEmployeeId)
        : undefined;

      const newEmp: Employee = {
        id: makeId('emp'),
        name: cand.name,
        role: cand.role,
        skill: cand.skill,
        quality: cand.quality,
        monthlySalary: cand.expectedSalary,
        expectedSalary: cand.expectedSalary,
        shift: 'INTEIRO',
        restPattern: 'FIM_SEMANA',
        morale: 85,
        fatigue: 5,
        assignedBayId: freeBay ? freeBay.id : null,
        hiredDay: next.day,
        completedJobs: 0,
      };
      if (freeBay) freeBay.assignedEmployeeId = newEmp.id;

      next.employees.push(newEmp);
      next.candidates = next.candidates.filter((c) => c.id !== candId);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `${newEmp.name} juntou-se à equipa!`
      );
      soundFx.accept(next.soundEnabled);
      return next;
    });
  }, []);

  const handleRefreshCandidates = useCallback(() => {
    setState((prev) => {
      if (prev.cash < 250) return prev;
      const next: GameState = structuredClone(prev);
      recordFinance(next, 'DESPESA', 'Recrutamento', 'Anúncio de novos candidatos', 250);
      next.candidates = generateCandidatePool(next.day, next.employees);
      return next;
    });
  }, []);

  const handleTrainEmployee = useCallback((empId: string, stat: 'skill' | 'quality') => {
    setState((prev) => {
      const emp = prev.employees.find((e) => e.id === empId);
      if (!emp) return prev;
      const currentVal = stat === 'skill' ? emp.skill : emp.quality;
      if (currentVal >= 5) return prev;
      const cost = getTrainingCost(currentVal);
      if (prev.cash < cost) return prev;

      const next: GameState = structuredClone(prev);
      const target = next.employees.find((e) => e.id === empId)!;
      recordFinance(
        next,
        'DESPESA',
        'Formação',
        `Curso de ${stat === 'skill' ? 'Rapidez/Competência' : 'Qualidade'} — ${target.name}`,
        cost
      );
      if (stat === 'skill') target.skill = Math.min(5, target.skill + 1);
      else target.quality = Math.min(5, target.quality + 1);
      target.morale = Math.min(100, target.morale + 6);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `${target.name} concluiu formação e subiu ${stat === 'skill' ? 'Competência' : 'Qualidade'} para nível ${stat === 'skill' ? target.skill : target.quality}/5.`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  const handleBoostEmployeeMorale = useCallback((empId: string) => {
    setState((prev) => {
      if (prev.cash < 180) return prev;
      const emp = prev.employees.find((e) => e.id === empId);
      if (!emp) return prev;

      const next: GameState = structuredClone(prev);
      const target = next.employees.find((e) => e.id === empId)!;
      recordFinance(next, 'DESPESA', 'Equipa', `Prémio & Descanso — ${target.name}`, 180);
      target.morale = Math.min(100, target.morale + 25);
      target.fatigue = Math.max(0, target.fatigue - 45);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `${target.name} recebeu prémio de produtividade (Moral ${Math.round(target.morale)}%, Fadiga ${Math.round(target.fatigue)}%).`
      );
      soundFx.accept(next.soundEnabled);
      return next;
    });
  }, []);

  const handleUpdateAutoRestock = useCallback((patch: Partial<AutoRestockSettings>) => {
    setState((prev) => ({
      ...prev,
      autoRestock: {
        ...(prev.autoRestock || DEFAULT_AUTO_RESTOCK),
        ...patch,
      },
    }));
  }, []);

  const handleUpdateAutomation = useCallback((patch: Partial<AutomationSettings>) => {
    setState((prev) => ({
      ...prev,
      automation: {
        ...(prev.automation || DEFAULT_AUTOMATION),
        ...patch,
      },
    }));
  }, []);

  const handleEnableFullAutopilot = useCallback(() => {
    setState((prev) => {
      const next: GameState = structuredClone(prev);
      next.autoAssignBays = true;
      next.autoAdvanceDays = true;
      next.autoRestock = {
        ...(next.autoRestock || DEFAULT_AUTO_RESTOCK),
        enabled: true,
        mode: 'STOCK_MINIMO',
      };
      next.automation = {
        ...(next.automation || DEFAULT_AUTOMATION),
        autoQuotes: true,
        autoTowDispatch: true,
        autoWarrantyHonor: true,
        autoAssignMechanics: true,
        autoStandRestore: true,
        autoStandTuning: true,
        autoStandList: true,
        autoStandSell: true,
        autoAuctionBuy: true,
      };
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        'Piloto Automático Total ativado! Toda a equipa em turno passa a gerir a oficina e o stand.'
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  // --- FINANCES, FLEETS, BANK LOANS & MARKETING ---
  const handleSignFleetContract = useCallback((contractId: FleetContractId) => {
    setState((prev) => {
      const def = FLEET_CONTRACTS_CATALOG[contractId];
      if (!def) return prev;
      if (prev.fleetContracts.some((f) => f.id === contractId)) return prev;
      if (prev.reputation < def.minReputation) return prev;
      if (prev.bays.filter((b) => b.unlocked).length < def.minBays) return prev;
      if (!def.requiredEquipment.every((eq) => prev.equipment.includes(eq))) return prev;

      const next: GameState = structuredClone(prev);
      next.fleetContracts.push({
        id: contractId,
        signedDay: next.day,
        lastDispatchedDay: next.day - def.dispatchIntervalDays,
        completedVehicles: 0,
      });
      next.reputation = Math.min(100, next.reputation + 2);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Contrato de Frota assinado com ${def.companyName}! Avença de ${formatEUR(def.dailyRetainer)}/dia.`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  const handleCancelFleetContract = useCallback((contractId: FleetContractId) => {
    setState((prev) => {
      const def = FLEET_CONTRACTS_CATALOG[contractId];
      if (!prev.fleetContracts.some((f) => f.id === contractId)) return prev;
      const next: GameState = structuredClone(prev);
      next.fleetContracts = next.fleetContracts.filter((f) => f.id !== contractId);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `Contrato de frota com ${def?.companyName || contractId} rescindido.`
      );
      return next;
    });
  }, []);

  const handleTakeLoan = useCallback((offerId: LoanOfferId) => {
    setState((prev) => {
      const offer = LOAN_OFFERS[offerId];
      if (!offer || prev.activeLoans.length >= 2) return prev;
      const next: GameState = structuredClone(prev);
      const totalRepayable = Math.round(offer.principal * (1 + offer.interestRate));
      const dailyPayment = offer.dailyPayment;
      next.activeLoans.push({
        id: makeId('loan'),
        offerId,
        name: offer.name,
        principal: offer.principal,
        totalRepayable,
        remainingBalance: totalRepayable,
        dailyPayment,
        daysRemaining: offer.termDays,
        takenDay: next.day,
      });
      recordFinance(
        next,
        'RECEITA',
        'Banco',
        `Crédito Bancário: ${offer.name}`,
        offer.principal
      );
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Crédito de ${formatEUR(offer.principal)} creditado em conta (${formatEUR(dailyPayment)}/dia).`
      );
      soundFx.cash(next.soundEnabled);
      return next;
    });
  }, []);

  const handlePayOffLoan = useCallback((loanId: string) => {
    setState((prev) => {
      const loan = prev.activeLoans.find((l) => l.id === loanId);
      if (!loan || prev.cash < loan.remainingBalance) return prev;
      const next: GameState = structuredClone(prev);
      const target = next.activeLoans.find((l) => l.id === loanId)!;
      recordFinance(
        next,
        'DESPESA',
        'Banco',
        `Liquidação antecipada: ${target.name}`,
        target.remainingBalance
      );
      next.activeLoans = next.activeLoans.filter((l) => l.id !== loanId);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Empréstimo "${target.name}" liquidado na totalidade!`
      );
      soundFx.complete(next.soundEnabled);
      return next;
    });
  }, []);

  const handleStartMarketing = useCallback((campaignId: MarketingCampaignId) => {
    setState((prev) => {
      const def = MARKETING_CAMPAIGNS[campaignId];
      if (!def || prev.cash < def.cost || prev.marketingCampaign) return prev;

      const next: GameState = structuredClone(prev);
      recordFinance(next, 'DESPESA', 'Marketing', `Campanha: ${def.name}`, def.cost);
      next.marketingCampaign = {
        id: campaignId,
        name: def.name,
        startedDay: next.day,
        endsDay: next.day + def.durationDays - 1,
      };
      next.reputation = Math.min(100, next.reputation + def.repBonusOnStart);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Campanha "${def.name}" lançada por ${def.durationDays} dias (+${def.repBonusOnStart} Reputação)!`
      );
      soundFx.accept(next.soundEnabled);
      return next;
    });
  }, []);

  // --- AUCTION / STAND / WARRANTIES ---
  const handleInspectAuctionCar = useCallback((auctionId: string) => {
    setState((prev) => {
      if (!prev.equipment.includes('diagnostico_obd')) return prev;
      soundFx.wrench(prev.soundEnabled);
      return {
        ...prev,
        auctionCars: prev.auctionCars.map((ac) =>
          ac.id === auctionId ? { ...ac, inspectedWithObd: true } : ac
        ),
      };
    });
  }, []);

  const handleBuyAuctionCar = useCallback((auctionId: string) => {
    setState((prev) => {
      const ac = prev.auctionCars.find((a) => a.id === auctionId);
      if (!ac || prev.cash < ac.purchasePrice) return prev;
      const next: GameState = structuredClone(prev);
      recordFinance(
        next,
        'DESPESA',
        'Compra Stand',
        `Leilão: ${ac.car.brand} ${ac.car.model}`,
        ac.purchasePrice
      );

      const allFaults = [...ac.visibleFaultIds, ...ac.hiddenFaultIds];
      const newShowroomCar: ShowroomCar = {
        id: makeId('stand'),
        car: ac.car,
        purchaseCost: ac.purchasePrice,
        repairSpend: 0,
        pendingFaultIds: allFaults,
        fixedFaultIds: [],
        repairQuality: 0,
        stage1Tuned: false,
        tuningUpgrades: [],
        isClassicSpecial: Boolean(ac.isClassicSpecial),
        status: 'NA_OFICINA',
        askingPrice: ac.estimatedRestoredValue,
        marketValue: ac.estimatedRestoredValue,
        warrantyPlan: 'MESES_12',
        daysOnStand: 0,
        activeOffer: null,
      };

      next.showroomCars = [newShowroomCar, ...next.showroomCars];
      next.auctionCars = next.auctionCars.filter((a) => a.id !== auctionId);
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Compraste ${ac.car.brand} ${ac.car.model} no leilão (${allFaults.length} avaria(s) para restaurar).`
      );
      soundFx.cash(next.soundEnabled);
      return next;
    });
  }, []);

  const handleRefreshAuction = useCallback(() => {
    setState((prev) => {
      if (prev.cash < 300) return prev;
      const next: GameState = structuredClone(prev);
      recordFinance(next, 'DESPESA', 'Leilão', 'Pesquisa de novo lote de leilão', 300);
      next.auctionCars = generateAuctionBatch(next.day);
      return next;
    });
  }, []);

  const handleSendStandCarToRepair = useCallback((showroomCarId: string) => {
    setState((prev) => {
      const sc = prev.showroomCars.find((c) => c.id === showroomCarId);
      if (!sc || sc.pendingFaultIds.length === 0) return prev;
      const alreadyQueued = prev.orders.some(
        (o) =>
          o.standCarId === showroomCarId &&
          (o.status === 'ESPERA' || o.status === 'EM_REPARACAO')
      );
      if (alreadyQueued) return prev;

      const next: GameState = structuredClone(prev);
      const targetCar = next.showroomCars.find((c) => c.id === showroomCarId)!;
      const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice(
        targetCar.pendingFaultIds,
        targetCar.car.tier
      );
      targetCar.repairSpend += partsCost;

      const order: RepairOrder = {
        id: makeId('ord'),
        source: 'STAND_RESTAURO',
        status: 'ESPERA',
        car: targetCar.car,
        customerName: 'Restauro Stand Próprio',
        faultIds: [...targetCar.pendingFaultIds],
        agreedPrice: 0,
        partsCostAtQuote: partsCost,
        partsReserved: false,
        progress: 0,
        totalWorkHours,
        qualityScore: 0,
        bayId: null,
        createdDay: next.day,
        standCarId: targetCar.id,
      };
      next.orders = [order, ...next.orders];
      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'info',
        `${targetCar.car.brand} ${targetCar.car.model} enviado para restauro na Oficina.`
      );
      soundFx.wrench(next.soundEnabled);
      return next;
    });
  }, []);

  const handleSendStandCarToTuning = useCallback(
    (showroomCarId: string, upgradeId: TuningUpgradeId) => {
      setState((prev) => {
        const next: GameState = structuredClone(prev);
        const ok = queueStandTuningInPlace(next, showroomCarId, upgradeId);
        if (!ok) return prev;
        soundFx.wrench(next.soundEnabled);
        return next;
      });
    },
    []
  );

  const handleUpdateStandCarListing = useCallback(
    (showroomCarId: string, askingPrice: number, warrantyPlan: WarrantyPlanId) => {
      setState((prev) => ({
        ...prev,
        showroomCars: prev.showroomCars.map((c) =>
          c.id === showroomCarId ? { ...c, askingPrice, warrantyPlan } : c
        ),
      }));
    },
    []
  );

  const handleToggleStandCarListed = useCallback((showroomCarId: string, list: boolean) => {
    setState((prev) => {
      const listedCount = prev.showroomCars.filter((c) => c.status === 'NO_STAND').length;
      if (list && listedCount >= prev.maxShowroomSlots) return prev;

      const next: GameState = structuredClone(prev);
      const sc = next.showroomCars.find((c) => c.id === showroomCarId);
      if (!sc) return prev;
      sc.status = list ? 'NO_STAND' : sc.pendingFaultIds.length === 0 ? 'PRONTO_A_ANUNCIAR' : 'NA_OFICINA';
      sc.activeOffer = null;
      if (list) {
        next.notifications = pushNotification(
          next.notifications,
          next.day,
          next.minuteOfDay,
          'success',
          `${sc.car.brand} ${sc.car.model} colocado à venda no Stand por ${formatEUR(sc.askingPrice)}.`
        );
        soundFx.accept(next.soundEnabled);
      }
      return next;
    });
  }, []);

  const handleAcceptOffer = useCallback((showroomCarId: string) => {
    setState((prev) => {
      const sc = prev.showroomCars.find((c) => c.id === showroomCarId);
      if (!sc || !sc.activeOffer) return prev;

      const next: GameState = structuredClone(prev);
      const target = next.showroomCars.find((c) => c.id === showroomCarId)!;
      const offer = target.activeOffer!;
      const plan = WARRANTY_PLANS[target.warrantyPlan];

      recordFinance(
        next,
        'RECEITA',
        'Venda Stand',
        `Venda ${target.car.brand} ${target.car.model} a ${offer.buyerName}`,
        offer.offeredPrice
      );

      const newWarranty: ActiveWarranty = {
        id: makeId('war'),
        car: target.car,
        buyerName: offer.buyerName,
        soldPrice: offer.offeredPrice,
        soldDay: next.day,
        durationDays: plan.durationDays,
        planId: target.warrantyPlan,
        repairQuality: target.repairQuality || 72,
        unfixedFaultCount: target.pendingFaultIds.length,
        claimsCount: 0,
        status: plan.durationDays > 0 ? 'ATIVA' : 'EXPIRADA',
      };

      next.warranties = [newWarranty, ...next.warranties];
      next.showroomCars = next.showroomCars.filter((c) => c.id !== showroomCarId);
      next.todayStats.carsSold += 1;
      next.totalCarsSold += 1;
      next.reputation = Math.min(100, next.reputation + (target.pendingFaultIds.length === 0 ? 3 : 0));

      next.notifications = pushNotification(
        next.notifications,
        next.day,
        next.minuteOfDay,
        'success',
        `Vendido! ${target.car.brand} ${target.car.model} por ${formatEUR(offer.offeredPrice)} (${plan.label}).`
      );
      soundFx.cash(next.soundEnabled);
      return next;
    });
  }, []);

  const handleRejectOffer = useCallback((showroomCarId: string) => {
    setState((prev) => ({
      ...prev,
      showroomCars: prev.showroomCars.map((c) =>
        c.id === showroomCarId ? { ...c, activeOffer: null } : c
      ),
    }));
  }, []);

  const handleResolveWarrantyClaim = useCallback(
    (claimId: string, action: 'OFICINA' | 'EXTERNO' | 'RECUSAR') => {
      setState((prev) => {
        const claim = prev.warrantyClaims.find((c) => c.id === claimId);
        if (!claim) return prev;
        if (action === 'EXTERNO' && prev.cash < claim.externalRepairCost) return prev;

        const next: GameState = structuredClone(prev);
        const w = next.warranties.find((wr) => wr.id === claim.warrantyId);
        next.warrantyClaims = next.warrantyClaims.filter((c) => c.id !== claimId);

        if (action === 'OFICINA') {
          if (w) w.status = 'EM_OFICINA';
          const { partsCost, totalWorkHours } = calculateFaultsCostAndFairPrice(
            [claim.faultId],
            claim.car.tier
          );
          const warrantyOrder: RepairOrder = {
            id: makeId('ord'),
            source: 'GARANTIA',
            status: 'ESPERA',
            car: claim.car,
            customerName: `Garantia · ${claim.buyerName}`,
            faultIds: [claim.faultId],
            agreedPrice: 0,
            partsCostAtQuote: partsCost,
            partsReserved: false,
            progress: 0,
            totalWorkHours,
            qualityScore: 0,
            bayId: null,
            createdDay: next.day,
            warrantyId: claim.warrantyId,
          };
          next.orders = [warrantyOrder, ...next.orders];
          next.notifications = pushNotification(
            next.notifications,
            next.day,
            next.minuteOfDay,
            'info',
            `Garantia aceite: ${claim.car.brand} entrou na lista prioritária da Oficina.`
          );
          soundFx.accept(next.soundEnabled);
        } else if (action === 'EXTERNO') {
          if (w) w.status = 'ATIVA';
          recordFinance(
            next,
            'DESPESA',
            'Garantia',
            `Reparação externa garantia ${claim.car.brand} ${claim.car.model}`,
            claim.externalRepairCost
          );
          next.notifications = pushNotification(
            next.notifications,
            next.day,
            next.minuteOfDay,
            'info',
            `Garantia liquidada via parceiro externo (${formatEUR(claim.externalRepairCost)}).`
          );
          soundFx.cash(next.soundEnabled);
        } else {
          if (w) w.status = 'RECUSADA';
          next.reputation = Math.max(0, next.reputation - 12);
          next.notifications = pushNotification(
            next.notifications,
            next.day,
            next.minuteOfDay,
            'danger',
            `Garantia recusada a ${claim.buyerName}. A reputação da AutoMestre caiu 12 pontos!`
          );
          soundFx.reject(next.soundEnabled);
        }
        return next;
      });
    },
    []
  );

  // Title Menu Phase
  if (state.phase === 'TITLE_MENU') {
    return (
      <TitleScreen
        hasSavedGame={hasSavedGame}
        onStartNewGame={handleStartNewGame}
        onContinueGame={handleContinueGame}
      />
    );
  }

  const pendingQuotesCount = state.quotes.filter((q) => !q.feedback).length;
  const roadsideCount = state.roadsideCalls.length;
  const waitingCount = state.orders.filter((o) => o.status === 'ESPERA').length;
  const activeOffersCount = state.showroomCars.filter((c) => Boolean(c.activeOffer)).length;
  const dailyUpkeep = calculateDailyUpkeep(state);

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'OFICINA',
      label: 'Oficina',
      icon: Wrench,
      count: waitingCount > 0 ? waitingCount : undefined,
    },
    {
      id: 'RECECAO',
      label: 'Receção & Reboque',
      icon: ClipboardList,
      count: pendingQuotesCount + roadsideCount > 0 ? pendingQuotesCount + roadsideCount : undefined,
    },
    {
      id: 'ARMAZEM',
      label: 'Armazém & Máquinas',
      icon: Package,
    },
    {
      id: 'EQUIPA',
      label: 'Equipa & Automação',
      icon: Users,
    },
    {
      id: 'STAND',
      label: 'Stand & Garantias',
      icon: Car,
      count:
        state.warrantyClaims.length + activeOffersCount > 0
          ? state.warrantyClaims.length + activeOffersCount
          : undefined,
    },
    {
      id: 'FINANCAS',
      label: 'Finanças & Frotas',
      icon: Landmark,
      count: state.fleetContracts.length > 0 ? state.fleetContracts.length : undefined,
    },
  ];

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#141922] text-slate-100 border-r border-slate-800">
      {/* Brand & Mobile Close */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectTab('OFICINA')}
          className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap cursor-pointer"
        >
          AutoMestre
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fechar menu lateral"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Live Business Summary inside Sidebar */}
      <div className="px-5 py-4 border-b border-slate-800/80 space-y-3 shrink-0">
        <div>
          <div className="text-[11px] text-slate-400">Saldo Disponível</div>
          <div
            className={`font-mono text-xl font-bold tabular-nums mt-0.5 ${
              state.cash < 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {formatEUR(state.cash)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div>
            <div className="text-[11px] text-slate-400">
              Dia {state.day} · {getWeekdayName(state.day).slice(0, 3)}
            </div>
            <div className="font-mono font-bold text-[#FB923C] tabular-nums mt-0.5">
              {formatTime(state.minuteOfDay)}
              {state.phase === 'PAUSED' && (
                <span className="ml-1.5 text-[10px] font-sans text-amber-300">Pausado</span>
              )}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Reputação</div>
            <div className="font-mono font-bold text-white tabular-nums mt-0.5">
              {state.reputation}/100
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
          Custos fixos: {formatEUR(dailyUpkeep.total)}/dia
        </div>
      </div>

      {/* Primary Section Navigation Buttons */}
      <nav
        aria-label="Menu lateral da oficina"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-500">
          Gestão
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-white' : 'text-[#FB923C]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* All Simulation & Utility Controls in Sidebar Footer */}
      <div className="p-4 border-t border-slate-800/80 space-y-2.5 shrink-0 bg-[#10151E]">
        <div className="text-[11px] font-semibold text-slate-500">Controlo do Tempo</div>

        {/* Play / Pause Primary Button */}
        <button
          type="button"
          onClick={handleTogglePause}
          className={`w-full py-2.5 px-3 text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
            state.phase === 'PAUSED'
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          {state.phase === 'PAUSED' ? (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>Retomar Simulação</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>Pausar Simulação</span>
            </>
          )}
        </button>

        {/* Speed Selector */}
        <div className="grid grid-cols-3 gap-1.5">
          {([1, 2, 3] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => handleSetSpeed(sp)}
              aria-label={`Velocidade ${sp}x`}
              className={`py-2 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                state.speed === sp && state.phase === 'PLAYING'
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-[#161C27] text-slate-300 border-slate-800 hover:text-white hover:border-slate-700'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>

        {/* Advance +1 Hour */}
        <button
          type="button"
          onClick={() =>
            setState((prev) => ({
              ...prev,
              minuteOfDay: Math.min(1190, prev.minuteOfDay + 60),
            }))
          }
          className="w-full py-2 px-3 text-xs font-semibold rounded-lg border border-slate-800 bg-[#161C27] text-slate-200 hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5 text-[#FB923C]" />
          <span>Avançar +1 Hora</span>
        </button>

        {/* Sound & Main Menu Row */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={handleToggleSound}
            className="py-2 px-2.5 text-xs font-medium rounded-lg border border-slate-800 bg-[#161C27] text-slate-300 hover:text-white hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {state.soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Som</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                <span>Mudo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setState((prev) => ({ ...prev, phase: 'TITLE_MENU' }));
            }}
            className="py-2 px-2.5 text-xs font-medium rounded-lg border border-slate-800 bg-[#161C27] text-slate-300 hover:text-white hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F5F7] text-[#12161E]">
      {/* Desktop Persistent Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Compact Header Trigger */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#141922] text-white border-b border-slate-800 px-4 h-14 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu lateral"
          className="inline-flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
        >
          <Menu className="w-5 h-5 text-[#FB923C]" />
          <span className="font-display text-xl font-bold tracking-tight">AutoMestre</span>
        </button>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span className={state.cash < 0 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
            {formatEUR(state.cash)}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-[#FB923C] font-bold">
            D{state.day} {formatTime(state.minuteOfDay)}
          </span>
        </div>
      </div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/65"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 min-w-0 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'OFICINA' && (
          <OficinaView
            state={state}
            onStartOrder={handleStartOrder}
            onAssignMechanicToBay={handleAssignMechanicToBay}
            onQuickBuyMissingParts={handleQuickBuyMissingParts}
            onToggleAutoAssign={() =>
              setState((prev) => ({ ...prev, autoAssignBays: !prev.autoAssignBays }))
            }
            onNavigate={setActiveTab}
            onAcceptOffer={handleAcceptOffer}
            onRejectOffer={handleRejectOffer}
          />
        )}

        {activeTab === 'RECECAO' && (
          <ReceptionView
            state={state}
            onUpdateQuotePrice={handleUpdateQuotePrice}
            onSubmitQuote={handleSubmitQuote}
            onDeclineQuote={handleDeclineQuote}
            onDismissQuoteFeedback={handleDismissQuoteFeedback}
            onDispatchTow={handleDispatchTow}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'ARMAZEM' && (
          <WarehouseView
            state={state}
            onOrderPart={handleOrderPart}
            onQuickBuyMissingParts={handleQuickBuyMissingParts}
            onUpdateAutoRestock={handleUpdateAutoRestock}
            onBuyEquipment={handleBuyEquipment}
            onUnlockBay={handleUnlockBay}
            onUpgradeBayLift={handleUpgradeBayLift}
            onExpandShowroom={handleExpandShowroom}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'EQUIPA' && (
          <TeamView
            state={state}
            onUpdateEmployeeShift={handleUpdateEmployeeShift}
            onUpdateEmployeeRest={handleUpdateEmployeeRest}
            onUpdateEmployeeSalary={handleUpdateEmployeeSalary}
            onAssignEmployeeBay={handleAssignEmployeeBay}
            onTrainEmployee={handleTrainEmployee}
            onBoostEmployeeMorale={handleBoostEmployeeMorale}
            onFireEmployee={handleFireEmployee}
            onHireCandidate={handleHireCandidate}
            onRefreshCandidates={handleRefreshCandidates}
            onUpdateAutomation={handleUpdateAutomation}
            onUpdateAutoRestock={handleUpdateAutoRestock}
            onToggleAutoAssignBays={() =>
              setState((prev) => ({ ...prev, autoAssignBays: !prev.autoAssignBays }))
            }
            onToggleAutoAdvanceDays={() =>
              setState((prev) => ({ ...prev, autoAdvanceDays: !prev.autoAdvanceDays }))
            }
            onEnableFullAutopilot={handleEnableFullAutopilot}
          />
        )}

        {activeTab === 'STAND' && (
          <StandView
            state={state}
            onInspectAuctionCar={handleInspectAuctionCar}
            onBuyAuctionCar={handleBuyAuctionCar}
            onRefreshAuction={handleRefreshAuction}
            onSendStandCarToRepair={handleSendStandCarToRepair}
            onSendStandCarToTuning={handleSendStandCarToTuning}
            onUpdateStandCarListing={handleUpdateStandCarListing}
            onToggleStandCarListed={handleToggleStandCarListed}
            onAcceptOffer={handleAcceptOffer}
            onRejectOffer={handleRejectOffer}
            onResolveWarrantyClaim={handleResolveWarrantyClaim}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'FINANCAS' && (
          <FinancasView
            state={state}
            onSignFleetContract={handleSignFleetContract}
            onCancelFleetContract={handleCancelFleetContract}
            onTakeLoan={handleTakeLoan}
            onPayOffLoan={handlePayOffLoan}
            onStartMarketing={handleStartMarketing}
          />
        )}
      </main>

      {/* End-of-Day Financial Summary Modal */}
      {state.phase === 'DAY_SUMMARY' && state.lastDaySummary && (
        <DaySummaryModal
          summary={state.lastDaySummary}
          autoAdvance={state.autoAdvanceDays}
          onToggleAutoAdvance={() =>
            setState((prev) => ({ ...prev, autoAdvanceDays: !prev.autoAdvanceDays }))
          }
          onStartNextDay={() => {
            setState((prev) => startNextDay(prev));
            soundFx.accept(state.soundEnabled);
          }}
        />
      )}

      {/* Bankruptcy / Game Over Modal */}
      {state.phase === 'GAME_OVER' && (
        <GameOverModal
          day={state.day}
          totalRepairs={state.totalRepairsCompleted}
          totalCarsSold={state.totalCarsSold}
          difficulty={state.difficulty}
          onRestart={handleStartNewGame}
        />
      )}
    </div>
  );
}
