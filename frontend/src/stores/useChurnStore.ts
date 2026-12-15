import { create } from 'zustand';
import { CREDIT_PERSONAS, EU_PERSONAS } from '../config/datasets';
import { DEFAULT_SAVED_SCENARIOS } from '../config/defaultScenarios';
import { hydrateStateFromUrl } from '../lib/urlState';
import {
  isCreditCustomer,
  type AnyCustomerInput,
  type BenchmarkMetricsResponse,
  type CreditCardCustomerInput,
  type CustomerInput,
  type DatasetId,
  type Geography,
  type ModelId,
  type PredictResponse,
  type SavedScenario,
} from '../types/api';

export type { SavedScenario };

export interface SlotRectSnapshot {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  cw: number;
  ch: number;
}

export interface TransientStageRefs {
  stageMode: 'story' | 'hidden' | 'simulator';
  storyProgress: number;
  storyExit: number;
  explodeFactor: number;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  cardRot: [number, number, number];
  activeLayer: number;
  slotHover: [number, number];
  cardSlotHovered: boolean;
  slotRect: SlotRectSnapshot | null;
}

export interface CustomerPersona {
  id: string;
  sourceId: string;
  actualExited: 0 | 1;
  label: string;
  tag: string;
  customer: AnyCustomerInput;
}

export interface ActualOutcomeRef {
  sourceId: string;
  actualExited: 0 | 1;
}

const LEGACY_HISTORY_STORAGE_KEY = 'aegis-churn-history-v1';
const HISTORY_STORAGE_KEY = 'aegis-churn-history-v2';
const SFX_STORAGE_KEY = 'aegis-sfx-enabled-v1';

function loadInitialSfx(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SFX_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function cloneScenarios(items: SavedScenario[]): SavedScenario[] {
  return items.map((item) => ({
    ...item,
    customer: { ...item.customer },
    prediction: { ...item.prediction },
  }));
}

function normalizeScenarioList(parsed: unknown): SavedScenario[] {
  if (!Array.isArray(parsed)) return [];
  return parsed.slice(0, 12).map((item) => ({
    ...item,
    datasetId: item?.datasetId === 'us_credit' ? 'us_credit' : 'eu_retail',
  })) as SavedScenario[];
}

function loadSavedHistory(): SavedScenario[] {
  if (typeof window === 'undefined') return cloneScenarios(DEFAULT_SAVED_SCENARIOS);
  try {
    const rawV2 = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (rawV2 !== null) {
      return normalizeScenarioList(JSON.parse(rawV2));
    }

    // First-time upgrade from v1: preserve any user-saved snapshots ahead of curated presets
    const rawV1 = window.localStorage.getItem(LEGACY_HISTORY_STORAGE_KEY);
    const legacyItems = rawV1 ? normalizeScenarioList(JSON.parse(rawV1)) : [];
    const seenIds = new Set(legacyItems.map((item) => item.id));
    const seeded = [
      ...legacyItems,
      ...cloneScenarios(DEFAULT_SAVED_SCENARIOS).filter((preset) => !seenIds.has(preset.id)),
    ].slice(0, 12);
    persistHistory(seeded);
    return seeded;
  } catch {
    return cloneScenarios(DEFAULT_SAVED_SCENARIOS);
  }
}

function persistHistory(items: SavedScenario[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export const BANKING_PERSONAS = EU_PERSONAS;

export interface ChurnStoreState {
  transient: TransientStageRefs;

  bootReady: boolean;
  sceneCompiled: boolean;
  stageActive: boolean;
  webglFailed: boolean;
  sfxEnabled: boolean;
  cardFlipped: boolean;
  useOptimalThreshold: boolean;
  activeDatasetId: DatasetId;
  availableDatasets: DatasetId[];
  inferenceMode: 'joblib_full' | 'portable_json';
  playableModels: ModelId[];
  activeModelId: ModelId;
  selectedBenchmarkModelId: ModelId;
  euCustomer: CustomerInput;
  creditCustomer: CreditCardCustomerInput;
  customer: AnyCustomerInput;
  actualOutcome: ActualOutcomeRef | null;
  prediction: PredictResponse | null;
  baselinePrediction: PredictResponse | null;
  predictLoading: boolean;
  predictError: string | null;
  predictNonce: number;
  modalOpen: boolean;
  activeGeoCountry: Geography;
  activeSegmentKey: string;
  metrics: BenchmarkMetricsResponse | null;
  savedScenarios: SavedScenario[];

  setBootReady: (ready: boolean) => void;
  setSceneCompiled: (compiled: boolean) => void;
  setStageActive: (active: boolean) => void;
  setWebglFailed: (failed: boolean) => void;
  toggleSfx: () => void;
  toggleCardFlipped: () => void;
  setUseOptimalThreshold: (useOptimal: boolean) => void;
  setActiveDatasetId: (datasetId: DatasetId) => void;
  setHealthInfo: (
    mode: 'joblib_full' | 'portable_json',
    playable: ModelId[],
    champion: ModelId,
    availableDatasets?: DatasetId[],
  ) => void;
  setActiveModelId: (id: ModelId) => void;
  setSelectedBenchmarkModelId: (id: ModelId) => void;
  updateCustomer: (patch: Record<string, number | string>) => void;
  setCustomerProfile: (
    next: AnyCustomerInput,
    lockBaseline?: boolean,
    outcome?: ActualOutcomeRef | null,
  ) => void;
  setPrediction: (pred: PredictResponse, lockBaseline?: boolean) => void;
  lockCurrentBaseline: () => void;
  setPredictLoading: (loading: boolean) => void;
  setPredictError: (err: string | null) => void;
  retryPredict: () => void;
  setModalOpen: (open: boolean) => void;
  setActiveGeoCountry: (country: Geography) => void;
  setActiveSegmentKey: (key: string) => void;
  setMetrics: (metrics: BenchmarkMetricsResponse) => void;
  saveCurrentScenario: () => void;
  deleteSavedScenario: (id: string) => void;
  clearSavedScenarios: () => void;
  restoreDefaultScenarios: () => void;
}

const hydrated = hydrateStateFromUrl();
const initialDatasetId: DatasetId = hydrated.datasetId ?? 'eu_retail';
const initialEuCustomer: CustomerInput = {
  ...EU_PERSONAS[2].customer,
  ...(hydrated.customer ?? {}),
};
const initialCreditCustomer: CreditCardCustomerInput = {
  ...CREDIT_PERSONAS[1].customer,
  ...((hydrated.creditPatch ?? {}) as Partial<CreditCardCustomerInput>),
};
const initialActiveCustomer: AnyCustomerInput =
  initialDatasetId === 'us_credit' ? initialCreditCustomer : initialEuCustomer;

export const useChurnStore = create<ChurnStoreState>((set, get) => ({
  transient: {
    stageMode: 'story',
    storyProgress: 0,
    storyExit: 0,
    explodeFactor: 0,
    camPos: [0, 0, 7.25],
    camTarget: [0, 0, 0],
    cardRot: [-0.05, -0.2, 0.02],
    activeLayer: 0,
    slotHover: [0, 0],
    cardSlotHovered: false,
    slotRect: null,
  },

  bootReady: false,
  sceneCompiled: false,
  stageActive: true,
  webglFailed: false,
  sfxEnabled: loadInitialSfx(),
  cardFlipped: false,
  useOptimalThreshold: true,
  activeDatasetId: initialDatasetId,
  availableDatasets: ['eu_retail', 'us_credit'],
  inferenceMode: 'joblib_full',
  playableModels: [
    'logreg',
    'sgd',
    'ridge',
    'knn',
    'decision_tree',
    'svm',
    'random_forest',
    'gradient_boosting',
  ],
  activeModelId: hydrated.modelId ?? 'gradient_boosting',
  selectedBenchmarkModelId: 'gradient_boosting',
  euCustomer: initialEuCustomer,
  creditCustomer: initialCreditCustomer,
  customer: initialActiveCustomer,
  actualOutcome:
    initialDatasetId === 'us_credit'
      ? hydrated.creditPatch
        ? null
        : { sourceId: CREDIT_PERSONAS[1].sourceId, actualExited: CREDIT_PERSONAS[1].actualExited }
      : hydrated.customer
        ? null
        : { sourceId: EU_PERSONAS[2].sourceId, actualExited: EU_PERSONAS[2].actualExited },
  prediction: null,
  baselinePrediction: null,
  predictLoading: false,
  predictError: null,
  predictNonce: 0,
  modalOpen: false,
  activeGeoCountry: 'Germany',
  activeSegmentKey: initialDatasetId === 'us_credit' ? 'Blue' : 'Germany',
  metrics: null,
  savedScenarios: loadSavedHistory(),

  setBootReady: (ready) => set({ bootReady: ready }),
  setSceneCompiled: (compiled) => set({ sceneCompiled: compiled }),
  setStageActive: (active) => set({ stageActive: active }),
  setWebglFailed: (failed) => set({ webglFailed: failed }),
  toggleSfx: () =>
    set((s) => {
      const next = !s.sfxEnabled;
      try {
        window.localStorage.setItem(SFX_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions cleanly
      }
      return { sfxEnabled: next };
    }),
  toggleCardFlipped: () => set((s) => ({ cardFlipped: !s.cardFlipped })),
  setUseOptimalThreshold: (useOptimal) => set({ useOptimalThreshold: useOptimal }),
  setActiveDatasetId: (datasetId) =>
    set((s) => {
      if (datasetId === s.activeDatasetId) return s;
      const nextCustomer = datasetId === 'us_credit' ? s.creditCustomer : s.euCustomer;
      return {
        activeDatasetId: datasetId,
        customer: nextCustomer,
        prediction: null,
        baselinePrediction: null,
        actualOutcome: null,
        predictError: null,
        activeSegmentKey: datasetId === 'us_credit' ? 'Blue' : 'Germany',
        activeGeoCountry: 'Germany',
      };
    }),
  setHealthInfo: (mode, playable, champion, availableDatasets) =>
    set((s) => ({
      inferenceMode: mode,
      playableModels: playable,
      ...(availableDatasets ? { availableDatasets } : {}),
      activeModelId: playable.includes(s.activeModelId) ? s.activeModelId : champion,
      selectedBenchmarkModelId: playable.includes(s.selectedBenchmarkModelId)
        ? s.selectedBenchmarkModelId
        : champion,
    })),
  setActiveModelId: (id) => set({ activeModelId: id }),
  setSelectedBenchmarkModelId: (id) => set({ selectedBenchmarkModelId: id }),
  updateCustomer: (patch) =>
    set((s) => {
      if (s.activeDatasetId === 'us_credit' && isCreditCustomer(s.customer)) {
        const nextCredit: CreditCardCustomerInput = {
          ...s.creditCustomer,
          ...(patch as Partial<CreditCardCustomerInput>),
        };
        // Keep Avg_Open_To_Buy and Avg_Utilization_Ratio coupled whenever Credit_Limit or Total_Revolving_Bal changes
        if ('Credit_Limit' in patch || 'Total_Revolving_Bal' in patch) {
          const lim = Math.max(500, nextCredit.Credit_Limit);
          const rev = Math.min(lim, Math.max(0, nextCredit.Total_Revolving_Bal));
          nextCredit.Total_Revolving_Bal = rev;
          nextCredit.Avg_Open_To_Buy = Number(Math.max(0, lim - rev).toFixed(1));
          nextCredit.Avg_Utilization_Ratio = Number((rev / lim).toFixed(3));
        }
        return {
          creditCustomer: nextCredit,
          customer: nextCredit,
          actualOutcome: null,
        };
      }
      const nextEu: CustomerInput = {
        ...s.euCustomer,
        ...(patch as Partial<CustomerInput>),
      };
      return {
        euCustomer: nextEu,
        customer: nextEu,
        actualOutcome: null,
      };
    }),
  setCustomerProfile: (next, lockBaseline = false, outcome = null) =>
    set((s) => {
      const targetDs: DatasetId = isCreditCustomer(next) ? 'us_credit' : 'eu_retail';
      return {
        activeDatasetId: targetDs,
        euCustomer: targetDs === 'eu_retail' ? (next as CustomerInput) : s.euCustomer,
        creditCustomer:
          targetDs === 'us_credit' ? (next as CreditCardCustomerInput) : s.creditCustomer,
        customer: next,
        actualOutcome: outcome,
        ...(lockBaseline ? { baselinePrediction: null } : {}),
      };
    }),
  setPrediction: (pred, lockBaseline = false) =>
    set((s) => ({
      prediction: pred,
      predictError: null,
      predictLoading: false,
      baselinePrediction:
        lockBaseline || s.baselinePrediction === null ? pred : s.baselinePrediction,
    })),
  lockCurrentBaseline: () => {
    const current = get().prediction;
    if (current) {
      set({ baselinePrediction: current });
    }
  },
  setPredictLoading: (loading) => set({ predictLoading: loading }),
  setPredictError: (err) => set({ predictError: err, predictLoading: false }),
  retryPredict: () => set((s) => ({ predictNonce: s.predictNonce + 1, predictError: null })),
  setModalOpen: (open) => set({ modalOpen: open }),
  setActiveGeoCountry: (country) => set({ activeGeoCountry: country }),
  setActiveSegmentKey: (key) => set({ activeSegmentKey: key }),
  setMetrics: (metrics) =>
    set({
      metrics,
      selectedBenchmarkModelId: metrics.champion_model_id,
    }),
  saveCurrentScenario: () => {
    const { activeDatasetId, customer, prediction, savedScenarios } = get();
    if (!prediction) return;
    const label = isCreditCustomer(customer)
      ? `${customer.Customer_Age} · ${customer.Card_Category} · ${customer.Total_Trans_Ct}tx`
      : `${customer.Age} · ${customer.Geography} · ${customer.NumOfProducts}P`;
    const item: SavedScenario = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      datasetId: activeDatasetId,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      label,
      customer: { ...customer },
      prediction,
    };
    const next = [item, ...savedScenarios].slice(0, 12);
    persistHistory(next);
    set({ savedScenarios: next });
  },
  deleteSavedScenario: (id) => {
    const next = get().savedScenarios.filter((s) => s.id !== id);
    persistHistory(next);
    set({ savedScenarios: next });
  },
  clearSavedScenarios: () => {
    persistHistory([]);
    set({ savedScenarios: [] });
  },
  restoreDefaultScenarios: () => {
    const seeded = cloneScenarios(DEFAULT_SAVED_SCENARIOS);
    persistHistory(seeded);
    set({ savedScenarios: seeded });
  },
}));
