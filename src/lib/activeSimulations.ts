import type { SimulationSetup } from "@/components/dashboard/SimulationsView";

const LEGACY_SAVED_SIM_KEY = "simvivor_saved_simulation";
const SAVED_SIMS_KEY = "simvivor_saved_simulations";
const ACTIVE_SIM_ID_KEY = "simvivor_active_simulation_id";

export interface SavedSimulationRecord {
  id: string;
  setup: SimulationSetup;
  seasonName?: string;
  round?: number;
  currentDay?: number;
  tribes?: SimulationSetup["tribes"];
  isMerged?: boolean;
  eliminated?: unknown[];
  logs?: string[];
  winner?: { name: string; image_url?: string } | null;
  roundChallenge?: string;
  alliances?: unknown[];
  relationships?: Record<string, string>;
  advantages?: Record<string, string[]>;
  resumeScores?: Record<string, number>;
  votingHistory?: unknown[];
  tribeHistory?: Record<string, string[]>;
  savedAt?: string;
}

function getSimKeys(scope?: string) {
  const safeScope = (scope || "guest").trim().toLowerCase() || "guest";
  return {
    safeScope,
    simsKey: `simvivor_saved_simulations_${safeScope}`,
    activeIdKey: `simvivor_active_simulation_id_${safeScope}`,
  };
}

function migrateLegacySimulation(scope?: string): SavedSimulationRecord[] {
  if (typeof window === "undefined") return [];
  const { safeScope, simsKey, activeIdKey } = getSimKeys(scope);
  try {
    const existing = localStorage.getItem(simsKey);
    if (existing) {
      const parsed = JSON.parse(existing);
      if (Array.isArray(parsed)) return parsed;
    }
    // Migrate unscoped simulations to the first logged-in user (not guest)
    if (safeScope !== "guest") {
      const unscoped = localStorage.getItem(SAVED_SIMS_KEY);
      if (unscoped) {
        const parsed = JSON.parse(unscoped);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localStorage.setItem(simsKey, JSON.stringify(parsed));
          const oldActive = localStorage.getItem(ACTIVE_SIM_ID_KEY);
          if (oldActive) localStorage.setItem(activeIdKey, oldActive);
          return parsed;
        }
      }
      const legacy = localStorage.getItem(LEGACY_SAVED_SIM_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (parsed && parsed.setup) {
          const migrated: SavedSimulationRecord = {
            ...parsed,
            id: parsed.id || `sim-${Date.now()}`,
          };
          localStorage.setItem(simsKey, JSON.stringify([migrated]));
          localStorage.setItem(activeIdKey, migrated.id);
          return [migrated];
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function listSavedSimulations(scope?: string): SavedSimulationRecord[] {
  return migrateLegacySimulation(scope);
}

export function getSavedSimulation(
  id: string | null | undefined,
  scope?: string
): SavedSimulationRecord | null {
  if (!id) return null;
  const list = listSavedSimulations(scope);
  return list.find((s) => s.id === id) ?? null;
}

export function upsertSavedSimulation(
  record: SavedSimulationRecord,
  scope?: string
): SavedSimulationRecord[] {
  const { simsKey, activeIdKey } = getSimKeys(scope);
  const list = listSavedSimulations(scope);
  const idx = list.findIndex((s) => s.id === record.id);
  const next =
    idx >= 0
      ? list.map((s, i) => (i === idx ? record : s))
      : [record, ...list];
  try {
    localStorage.setItem(simsKey, JSON.stringify(next));
    localStorage.setItem(activeIdKey, record.id);
  } catch {
    // Free up space from legacy keys and older simulations' logs
    try {
      localStorage.removeItem(LEGACY_SAVED_SIM_KEY);
      localStorage.removeItem(SAVED_SIMS_KEY);
    } catch {
      // Ignore
    }
    const slimNext = next.map((s) =>
      s.id === record.id
        ? { ...s, logs: (s.logs || []).slice(0, 30) }
        : { ...s, logs: (s.logs || []).slice(0, 10) }
    );
    try {
      localStorage.setItem(simsKey, JSON.stringify(slimNext));
      localStorage.setItem(activeIdKey, record.id);
      return slimNext;
    } catch {
      const minimalNext = next.map((s) =>
        s.id === record.id
          ? { ...s, logs: [] }
          : { ...s, logs: [], votingHistory: [], conversations: [] }
      );
      try {
        localStorage.setItem(simsKey, JSON.stringify(minimalNext));
        localStorage.setItem(activeIdKey, record.id);
        return minimalNext;
      } catch {
        const onlyCurrent = [{ ...record, logs: [] }];
        localStorage.setItem(simsKey, JSON.stringify(onlyCurrent));
        localStorage.setItem(activeIdKey, record.id);
        return onlyCurrent;
      }
    }
  }
  return next;
}

export function deleteSavedSimulation(
  id: string,
  scope?: string
): SavedSimulationRecord[] {
  const { simsKey, activeIdKey } = getSimKeys(scope);
  const list = listSavedSimulations(scope).filter((s) => s.id !== id);
  try {
    localStorage.setItem(simsKey, JSON.stringify(list));
    if (localStorage.getItem(activeIdKey) === id) {
      if (list[0]) {
        localStorage.setItem(activeIdKey, list[0].id);
      } else {
        localStorage.removeItem(activeIdKey);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return list;
}

export function getActiveSimulationId(scope?: string): string | null {
  if (typeof window === "undefined") return null;
  const { activeIdKey } = getSimKeys(scope);
  try {
    const id = localStorage.getItem(activeIdKey);
    if (id) return id;
    const list = listSavedSimulations(scope);
    return list[0]?.id ?? null;
  } catch {
    return null;
  }
}

export function setActiveSimulationId(
  id: string | null,
  scope?: string
): void {
  if (typeof window === "undefined") return;
  const { activeIdKey } = getSimKeys(scope);
  try {
    if (id) {
      localStorage.setItem(activeIdKey, id);
    } else {
      localStorage.removeItem(activeIdKey);
    }
  } catch {
    // Ignore storage errors
  }
}
