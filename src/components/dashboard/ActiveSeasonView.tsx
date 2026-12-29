"use client";

import React, { useState, useEffect } from "react";
import { ConfirmModal, Toast } from "../ui/ConfirmModal";
import ChallengeMinigameModal from "./ChallengeMinigameModal";
import {
  Flame,
  ArrowLeft,
  ArrowRight,
  Trophy,
  Shield,
  Play,
  Save,
  Trash2,
  Check,
  Sliders,
  Users,
  Sparkles,
  Shuffle,
  MessageSquare,
  Heart,
  RotateCcw,
} from "lucide-react";
import type { SimulationSetup } from "./SimulationsView";
import type { CharacterRecord } from "./CharactersView";
import { LOCATIONS, LOCATION_THEMES, DEFAULT_LOCATION_THEME } from "./locations";

import {
  getActiveSimulationId,
  getSavedSimulation,
  upsertSavedSimulation,
} from "@/lib/activeSimulations";

interface ActiveSeasonViewProps {
  setup: SimulationSetup | null;
  simulationId?: string | null;
  simScope?: string;
  onStartNew: () => void;
  onBack?: () => void;
  onDeleteSimulation?: () => void;
}

export default function ActiveSeasonView({
  setup,
  simulationId,
  simScope,
  onStartNew,
  onBack,
  onDeleteSimulation,
}: ActiveSeasonViewProps) {
  const [round, setRound] = useState(1);
  const [tribes, setTribes] = useState(() => {
    if (!setup) return [];
    const seen = new Set<string>();
    return setup.tribes.map((t) => ({
      ...t,
      members: t.members.filter((m) => {
        if (seen.has(m.id)) return false;
        seen.add(m.id);
        return true;
      }),
    }));
  });
  const [isMerged, setIsMerged] = useState(false);
  const [eliminated, setEliminated] = useState<
    {
      char: CharacterRecord;
      day: number;
      tribeName: string;
      voteCount?: string;
      reasonTag?: string;
    }[]
  >([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [logFilter, setLogFilter] = useState<
    "all" | "challenges" | "alliances" | "tribal" | "idols"
  >("all");
  const [conversations, setConversations] = useState<
    Array<{
      id: string;
      day: number;
      speaker: string;
      imageUrl?: string;
      text: string;
      kind?: "confessional" | "conversation";
      listenerName?: string;
      listenerImageUrl?: string;
    }>
  >([]);
  const [sayKind, setSayKind] = useState<"confessional" | "conversation">(
    "confessional"
  );
  const [sayTargetId, setSayTargetId] = useState<string>("");
  const [saySpeakerId, setSaySpeakerId] = useState<string>("");
  const [winner, setWinner] = useState<CharacterRecord | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Per-round Director Tools state
  const [showDirectorTools, setShowDirectorTools] = useState(false);
  const [finaleFormat, setFinaleFormat] = useState<"jury-crown" | "jury-eliminate">(
    "jury-crown"
  );
  const [selectedLikelyTarget, setSelectedLikelyTarget] = useState<{
    voter: CharacterRecord;
    target: CharacterRecord;
    targetThreat: number;
    relLabel: string;
    sharedAlliance: boolean;
  } | null>(null);
  const [directorTab, setDirectorTab] = useState<
    "stats" | "alliances" | "relationships" | "advantages" | "swap" | "returnee"
  >("stats");
  const [returneeId, setReturneeId] = useState("");
  const [returneeTribeId, setReturneeTribeId] = useState<number | "">("");
  const [swapTribeCount, setSwapTribeCount] = useState<2 | 3>(2);
  const [finalCount, setFinalCount] = useState<2 | 3>(3);
  const [tribeColorMap, setTribeColorMap] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      setup?.tribes.forEach((t) => {
        if (t.name && t.color) map[t.name] = t.color;
      });
      return map;
    }
  );
  useEffect(() => {
    setTribeColorMap((prev) => {
      let changed = false;
      const next = { ...prev };
      tribes.forEach((t) => {
        if (t.name && t.color && next[t.name] !== t.color) {
          next[t.name] = t.color;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [tribes]);
  const [tribeHistory, setTribeHistory] = useState<Record<string, string[]>>(
    () => {
      if (!setup) return {};
      const map: Record<string, string[]> = {};
      setup.tribes.forEach((t) => {
        t.members.forEach((m) => {
          map[m.id] = [t.color];
        });
      });
      return map;
    }
  );
  const [alliances, setAlliances] = useState<
    {
      id: string;
      name: string;
      members: string[];
      coreMembers?: string[];
      founderId?: string;
    }[]
  >([]);
  const [newAllianceName, setNewAllianceName] = useState("");
  const [editingAllianceId, setEditingAllianceId] = useState<string | null>(
    null
  );
  const [relationships, setRelationships] = useState<Record<string, string>>(() => {
    if (!setup || setup.preExistingRelationships === false) return {};
    const allCast = setup.tribes.flatMap((t) => t.members);
    const castIds = new Set(allCast.map((m) => m.id));
    const initial: Record<string, string> = {};
    allCast.forEach((m) => {
      let relObj: Record<string, string> = {};
      if (typeof m.relationships === "string") {
        try {
          relObj = JSON.parse(m.relationships) || {};
        } catch {
          return;
        }
      } else if (m.relationships && typeof m.relationships === "object") {
        relObj = m.relationships as Record<string, string>;
      } else {
        return;
      }
      Object.entries(relObj).forEach(([otherId, rel]) => {
        if (
          castIds.has(otherId) &&
          typeof rel === "string" &&
          rel.trim() &&
          rel.trim().toLowerCase() !== "neutral"
        ) {
          initial[[m.id, otherId].sort().join("::")] = rel;
        }
      });
    });
    return initial;
  });
  const [relationshipRounds, setRelationshipRounds] = useState<
    Record<string, number>
  >({});
  const [relPlayerA, setRelPlayerA] = useState<string>("");
  const [relPlayerB, setRelPlayerB] = useState<string>("");
  const [relType, setRelType] = useState<string>("Close Ally");
  const [relDirection, setRelDirection] = useState<
    "mutual" | "a-to-b" | "b-to-a"
  >("mutual");
  const [relSearch, setRelSearch] = useState("");
  const [relTribeFilter, setRelTribeFilter] = useState("all");
  const [relTypeFilter, setRelTypeFilter] = useState("all");
  const [advantages, setAdvantages] = useState<Record<string, string[]>>({});
  const [resumeScores, setResumeScores] = useState<Record<string, number>>({});
  const [seasonName, setSeasonName] = useState(
    setup?.seasonName || "Untitled Season"
  );
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [isNonElimination, setIsNonElimination] = useState(false);
  const [showEquityBoard, setShowEquityBoard] = useState(false);
  const [currentDay, setCurrentDay] = useState(1);
  const [minDay, setMinDay] = useState(1);
  const [dayInput, setDayInput] = useState("3");
  const [roundMode, setRoundMode] = useState<
    "immunity" | "reward" | "camp-only"
  >("immunity");
  const [lastReward, setLastReward] = useState<{
    winnerName: string;
    rewardName: string;
    effect: string;
    day: number;
    color?: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  }

  function handleRestartSeason() {
    if (!setup) return;
    setTribes(setup.tribes);
    setTribeHistory({});
    setRound(1);
    setCurrentDay(1);
    setMinDay(1);
    setDayInput("1");
    setIsMerged(setup.tribes.length === 1);
    setEliminated([]);
    setVotingHistory([]);
    setAlliances([]);
    setEditingAllianceId(null);
    setRelationships({});
    setRelationshipRounds({});
    setAdvantages({});
    setForcedAdvantages([]);
    setResumeScores({});
    setConversations([]);
    setLastReward(null);
    setLastRoundVotes({});
    setDirectedVotes({});
    setJuryVotes({});
    setFtcPlacements([]);
    setPendingTribalTribeId(null);
    setIsNonElimination(false);
    setWinner(null);
    setPhase("camp");
    setTribalContext(null);
    setVoteReveal(null);
    setRoundSnapshot(null);
    setLogs([
      `ðŸ”„ Season restarted: ${setup.seasonName} begins anew with the original tribes!`,
    ]);
    setConfirmRestart(false);
  }
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");
  const [selectedAdvantage, setSelectedAdvantage] = useState<string>(
    "Hidden Immunity Idol"
  );
  const [advantagePlayChance, setAdvantagePlayChance] = useState<number>(65);
  const [manualAdvantagePlay, setManualAdvantagePlay] = useState<boolean>(false);
  const [transferFromId, setTransferFromId] = useState<string>("");
  const [transferToId, setTransferToId] = useState<string>("");
  const [forcedAdvantages, setForcedAdvantages] = useState<
    { playerId: string; advantage: string; targetId?: string }[]
  >([]);

  // Tribal Council Focus & Discussion state
  const [phase, setPhase] = useState<"camp" | "tribal" | "reading" | "ftc">("camp");
  const [voteReveal, setVoteReveal] = useState<{
    votes: string[];
    revealedCount: number;
    booted: CharacterRecord;
    targetTribeId: number;
    targetTribeName: string;
    day: number;
    idolCanceledTarget: CharacterRecord | null;
    voterMap: Record<string, string>;
    revoteVoterMap?: Record<string, string>;
    isRockDraw?: boolean;
    isFireMaking?: boolean;
    nextTribes: typeof tribes;
    isFtc?: boolean;
  } | null>(null);
  const [directedVotes, setDirectedVotes] = useState<Record<string, string>>({});
  const [juryVotes, setJuryVotes] = useState<Record<string, string>>({});
  const [ftcPlacements, setFtcPlacements] = useState<
    Record<string, { rank: 1 | 2 | 3; votes: number }>
  >({});
  const [lastRoundVotes, setLastRoundVotes] = useState<Record<string, string>>({});
  const [speakingCharId, setSpeakingCharId] = useState<string | null>(null);
  const [customQuote, setCustomQuote] = useState("");
  const [draggedPlayer, setDraggedPlayer] = useState<{
    playerId: string;
    fromTribeId: number;
  } | null>(null);
  const [roundSnapshot, setRoundSnapshot] = useState<{
    round: number;
    currentDay: number;
    tribes: typeof tribes;
    isMerged: boolean;
    eliminated: typeof eliminated;
    logs: string[];
    winner: CharacterRecord | null;
    lastRoundVotes: Record<string, string>;
    votingHistory: typeof votingHistory;
    advantages?: Record<string, string[]>;
    resumeScores?: Record<string, number>;
  } | null>(null);
  const [votingHistory, setVotingHistory] = useState<
    {
      round: number;
      day: number;
      tribeName: string;
      tribeColor: string;
      eliminatedName: string;
      eliminatedId: string;
      voteSummary: string;
      votesByVoter: Record<string, string>;
    }[]
  >([]);

  const handleDropOnTribe = (targetTribeId: number) => {
    if (!draggedPlayer || isMerged) return;
    const { playerId, fromTribeId } = draggedPlayer;
    setDraggedPlayer(null);
    if (fromTribeId === targetTribeId) return;

    const fromTribe = tribes.find((t) => t.id === fromTribeId);
    const toTribe = tribes.find((t) => t.id === targetTribeId);
    const player = fromTribe?.members.find((m) => m.id === playerId);
    if (!fromTribe || !toTribe || !player) return;

    setTribes((prev) =>
      prev.map((t) => {
        if (t.id === fromTribeId) {
          return { ...t, members: t.members.filter((m) => m.id !== playerId) };
        }
        if (t.id === targetTribeId) {
          return { ...t, members: [...t.members, player] };
        }
        return t;
      })
    );
    setLogs((prev) => [
      `ðŸ”€ Day ${currentDay} — ${player.name} swapped from ${fromTribe.name} to ${toTribe.name}.`,
      ...prev,
    ]);
  };
  const [confirmTribeSwap, setConfirmTribeSwap] = useState(false);
  const [consensusModal, setConsensusModal] = useState<{
    allianceName: string;
    targetName: string;
    targetPhysical: number;
    targetStrategy: number;
    likelihoodPct: number;
    likelihoodLabel: string;
    coreCount: number;
    totalMembers: number;
    memberRelations: { memberName: string; relation: string }[];
  } | null>(null);
  const [pendingDirectorConfirm, setPendingDirectorConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [tribalContext, setTribalContext] = useState<{
    targetTribeId: number;
    jointTribeIds?: number[];
    immuneId: string | null;
    roundLogs: string[];
    discussions: { speaker: string; text: string; tone: string }[];
    mergedNow: boolean;
    nextTribes: typeof tribes;
  } | null>(null);

  // Per-round controls
  const [roundChallenge, setRoundChallenge] = useState(
    setup?.challengeStyle || "Balanced"
  );
  const [immunityOverride, setImmunityOverride] = useState("auto");
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  const [threeTribeImmunityMode, setThreeTribeImmunityMode] = useState<
    "two-win" | "one-win-separate" | "one-win-joint"
  >("two-win");
  const [pendingTribalTribeId, setPendingTribalTribeId] = useState<
    number | null
  >(null);
  const [idolPlayerId, setIdolPlayerId] = useState("auto");

  // Restore saved simulation state if it matches the active setup
  useEffect(() => {
    if (!setup) return;
    try {
      const targetId = simulationId || getActiveSimulationId(simScope);
      const saved = getSavedSimulation(targetId, simScope) as Record<string, unknown> | null;
      if (saved && (saved.setup as { seasonName?: string } | undefined)?.seasonName === setup.seasonName) {
        if (typeof saved.round === "number") setRound(saved.round);
        if (Array.isArray(saved.tribes)) setTribes(saved.tribes);
        if (typeof saved.isMerged === "boolean") setIsMerged(saved.isMerged);
        if (Array.isArray(saved.eliminated)) setEliminated(saved.eliminated);
        if (Array.isArray(saved.logs)) setLogs(saved.logs);
        if (saved.winner !== undefined) setWinner(saved.winner);
        if (saved.roundChallenge) setRoundChallenge(saved.roundChallenge);
        if (Array.isArray(saved.alliances)) setAlliances(saved.alliances);
        if (saved.relationships && typeof saved.relationships === "object")
          setRelationships(saved.relationships);
        if (saved.advantages && typeof saved.advantages === "object")
          setAdvantages(saved.advantages);
        if (saved.resumeScores && typeof saved.resumeScores === "object")
          setResumeScores(saved.resumeScores);
        if (typeof saved.seasonName === "string" && saved.seasonName.trim())
          setSeasonName(saved.seasonName);
        if (Array.isArray(saved.votingHistory))
          setVotingHistory(saved.votingHistory);
        if (typeof saved.currentDay === "number")
          setCurrentDay(saved.currentDay);
        if (saved.tribeHistory && typeof saved.tribeHistory === "object")
          setTribeHistory(saved.tribeHistory);
      }
    } catch {
      // Ignore malformed saved state
    } finally {
      setIsRestoring(false);
    }
  }, [setup]);

  const handleSaveSimulation = () => {
    if (!setup) return;
    const targetId = simulationId || getActiveSimulationId(simScope) || `sim-${Date.now()}`;
    const record = {
      id: targetId,
      setup,
      round,
      tribes,
      isMerged,
      eliminated,
      logs,
      winner,
      roundChallenge,
      alliances,
      relationships,
      advantages,
      resumeScores,
      seasonName,
      currentDay,
      tribeHistory,
      votingHistory,
      savedAt: new Date().toISOString(),
    };
    try {
      upsertSavedSimulation(record, simScope);
    } catch {
      try {
        const rawHist = localStorage.getItem("simvivor_season_history");
        if (rawHist) {
          const parsed = JSON.parse(rawHist) as Record<string, unknown>[];
          const slim = parsed.map((h) => {
            const copy = { ...h };
            delete copy.snapshot;
            return copy;
          });
          localStorage.setItem("simvivor_season_history", JSON.stringify(slim));
        }
        upsertSavedSimulation({ ...record, logs: logs.slice(0, 30) }, simScope);
      } catch {
        showToast("Storage full — delete an old simulation to free space.");
        return;
      }
    }

      // Also archive into Season History
      const historyRaw = localStorage.getItem("simvivor_season_history");
      const historyList: Array<{
        id: string;
        seasonName: string;
        winnerName: string | null;
        totalCastaways: number;
        idolsPlayed: number;
        day: number;
        bootOrder: { name: string; day: number; tribeName: string }[];
        logs: string[];
        savedAt: string;
      }> = historyRaw ? JSON.parse(historyRaw) : [];

      const totalCastaways =
        tribes.reduce((s, t) => s + t.members.length, 0) + eliminated.length;
      const idolsPlayed = logs.filter((l) =>
        l.includes("Hidden Immunity Idol")
      ).length;
      const resolvedName = seasonName.trim() || "Untitled Season";
      const entry = {
        id: resolvedName,
        seasonName: resolvedName,
        winnerName: winner?.name ?? null,
        totalCastaways,
        idolsPlayed,
        day: currentDay,
        bootOrder: eliminated.map((e) => ({
          name: e.char.name,
          day: e.day,
          tribeName: e.tribeName,
        })),
        logs: logs.slice(0, 50),
        savedAt: new Date().toISOString(),
        snapshot: record,
      };
      const idx = historyList.findIndex((h) => h.id === entry.id);
      if (idx >= 0) {
        historyList[idx] = entry;
      } else {
        historyList.unshift(entry);
      }
      try {
        localStorage.setItem(
          "simvivor_season_history",
          JSON.stringify(historyList)
        );
      } catch {
        // If localStorage quota is exceeded by snapshots, save without snapshots
        const slimHistory = historyList.map((h) => {
          const copy = { ...h } as Record<string, unknown>;
          delete copy.snapshot;
          return copy;
        });
        localStorage.setItem(
          "simvivor_season_history",
          JSON.stringify(slimHistory)
        );
      }
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
  };

  const handleDeleteSimulation = () => {
    try {
      localStorage.removeItem(SAVED_SIM_KEY);
    } catch {
      // Ignore storage errors
    }
    setConfirmDelete(false);
    onDeleteSimulation?.();
  };

  if (!setup) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
            Current Season
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            Continue your active season simulation, run immunity challenges, and
            cast Tribal Council votes.
          </p>
        </div>

        <div className="torch-glass rounded-2xl p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#D49B2A]/40 bg-[#C84B22]/20">
            <Flame className="h-6 w-6 text-[#D49B2A]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#f2efe9]">
              No Season Currently in Progress
            </h2>
            <p className="text-xs text-[#a7b5a6] max-w-md mx-auto">
              Start a new simulation from your castaway roster to track tribes,
              immunity challenges, Hidden Immunity Idols, and Tribal Council
              votes here.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-5 py-2.5 text-xs font-semibold text-white transition"
          >
            Start New Simulation
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const handleUpdateStat = (
    playerId: string,
    stat: "physical" | "social" | "strategy",
    value: number
  ) => {
    const clamped = Math.max(1, Math.min(10, value));
    setTribes((prev) =>
      prev.map((t) => ({
        ...t,
        members: t.members.map((m) =>
          m.id === playerId ? { ...m, [stat]: clamped } : m
        ),
      }))
    );
  };

  const [newAllianceFounderId, setNewAllianceFounderId] = useState<string>("");
  const handleCreateAlliance = () => {
    const trimmed = newAllianceName.trim();
    if (!trimmed) return;
    const founderId = newAllianceFounderId || remaining[0]?.id || "";
    const founderName = remaining.find((m) => m.id === founderId)?.name;
    setAlliances((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: trimmed,
        founderId: founderId || undefined,
        members: founderId ? [founderId] : [],
        coreMembers: founderId ? [founderId] : [],
      },
    ]);
    setLogs((prev) => [
      `Day ${currentDay}: ðŸ¤ ${founderName ? `${founderName} founded alliance` : "Alliance"} "${trimmed}".`,
      ...prev,
    ]);
    setNewAllianceName("");
    setNewAllianceFounderId("");
  };

  const handleToggleAllianceMember = (allianceId: string, playerId: string) => {
    setAlliances((prev) =>
      prev.map((a) => {
        if (a.id !== allianceId) return a;
        const exists = a.members.includes(playerId);
        return {
          ...a,
          members: exists
            ? a.members.filter((id) => id !== playerId)
            : [...a.members, playerId],
        };
      })
    );
  };

  const handleGrantAdvantage = (playerId: string, adv: string) => {
    if (!playerId) return;
    setAdvantages((prev) => {
      const current = prev[playerId] || [];
      if (current.includes(adv)) return prev;
      return { ...prev, [playerId]: [...current, adv] };
    });
    const player = tribes.flatMap((t) => t.members).find((m) => m.id === playerId);
    if (player) {
      setLogs((prev) => [
        ` Day ${round * 3}  ${player.name} received a ${adv}.`,
        ...prev,
      ]);
    }
  };

  const handleRemoveAdvantage = (playerId: string, adv: string) => {
    setAdvantages((prev) => {
      const current = prev[playerId] || [];
      return { ...prev, [playerId]: current.filter((a) => a !== adv) };
    });
  };

  const handleSpeak = (char: CharacterRecord) => {
    const trimmed = customQuote.trim();
    if (!trimmed) return;
    setLogs((prev) => [
      ` Day ${round * 3}  ${char.name}: "${trimmed}"`,
      ...prev,
    ]);
    setCustomQuote("");
    setSpeakingCharId(null);
  };

  const handleTribeSwap = () => {
    const active = tribes.filter((t) => t.members.length > 0);
    if (active.length < 2 || isMerged) return;
    const pool = [...active.flatMap((t) => t.members)].sort(
      () => Math.random() - 0.5
    );
    const swapped = active.map((t) => ({ ...t, members: [] as CharacterRecord[] }));
    pool.forEach((member, idx) => {
      swapped[idx % swapped.length].members.push(member);
    });
    setTribes(swapped);
    setLogs((prev) => [
      ` Day ${round * 3}  Drop your buffs! A Tribe Swap shuffled ${pool.length} castaways across ${swapped.length} tribes.`,
      ...prev,
    ]);
  };

  const formatOrdinal = (n: number) => {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    switch (n % 10) {
      case 1:
        return `${n}st`;
      case 2:
        return `${n}nd`;
      case 3:
        return `${n}rd`;
      default:
        return `${n}th`;
    }
  };

  const getReactionLog = (_name: string) => "";

  const generateTribalDiscussions = (
    members: CharacterRecord[],
    immuneId: string | null
  ) => {
    const vulnerable = members.filter((m) => m.id !== immuneId);
    if (vulnerable.length < 2) return [];
    const pool: { speaker: string; text: string; tone: string }[] = [];

    const shuffled = [...members].sort(() => Math.random() - 0.5);
    const getRelLabel = (aId: string, bId: string) => {
      const pairKey = [aId, bId].sort().join("::");
      return (
        relationships[`${aId}::${bId}::one`] ||
        relationships[`${pairKey}::both`] ||
        ""
      );
    };
    const negativeLabels = new Set([
      "Rival",
      "Bitter Rival",
      "Target",
      "Distrust",
      "Betrayed",
      "Annoyed By",
      "Nemesis",
      "Tension",
    ]);
    const positiveLabels = new Set([
      "Ally",
      "Close Ally",
      "Trust",
      "Mentor",
      "ProtÃ©gÃ©",
      "Showmance",
      "Loyal",
      "Friend",
      "Ride or Die",
    ]);
    const isPositivePair = (aId: string, bId: string) =>
      alliances.some((al) => al.members.includes(aId) && al.members.includes(bId)) ||
      positiveLabels.has(getRelLabel(aId, bId)) ||
      positiveLabels.has(getRelLabel(bId, aId));
    const isNegativePair = (aId: string, bId: string) =>
      negativeLabels.has(getRelLabel(aId, bId)) ||
      negativeLabels.has(getRelLabel(bId, aId));

    // Find a positive pair and a negative pair if available
    let posPair: [CharacterRecord, CharacterRecord] | null = null;
    let negPair: [CharacterRecord, CharacterRecord] | null = null;
    for (let i = 0; i < shuffled.length; i++) {
      for (let j = i + 1; j < shuffled.length; j++) {
        if (!posPair && isPositivePair(shuffled[i].id, shuffled[j].id)) {
          posPair = [shuffled[i], shuffled[j]];
        }
        if (!negPair && isNegativePair(shuffled[i].id, shuffled[j].id)) {
          negPair = [shuffled[i], shuffled[j]];
        }
        if (posPair && negPair) break;
      }
      if (posPair && negPair) break;
    }

    const p1 = negPair?.[0] ?? shuffled[0];
    const p2 = negPair?.[1] ?? shuffled[1] ?? p1;
    const p3 = posPair?.[0] ?? shuffled[2] ?? p2;
    const p4 = posPair?.[1] ?? shuffled[3] ?? p1;

    const sortedByStrategy = [...members].sort((a, b) => b.strategy - a.strategy);
    const strategist = sortedByStrategy[0];
    const target = [...vulnerable].sort((a, b) => a.social - b.social)[0];
    const ally =
      members.find(
        (m) => m.id !== strategist.id && isPositivePair(strategist.id, m.id)
      ) ||
      members.find(
        (m) =>
          m.id !== strategist.id &&
          m.id !== target.id &&
          !isNegativePair(strategist.id, m.id)
      ) ||
      members.find((m) => m.id !== strategist.id && m.id !== target.id);

    if (strategist && ally && target) {
      const stratLines = [
        `Pulls ${ally.name} aside by the water well: "If we want control of this tribe, ${target.name} has to go tonight."`,
        `Whispers to ${ally.name} near the shelter: "Don't overthink it is the cleanest vote for us."`,
        `Maps out the numbers in the sand with ${ally.name}: "We lock in ${target.name} and keep our core intact."`,
      ];
      pool.push({
        speaker: strategist.name,
        text: stratLines[Math.floor(Math.random() * stratLines.length)],
        tone: "strategy",
      });
    }

    if (target && members.length >= 2) {
      const listener =
        members.find((m) => m.id !== target.id && m.id !== strategist?.id) ||
        members.find((m) => m.id !== target.id);
      if (listener) {
        const scrambleLines = [
          `Scrambles with ${listener.name}: "I know my name is out there. Let's flip the script and blindside ${strategist.name}."`,
          `Corners ${listener.name} before sundown: "If you vote me out tonight, you're next on ${strategist.name}'s list."`,
          `Pitches a last-minute deal to ${listener.name}: "Give me one more round and I'm 100% loyal to you."`,
        ];
        pool.push({
          speaker: target.name,
          text: scrambleLines[Math.floor(Math.random() * scrambleLines.length)],
          tone: "scramble",
        });
      }
    }

    // Additional varied camp moments
    pool.push({
      speaker: p1.name,
      text: `Confronts ${p2.name} by the fire: "We lost that challenge because people weren't communicating."`,
      tone: "tension",
    });
    pool.push({
      speaker: p2.name,
      text: `Whispers to ${p3.name} while gathering firewood: "Watch out has been looking for an idol all afternoon."`,
      tone: "paranoia",
    });
    pool.push({
      speaker: p3.name,
      text: `Checks in with ${p1.name}: "Are we splitting the vote tonight just in case someone has an advantage?"`,
      tone: "strategy",
    });
    pool.push({
      speaker: p4.name,
      text: `Jokes with ${p2.name} to ease the tension: "At least Tribal Council has better seating than this shelter."`,
      tone: "social",
    });

    const idolHolder = members.find((m) =>
      (advantages[m.id] || []).includes("Hidden Immunity Idol")
    );
    if (idolHolder) {
      pool.push({
        speaker: idolHolder.name,
        text: `Checks their bag quietly before Tribal: "I've got an idol in my pocket I feel the heat, I'm playing it."`,
        tone: "advantage",
      });
    }

    // Return 3 to 4 varied moments
    const count = Math.min(pool.length, Math.random() < 0.5 ? 3 : 4);
    return pool.sort(() => Math.random() - 0.5).slice(0, count);
  };

  const remaining = tribes.flatMap((t) => t.members);

  function handleRedoRound() {
    if (!roundSnapshot) return;
    setRound(roundSnapshot.round);
    if (
      typeof roundSnapshot.currentDay === "number" &&
      Number.isFinite(roundSnapshot.currentDay)
    ) {
      setCurrentDay(roundSnapshot.currentDay);
      setMinDay(roundSnapshot.currentDay);
      setDayInput(String(roundSnapshot.currentDay));
    }
    setTribes(roundSnapshot.tribes);
    setIsMerged(roundSnapshot.isMerged);
    setEliminated(roundSnapshot.eliminated);
    setLogs(roundSnapshot.logs);
    setWinner(roundSnapshot.winner);
    setLastRoundVotes(roundSnapshot.lastRoundVotes);
    setVotingHistory(roundSnapshot.votingHistory);
    if (roundSnapshot.advantages) setAdvantages(roundSnapshot.advantages);
    if (roundSnapshot.resumeScores) setResumeScores(roundSnapshot.resumeScores);
    setFtcPlacements({});
    setPhase("camp");
    setTribalContext(null);
    setVoteReveal(null);
    setRoundSnapshot(null);
  }

  function playNextRound(explicitOverride?: string) {
    if (winner || remaining.length <= 1) return;
    const effectiveOverride =
      typeof explicitOverride === "string" ? explicitOverride : immunityOverride;
    if (
      typeof explicitOverride !== "string" &&
      immunityOverride === "minigame" &&
      roundMode !== "camp-only" &&
      (isMerged ? remaining.length > 1 : tribes.filter((t) => t.members.length > 0).length > 1)
    ) {
      setShowChallengeModal(true);
      return;
    }
    setLastRoundVotes({});
    setRoundSnapshot({
      round,
      currentDay,
      tribes: tribes.map((t) => ({ ...t, members: [...t.members] })),
      isMerged,
      eliminated: [...eliminated],
      logs: [...logs],
      winner,
      lastRoundVotes: { ...lastRoundVotes },
      votingHistory: [...votingHistory],
      advantages: { ...advantages },
      resumeScores: { ...resumeScores },
    });

    const day = currentDay;
    // Environmental Mechanics: decrement existing conditions & roll for new location-based condition
    const nextConditions: typeof envConditions = {};
    for (const [cid, cond] of Object.entries(envConditions)) {
      if (cond.roundsLeft > 1) {
        nextConditions[cid] = { ...cond, roundsLeft: cond.roundsLeft - 1 };
      }
    }
    const lowResources =
      activeLoc.stats.shelter.value <= 2 || activeLoc.stats.water.value <= 2;
    const riskChance =
      activeLoc.stats.risk.severity === "high"
        ? 0.4
        : activeLoc.stats.risk.severity === "moderate"
          ? 0.22
          : 0.1;
    const totalEnvChance = riskChance + (lowResources ? 0.12 : 0);
    if (remaining.length > 0 && Math.random() < totalEnvChance) {
      const target = remaining[Math.floor(Math.random() * remaining.length)];
      const isPhy = lowResources || Math.random() < 0.65;
      const stat: "PHY" | "SOC" = isPhy ? "PHY" : "SOC";
      const label = lowResources && isPhy
        ? `${activeLoc.stats.risk.label} Fatigue`
        : activeLoc.stats.risk.label;
      const roundsLeft = Math.random() < 0.5 ? 1 : 2;
      nextConditions[target.id] = { label, stat, delta: -1, roundsLeft };
      setLogs((prev) => [
        `Day ${day} (${activeLoc.name}): ${target.name} is affected by ${label} (-1 ${stat} for ${roundsLeft} round${roundsLeft > 1 ? "s" : ""}).`,
        ...prev,
      ]);
    }
    setEnvConditions(nextConditions);

    if (roundMode === "camp-only") {
      const speakers = remaining.slice(0, Math.min(2, remaining.length));
      const campEvents: string[] = [];
      if (speakers.length >= 2) {
        const a = speakers[0];
        const b = remaining[Math.floor(Math.random() * remaining.length)];
        if (b && b.id !== a.id) {
          const relPool = ["Trust", "Close Ally", "Respect", "Tension"];
          const chosenRel = relPool[Math.floor(Math.random() * relPool.length)];
          const key = [a.id, b.id].sort().join("::");
          setRelationships((prev) => ({ ...prev, [key]: chosenRel }));
          setRelationshipRounds((prev) => ({ ...prev, [key]: round }));
          campEvents.push(
            `ðŸ•ï¸ Day ${day} (Camp Life): ${a.name} & ${b.name} bond around camp (${chosenRel}).`
          );
        }
      }
      if (campEvents.length === 0) {
        campEvents.push(
          `ðŸ•ï¸ Day ${day} (Camp Life): Castaways strategize around camp.`
        );
      }
      setLogs((prev) => [...campEvents.reverse(), ...prev]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }

    if (roundMode === "reward") {
      const activeT = tribes.filter((t) => t.members.length > 0);
      const overrideRewardTribe =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? activeT.find((t) => String(t.id) === effectiveOverride)
          : null;
      const rewardTribe =
        activeT.length > 1
          ? overrideRewardTribe ??
            [...activeT].sort((a, b) => Math.random() - 0.5)[0]
          : null;
      const rewardWinnerChar = !rewardTribe
        ? (effectiveOverride !== "auto" && effectiveOverride !== "minigame"
            ? remaining.find((m) => m.id === effectiveOverride)
            : null) ??
          remaining[Math.floor(Math.random() * remaining.length)]
        : null;
      const rewardWinner = rewardTribe
        ? rewardTribe.name
        : rewardWinnerChar?.name ?? "Winner";
      if (rewardTribe) {
        setTribes((prev) =>
          prev.map((t) =>
            t.id === rewardTribe.id
              ? {
                  ...t,
                  members: t.members.map((m) => ({
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  })),
                }
              : t
          )
        );
      } else if (rewardWinnerChar) {
        setTribes((prev) =>
          prev.map((t) => ({
            ...t,
            members: t.members.map((m) =>
              m.id === rewardWinnerChar.id
                ? {
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  }
                : m
            ),
          }))
        );
      }
      const rewardOptions = [
        {
          name: "Fresh Fruit & Protein Feast",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Camp Comfort, Tarps & Pillows",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Fishing Gear & Fire-Making Kit",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Coffee, Pastries & Letters from Home",
          effect: "+1 Physical & +1 Social",
        },
      ];
      const chosenReward =
        rewardOptions[Math.floor(Math.random() * rewardOptions.length)];
      setLastReward({
        winnerName: rewardWinner,
        rewardName: chosenReward.name,
        effect: chosenReward.effect,
        day,
        color: rewardTribe?.color,
      });
      setLogs((prev) => [
        `ðŸŽ Day ${day} (Reward Challenge — ${roundChallenge}): ${rewardWinner} wins "${chosenReward.name}"! (${chosenReward.effect} for all members)`,
        ...prev,
      ]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }
    const activeTribes = tribes.filter((t) => t.members.length > 0);

    // Check for Final Challenge (when Jury Elimination already happened)
    if (finaleFormat === "jury-eliminate" && remaining.length < finalCount) {
      const scored = remaining
        .map((f) => ({
          member: f,
          score:
            (f.physical ?? 5) +
            (f.social ?? 5) +
            (f.strategy ?? 5) +
            Math.random() * 4,
        }))
        .sort((a, b) => b.score - a.score);
      const soleSurvivor = scored[0]?.member ?? remaining[0];
      if (soleSurvivor) {
        setWinner(soleSurvivor);
        setVotingHistory((prev) => [
          ...prev,
          {
            round: prev.length + 1,
            day,
            tribeName: "Final Challenge",
            tribeColor: "#D49B2A",
            eliminatedName: soleSurvivor.name,
            eliminatedId: soleSurvivor.id,
            voteSummary: "Final Challenge",
            votesByVoter: {},
            isFtc: true,
          } as (typeof prev)[number],
        ]);
        setLogs((prev) => [
          `Day ${day}: ðŸ† Final Challenge — ${soleSurvivor.name} outlasted ${remaining
            .filter((f) => f.id !== soleSurvivor.id)
            .map((f) => f.name)
            .join(" & ")} to win Sole Survivor!`,
          ...prev,
        ]);
      }
      setShowDirectorTools(false);
      return;
    }

    // Check for Final Tribal Council (Final 3 / Final 4)
    if (remaining.length <= finalCount) {
      setJuryVotes({});
      setPhase("ftc");
      setShowDirectorTools(false);
      return;
    }

    // Check Merge
    let currentTribes = activeTribes;
    let mergedNow = isMerged;
    const roundLogs: string[] = [];

    if (!mergedNow && remaining.length <= setup!.mergeAt) {
      mergedNow = true;
      setIsMerged(true);
      currentTribes = [
        {
          id: 99,
          name: setup?.mergeName?.trim() || "Merged Tribe",
          color: setup?.mergeColor || "#D49B2A",
          logoUrl: "",
          members: remaining,
        },
      ];
      roundLogs.push(
        ` Day ${day}  Merge Phase! All ${remaining.length} remaining castaways merge.`
      );
    }

    // Pick vulnerable tribe & immune player
    let winningTribeId: number | undefined;
    let targetTribe =
      currentTribes[Math.floor(Math.random() * currentTribes.length)];
    let immuneId: string | null = null;

    const CHALLENGE_POOL = [
      "Balanced",
      "Physical",
      "Endurance",
      "Puzzle",
      "Strategy",
      "Social",
      "Memory",
      "Multi-Part (Physical + Puzzle)",
      "Multi-Part (Endurance + Strategy)",
      "Multi-Part (Social + Physical)",
    ];
    const activeChallenge =
      roundChallenge === "Random"
        ? CHALLENGE_POOL[Math.floor(Math.random() * CHALLENGE_POOL.length)]
        : roundChallenge;
    if (mergedNow) {
      const overrideChar =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? targetTribe.members.find((m) => m.id === effectiveOverride)
          : null;
      const immWinner =
        overrideChar ??
        [...targetTribe.members].sort((a, b) => {
          const getStat = (m: CharacterRecord) => {
            if (activeChallenge === "Multi-Part (Physical + Puzzle)")
              return m.physical * 0.8 + m.strategy * 0.8;
            if (activeChallenge === "Multi-Part (Endurance + Strategy)")
              return m.physical * 0.7 + m.strategy * 0.9;
            if (activeChallenge === "Multi-Part (Social + Physical)")
              return m.social * 0.8 + m.physical * 0.8;
            if (
              activeChallenge.includes("Physical") ||
              activeChallenge.includes("Endurance")
            )
              return m.physical * 1.4;
            if (
              roundChallenge.includes("Puzzle") ||
              roundChallenge.includes("Strategy")
            )
              return m.strategy * 1.4;
            if (
              roundChallenge.includes("Social") ||
              roundChallenge.includes("Memory")
            )
              return m.social * 1.4;
            return m.physical + m.strategy * 0.5;
          };
          const scoreA = getStat(a);
          const scoreB = getStat(b);
          return scoreB + Math.random() * 4 - (scoreA + Math.random() * 4);
        })[0];
      immuneId = immWinner.id;
      setLastReward({
        day,
        winnerName: immWinner.name,
        rewardName: "Individual Immunity",
        effect: "Safe from Tribal Council tonight",
        color: "#D49B2A",
      });
      setResumeScores((prev) => ({
        ...prev,
        [immWinner.id]: (prev[immWinner.id] || 0) + 1.5,
      }));
      roundLogs.push(
        ` Day ${day} (${roundChallenge})  ${immWinner.name} wins Individual Immunity!`
      );
    } else if (currentTribes.length > 1) {
      const overrideWinner =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? currentTribes.find((t) => String(t.id) === effectiveOverride)
          : null;
      const tribeChallengeScore = (t: (typeof currentTribes)[number]) =>
        t.members.reduce((s, m) => {
          const stat =
            roundChallenge === "Multi-Part (Physical + Puzzle)"
              ? m.physical * 0.8 + m.strategy * 0.8
              : roundChallenge === "Multi-Part (Endurance + Strategy)"
                ? m.physical * 0.7 + m.strategy * 0.9
                : roundChallenge === "Multi-Part (Social + Physical)"
                  ? m.social * 0.8 + m.physical * 0.8
                  : roundChallenge.includes("Physical") ||
                      roundChallenge.includes("Endurance")
                    ? m.physical * 1.4
                    : roundChallenge.includes("Puzzle") ||
                        roundChallenge.includes("Strategy")
                      ? m.strategy * 1.4
                      : roundChallenge.includes("Social") ||
                          roundChallenge.includes("Memory")
                        ? m.social * 1.4
                        : m.physical + m.strategy * 0.5;
          return s + stat;
        }, 0) /
          t.members.length +
        Math.random() * 2;
      const sortedTribes = [...currentTribes].sort(
        (a, b) => tribeChallengeScore(a) - tribeChallengeScore(b)
      );
      targetTribe = overrideWinner
        ? sortedTribes.find((t) => t.id !== overrideWinner.id) ?? sortedTribes[0]
        : sortedTribes[0];
      const winningTribe =
        overrideWinner ?? sortedTribes[sortedTribes.length - 1];
      winningTribeId = winningTribe?.id;
      if (currentTribes.length === 3 && threeTribeImmunityMode === "two-win") {
        const [fId, sId] = effectiveOverride.includes("::")
          ? effectiveOverride.split("::")
          : [effectiveOverride, ""];
        const firstT =
          (fId && fId !== "auto"
            ? currentTribes.find((t) => String(t.id) === fId)
            : null) ?? sortedTribes[sortedTribes.length - 1];
        const secondT =
          (sId ? currentTribes.find((t) => String(t.id) === sId) : null) ??
          sortedTribes.find((t) => t.id !== firstT?.id && t.id !== targetTribe.id);
        if (firstT && secondT) {
          const losing = currentTribes.find(
            (t) => t.id !== firstT.id && t.id !== secondT.id
          );
          if (losing) targetTribe = losing;
        }
        if (firstT) {
          setLastReward({
            day,
            winnerName: `${firstT.name} (1st)${secondT ? ` & ${secondT.name} (2nd)` : ""}`,
            rewardName: "Tribal Immunity",
            effect: `${firstT.name} gets +1 Physical & +1 Social · ${targetTribe.name} goes to Tribal Council`,
            color: firstT.color,
          });
        }
      } else if (winningTribe) {
        setLastReward({
          day,
          winnerName: winningTribe.name,
          rewardName: "Tribal Immunity",
          effect: "Safe from Tribal Council tonight",
          color: winningTribe.color,
        });
      }
      roundLogs.push(
        ` Day ${day} (${roundChallenge})  ${targetTribe.name} loses Immunity and heads to Tribal Council.`
      );
    }

    const tribalMembers = tribalContext?.jointTribeIds
              ? tribes
                  .filter((t) => tribalContext?.jointTribeIds.includes(t.id))
                  .flatMap((t) => t.members)
              : targetTribe.members;
            const vulnerable = tribalMembers.filter((m) => m.id !== immuneId);
    if (vulnerable.length === 0) return;

    const discussions = generateTribalDiscussions(targetTribe.members, immuneId);
    setTribes(currentTribes);
    if (
      currentTribes.length === 3 &&
      threeTribeImmunityMode === "one-win-separate"
    ) {
      const safeId =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? Number(effectiveOverride)
          : winningTribeId;
      const otherLoser = currentTribes.find(
        (t) => t.id !== safeId && t.id !== targetTribe.id
      );
      setPendingTribalTribeId(otherLoser ? otherLoser.id : null);
    } else {
      setPendingTribalTribeId(null);
    }
    const jointTribeIds =
      currentTribes.length === 3 &&
      threeTribeImmunityMode === "one-win-joint" &&
      effectiveOverride !== "auto" &&
      effectiveOverride !== "minigame"
        ? currentTribes
            .filter((t) => String(t.id) !== effectiveOverride)
            .map((t) => t.id)
        : currentTribes.length === 3 &&
            threeTribeImmunityMode === "one-win-joint"
          ? currentTribes
              .filter((t) => t.id !== winningTribeId)
              .map((t) => t.id)
          : undefined;
    setTribalContext({
      targetTribeId: targetTribe.id,
      jointTribeIds: jointTribeIds && jointTribeIds.length >= 2 ? jointTribeIds : undefined,
      immuneId,
      roundLogs,
      discussions,
      mergedNow,
      nextTribes: currentTribes,
    });
    setPhase("tribal");
    setDirectedVotes({});
    setLastRoundVotes({});
    setShowDirectorTools(false);
  }

  function resolveTribalVote() {
    if (!tribalContext || !setup) return;
    const {
      targetTribeId,
      immuneId,
      roundLogs: baseLogs,
      mergedNow,
      nextTribes: contextTribes,
    } = tribalContext;
    const baseTargetTribe = contextTribes.find((t) => t.id === targetTribeId);
    if (!baseTargetTribe) return;
    let winningTribeId: number | undefined;
    let targetTribe = tribalContext.jointTribeIds
      ? {
          ...baseTargetTribe,
          name: contextTribes
            .filter((t) => tribalContext.jointTribeIds!.includes(t.id))
            .map((t) => t.name)
            .join(" & "),
          members: contextTribes
            .filter((t) => tribalContext.jointTribeIds!.includes(t.id))
            .flatMap((t) => t.members),
        }
      : baseTargetTribe;

    const day = currentDay;
    // Environmental Mechanics: decrement existing conditions & roll for new location-based condition
    const nextConditions: typeof envConditions = {};
    for (const [cid, cond] of Object.entries(envConditions)) {
      if (cond.roundsLeft > 1) {
        nextConditions[cid] = { ...cond, roundsLeft: cond.roundsLeft - 1 };
      }
    }
    const lowResources =
      activeLoc.stats.shelter.value <= 2 || activeLoc.stats.water.value <= 2;
    const riskChance =
      activeLoc.stats.risk.severity === "high"
        ? 0.4
        : activeLoc.stats.risk.severity === "moderate"
          ? 0.22
          : 0.1;
    const totalEnvChance = riskChance + (lowResources ? 0.12 : 0);
    if (remaining.length > 0 && Math.random() < totalEnvChance) {
      const target = remaining[Math.floor(Math.random() * remaining.length)];
      const isPhy = lowResources || Math.random() < 0.65;
      const stat: "PHY" | "SOC" = isPhy ? "PHY" : "SOC";
      const label = lowResources && isPhy
        ? `${activeLoc.stats.risk.label} Fatigue`
        : activeLoc.stats.risk.label;
      const roundsLeft = Math.random() < 0.5 ? 1 : 2;
      nextConditions[target.id] = { label, stat, delta: -1, roundsLeft };
      setLogs((prev) => [
        `Day ${day} (${activeLoc.name}): ${target.name} is affected by ${label} (-1 ${stat} for ${roundsLeft} round${roundsLeft > 1 ? "s" : ""}).`,
        ...prev,
      ]);
    }
    setEnvConditions(nextConditions);

    if (roundMode === "camp-only") {
      const speakers = remaining.slice(0, Math.min(2, remaining.length));
      const campEvents: string[] = [];
      if (speakers.length >= 2) {
        const a = speakers[0];
        const b = remaining[Math.floor(Math.random() * remaining.length)];
        if (b && b.id !== a.id) {
          const relPool = ["Trust", "Close Ally", "Respect", "Tension"];
          const chosenRel = relPool[Math.floor(Math.random() * relPool.length)];
          const key = [a.id, b.id].sort().join("::");
          setRelationships((prev) => ({ ...prev, [key]: chosenRel }));
          setRelationshipRounds((prev) => ({ ...prev, [key]: round }));
          campEvents.push(
            `ðŸ•ï¸ Day ${day} (Camp Life): ${a.name} & ${b.name} bond around camp (${chosenRel}).`
          );
        }
      }
      if (campEvents.length === 0) {
        campEvents.push(
          `ðŸ•ï¸ Day ${day} (Camp Life): Castaways strategize around camp.`
        );
      }
      setLogs((prev) => [...campEvents.reverse(), ...prev]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }

    if (roundMode === "reward") {
      const activeT = tribes.filter((t) => t.members.length > 0);
      const overrideRewardTribe =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? activeT.find((t) => String(t.id) === effectiveOverride)
          : null;
      const rewardTribe =
        activeT.length > 1
          ? overrideRewardTribe ??
            [...activeT].sort((a, b) => Math.random() - 0.5)[0]
          : null;
      const rewardWinnerChar = !rewardTribe
        ? (effectiveOverride !== "auto" && effectiveOverride !== "minigame"
            ? remaining.find((m) => m.id === effectiveOverride)
            : null) ??
          remaining[Math.floor(Math.random() * remaining.length)]
        : null;
      const rewardWinner = rewardTribe
        ? rewardTribe.name
        : rewardWinnerChar?.name ?? "Winner";
      if (rewardTribe) {
        setTribes((prev) =>
          prev.map((t) =>
            t.id === rewardTribe.id
              ? {
                  ...t,
                  members: t.members.map((m) => ({
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  })),
                }
              : t
          )
        );
      } else if (rewardWinnerChar) {
        setTribes((prev) =>
          prev.map((t) => ({
            ...t,
            members: t.members.map((m) =>
              m.id === rewardWinnerChar.id
                ? {
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  }
                : m
            ),
          }))
        );
      }
      const rewardOptions = [
        {
          name: "Fresh Fruit & Protein Feast",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Camp Comfort, Tarps & Pillows",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Fishing Gear & Fire-Making Kit",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Coffee, Pastries & Letters from Home",
          effect: "+1 Physical & +1 Social",
        },
      ];
      const chosenReward =
        rewardOptions[Math.floor(Math.random() * rewardOptions.length)];
      setLastReward({
        winnerName: rewardWinner,
        rewardName: chosenReward.name,
        effect: chosenReward.effect,
        day,
        color: rewardTribe?.color,
      });
      setLogs((prev) => [
        `ðŸŽ Day ${day} (Reward Challenge — ${roundChallenge}): ${rewardWinner} wins "${chosenReward.name}"! (${chosenReward.effect} for all members)`,
        ...prev,
      ]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }
    const roundLogs = [...baseLogs];
    const vulnerable = targetTribe.members.filter((m) => m.id !== immuneId);
    if (vulnerable.length === 0) return;

    // Score elimination risk
    const mergeWeights = setup.formulaWeights?.merge ?? {
      physical: 40,
      social: 35,
      strategic: 25,
      chaos: 15,
    };
    const tribeMemberIds = new Set(targetTribe.members.map((m) => m.id));
    const scored = vulnerable
      .map((m) => {
        const activeAlliesCount = alliances.filter(
          (a) =>
            a.members.includes(m.id) &&
            a.members.some((id) => id !== m.id && tribeMemberIds.has(id))
        ).length;
        const chaos =
          (Math.random() * 2 - 1) * (mergeWeights.chaos / 100) * 10;
        const resume = resumeScores[m.id] || 0;
        const risk = mergedNow
          ? m.physical * (mergeWeights.physical / 100) +
            m.strategy * (mergeWeights.strategic / 100) +
            resume -
            m.social * (mergeWeights.social / 100) -
            activeAlliesCount * 0.6 +
            chaos
          : (10 - m.physical) * 0.35 +
            (10 - m.social) * 0.4 -
            m.strategy * 0.25 -
            activeAlliesCount * 0.6 +
            Math.random() * 3;
        return { char: m, risk };
      })
      .sort((a, b) => b.risk - a.risk);

    let booted = scored[0].char;
    const runnerUp = scored[1]?.char ?? booted;

    // Campfire conversations
    const speakerA = vulnerable[Math.floor(Math.random() * vulnerable.length)];
    const speakerB =
      vulnerable.find((v) => v.id !== speakerA.id) ?? speakerA;
    roundLogs.push(
      ` Campfire: ${speakerA.name} whispers to ${speakerB.name}: "${booted.name} is ${
        mergedNow ? "too dangerous to keep around" : "holding the tribe back"
      } need to stick together tonight."`
    );

    // Advantage / Hidden Immunity Idol play (forced or targeted holder chance)
    const bootedAdvs = advantages[booted.id] || [];
    const defensiveAdv = bootedAdvs.find((a) =>
      [
        "Hidden Immunity Idol",
        "Super Idol",
        "Safety Without Power",
        "Shot in the Dark",
        "Legacy Advantage",
      ].includes(a)
    );

    let idolCanceledTarget: CharacterRecord | null = null;
    let extraVoteTargetName: string | null = null;
    let extraVotePlayerId: string | null = null;
    let removeOneVote = false;
    const blockedVoterIds = new Set<string>();
    if (forcedAdvantages.length > 0 && scored.length > 1) {
      for (const fa of forcedAdvantages) {
        const fPlayer = vulnerable.find((m) => m.id === fa.playerId);
        if (fPlayer) {
          setResumeScores((prev) => ({
            ...prev,
            [fPlayer.id]: (prev[fPlayer.id] || 0) + 2.0,
          }));
          setAdvantages((prev) => ({
            ...prev,
            [fPlayer.id]: (prev[fPlayer.id] || []).filter(
              (a) => a !== fa.advantage
            ),
          }));
          const advName = fa.advantage;
        const extraTargetId =
          fa.targetId ||
          (directedVotes[fPlayer.id] && directedVotes[fPlayer.id] !== "auto"
            ? directedVotes[fPlayer.id]
            : booted.id) ||
          booted.id;
        const extraTarget =
          targetTribe.members.find((m) => m.id === extraTargetId) || booted;

        if (advName === "Extra Vote") {
          extraVoteTargetName = extraTarget.name;
          extraVotePlayerId = fPlayer.id;
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays an Extra Vote for ${extraTarget.name}!`
          );
        } else if (advName === "Steal-a-Vote") {
          const stealFrom =
            (fa.targetId
              ? targetTribe.members.find((m) => m.id === fa.targetId)
              : null) ||
            targetTribe.members.find(
              (m) => m.id !== fPlayer.id && m.id !== booted.id
            ) ||
            targetTribe.members.find((m) => m.id !== fPlayer.id);
          if (stealFrom) blockedVoterIds.add(stealFrom.id);
          extraVoteTargetName = extraTarget.name;
          extraVotePlayerId = fPlayer.id;
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays Steal-a-Vote${stealFrom ? ` on ${stealFrom.name}` : ""} and votes for ${extraTarget.name}!`
          );
        } else if (advName === "Block-a-Vote") {
          const blockTarget =
            (fa.targetId
              ? targetTribe.members.find((m) => m.id === fa.targetId)
              : null) ||
            targetTribe.members.find((m) => m.id !== fPlayer.id);
          if (blockTarget) blockedVoterIds.add(blockTarget.id);
          roundLogs.push(
            `ðŸš« Day ${currentDay}: ${fPlayer.name} plays Block-a-Vote${blockTarget ? ` on ${blockTarget.name}` : ""}!`
          );
        } else if (advName === "Block-a-Vote") {
          const blocked =
            targetTribe.members.find(
              (m) => m.id !== fPlayer.id && m.id !== booted.id
            ) || targetTribe.members.find((m) => m.id !== fPlayer.id);
          if (blocked) blockedVoterIds.add(blocked.id);
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays Block-a-Vote${blocked ? ` on ${blocked.name}` : ""}!`
          );
        } else if (advName === "Bank Your Vote") {
          removeOneVote = true;
          setAdvantages((prev) => ({
            ...prev,
            [fPlayer.id]: [...(prev[fPlayer.id] || []), "Extra Vote"],
          }));
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} banks their vote and gains an Extra Vote for a future Tribal!`
          );
        } else if (advName === "Idol Nullifier") {
          idolCanceledTarget = null;
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays an Idol Nullifier! Any idol protection tonight is nullified.`
          );
        } else if (advName === "Safety Without Power") {
          removeOneVote = true;
          idolCanceledTarget = fPlayer;
          if (booted.id === fPlayer.id) booted = runnerUp;
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays Safety Without Power and leaves Tribal Council safe!`
          );
        } else if (advName === "Shot in the Dark") {
          removeOneVote = true;
          const safe = Math.random() < 1 / 6;
          if (safe) {
            idolCanceledTarget = fPlayer;
            if (booted.id === fPlayer.id) booted = runnerUp;
            roundLogs.push(
              `ðŸŽ² Day ${currentDay}: ${fPlayer.name} plays Shot in the Dark — SAFE! All votes against ${fPlayer.name} do not count.`
            );
          } else {
            roundLogs.push(
              `ðŸŽ² Day ${currentDay}: ${fPlayer.name} plays Shot in the Dark — NOT SAFE.`
            );
          }
        } else if (advName === "Knowledge is Power") {
          const victim = targetTribe.members.find(
            (m) => m.id !== fPlayer.id && (advantages[m.id] || []).length > 0
          );
          if (victim) {
            const stolen = advantages[victim.id][0];
            setAdvantages((prev) => ({
              ...prev,
              [victim.id]: (prev[victim.id] || []).slice(1),
              [fPlayer.id]: [...(prev[fPlayer.id] || []), stolen],
            }));
            roundLogs.push(
              `âœ¨ Day ${currentDay}: ${fPlayer.name} plays Knowledge is Power and steals ${stolen} from ${victim.name}!`
            );
          } else {
            roundLogs.push(
              `âœ¨ Day ${currentDay}: ${fPlayer.name} plays Knowledge is Power, but no one on the tribe has an advantage to steal.`
            );
          }
        } else {
          roundLogs.push(
            `âœ¨ Day ${currentDay}: ${fPlayer.name} plays their ${advName}! Any votes cast for ${fPlayer.name} will not count.`
          );
          idolCanceledTarget = fPlayer;
          if (booted.id === fPlayer.id) {
            booted = runnerUp;
          }
        }
      }
      }
      setForcedAdvantages([]);
    } else if (
      defensiveAdv &&
      scored.length > 1 &&
      !manualAdvantagePlay &&
      Math.random() < advantagePlayChance / 100
    ) {
      const advUser = booted;
      setResumeScores((prev) => ({
        ...prev,
        [advUser.id]: (prev[advUser.id] || 0) + 2.0,
      }));
      setAdvantages((prev) => ({
        ...prev,
        [advUser.id]: (prev[advUser.id] || []).filter(
          (a) => a !== defensiveAdv
        ),
      }));
      roundLogs.push(
        `âœ¨ ${booted.name} senses the target and plays their ${defensiveAdv}! Any votes cast for ${booted.name} will not count.`
      );
      idolCanceledTarget = booted;
      booted = runnerUp;
    } else if (
      idolPlayerId === "auto" &&
      setup!.idolsEnabled &&
      scored.length > 1 &&
      !defensiveAdv &&
      Math.random() < 0.15
    ) {
      const idolUser = booted;
      setResumeScores((prev) => ({
        ...prev,
        [idolUser.id]: (prev[idolUser.id] || 0) + 2.0,
      }));
      roundLogs.push(
        ` ${booted.name} stands up and plays a Hidden Immunity Idol! Any votes cast for ${booted.name} will not count.`
      );
      idolCanceledTarget = booted;
      booted = runnerUp;
    }

    const locKey = setup?.locationTheme || "island";
    const locEvents: Record<string, string> = {
      island: "ðŸŒŠ High tides and monsoon winds sweep across the beach camp.",
      jungle: "ðŸŒ¿ Dense jungle humidity tests endurance as castaways search the brush.",
      outback: "â˜€ï¸ Scorching outback heat drains physical energy at camp.",
      desert: "ðŸœï¸ Freezing desert nights and scarce water heighten camp paranoia.",
    };
    if (locEvents[locKey] && Math.random() < 0.45) {
      roundLogs.push(locEvents[locKey]);
    }

    if (setup?.exileIsland && targetTribe.members.length > 2) {
      const exiled =
        targetTribe.members[
          Math.floor(Math.random() * targetTribe.members.length)
        ];
      roundLogs.push(
        `ðŸï¸ ${exiled.name} was sent to Exile Island before Tribal Council.`
      );
      const idolChance = locKey === "jungle" ? 0.4 : 0.3;
      if (setup.idolsEnabled && Math.random() < idolChance) {
        setAdvantages((prev) => ({
          ...prev,
          [exiled.id]: [...(prev[exiled.id] || []), "Hidden Immunity Idol"],
        }));
        roundLogs.push(
          `âœ¨ ${exiled.name} found a Hidden Immunity Idol on Exile Island!`
        );
      }
    }

    // Vote-by-vote readout (respecting any user-directed votes)
    const voters = targetTribe.members;
    const hasDirected = voters.some(
      (v) => directedVotes[v.id] && directedVotes[v.id] !== "auto"
    );
    const votes: string[] = [];
    const voterMap: Record<string, string> = {};

    if (hasDirected) {
      const tally: Record<string, number> = {};
      voters.forEach((voter) => {
        if (blockedVoterIds.has(voter.id)) {
          voterMap[voter.id] = "—";
          return;
        }
        const dirId = directedVotes[voter.id];
        const dirTarget =
          dirId && dirId !== "auto"
            ? vulnerable.find((m) => m.id === dirId)
            : null;
        const chosen =
          dirTarget ??
          (voter.id === booted.id ? runnerUp : booted);
        votes.push(chosen.name);
        voterMap[voter.id] = chosen.name;
        if (!idolCanceledTarget || chosen.id !== idolCanceledTarget.id) {
          tally[chosen.id] = (tally[chosen.id] || 0) + 1;
        }
      });
      const topEntry = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
      if (topEntry) {
        const found = vulnerable.find((m) => m.id === topEntry[0]);
        if (found) booted = found;
      }
    } else {
      const positiveLabels = new Set([
        "Close Ally",
        "Ride or Die",
        "Trust",
        "Secret Alliance",
        "Showmance",
        "Crush",
        "Mentor",
        "Respect",
      ]);
      const isCloseWith = (idA: string, idB: string) => {
        const mutual = relationships[[idA, idB].sort().join("::")];
        const oneSided = relationships[`${idA}::${idB}::one`];
        return (
          (mutual && positiveLabels.has(mutual)) ||
          (oneSided && positiveLabels.has(oneSided))
        );
      };
      const areAllied = (idA: string, idB: string) =>
        alliances.some(
          (a) => a.members.includes(idA) && a.members.includes(idB)
        ) || isCloseWith(idA, idB);
      const primaryTarget = idolCanceledTarget ? idolCanceledTarget : booted;
      const altTarget = idolCanceledTarget ? booted : runnerUp;
      const majorityCount = Math.max(1, Math.ceil(voters.length * 0.65));
      const hostileLabels = new Set([
        "Rival",
        "Bitter Rival",
        "Target",
        "Distrust",
        "Betrayed",
        "Nemesis",
      ]);
      const isHostile = (idA: string, idB: string) => {
        const mutual = relationships[[idA, idB].sort().join("::")];
        const oneSided = relationships[`${idA}::${idB}::one`];
        return (
          (mutual && hostileLabels.has(mutual)) ||
          (oneSided && hostileLabels.has(oneSided))
        );
      };
      for (let i = 0; i < voters.length; i++) {
        const voter = voters[i];
        const alliedWithPrimary = areAllied(voter.id, primaryTarget.id);
        const flipChance = isHostile(voter.id, primaryTarget.id)
          ? 0.45
          : voter.strategy >= 7
            ? 0.15
            : 0.05;
        const flipped = alliedWithPrimary && Math.random() < flipChance;
        if (flipped) {
          roundLogs.push(
            `âš¡ ${voter.name} flips on their alliance and targets ${primaryTarget.name}!`
          );
        }
        const voterEquity =
          voter.social * 0.45 + voter.strategy * 0.35 + voter.physical * 0.2;
        const altEquity =
          altTarget.social * 0.45 +
          altTarget.strategy * 0.35 +
          altTarget.physical * 0.2;
        const endgameFlipOnAlt =
          mergedNow &&
          !flipped &&
          areAllied(voter.id, altTarget.id) &&
          voter.strategy >= 6 &&
          altEquity > voterEquity + 0.5 &&
          Math.random() < 0.25;
        if (endgameFlipOnAlt) {
          roundLogs.push(
            `âš¡ ${voter.name} realizes they can't beat ${altTarget.name} in the end and flips on their alliance!`
          );
        }
        let targetChar = endgameFlipOnAlt
          ? altTarget
          : alliedWithPrimary && !flipped && !areAllied(voter.id, altTarget.id)
            ? altTarget
            : i < majorityCount || flipped
              ? primaryTarget
              : altTarget;
        if (targetChar.id === voter.id) {
          targetChar =
            vulnerable.find((m) => m.id !== voter.id && m.id !== targetChar.id) ??
            vulnerable.find((m) => m.id !== voter.id) ??
            targetChar;
        }
        if (blockedVoterIds.has(voter.id)) {
          voterMap[voter.id] = "—";
          continue;
        }
        votes.push(targetChar.name);
        voterMap[voter.id] = targetChar.name;
      }
    }
    if (removeOneVote && votes.length > 0) {
      votes.pop();
    }
    if (extraVoteTargetName) {
      votes.push(extraVoteTargetName);
      if (extraVotePlayerId) {
        const existing = voterMap[extraVotePlayerId];
        voterMap[extraVotePlayerId] = existing
          ? `${existing} / ${extraVoteTargetName}`
          : extraVoteTargetName;
      }
    }
    for (const fa of forcedAdvantages) {
      const adv = fa.advantage;
      if (adv === "Bank Your Vote") {
        voterMap[fa.playerId] = "Banked";
      } else if (adv === "Safety Without Power") {
        voterMap[fa.playerId] = "Safety";
      } else if (adv === "Shot in the Dark") {
        voterMap[fa.playerId] =
          idolCanceledTarget?.id === fa.playerId
            ? "Shot (Safe)"
            : "Shot (No Vote)";
      }
    }
    // Suspenseful Survivor urn order: shuffle all minority votes with (majorityNeeded - 1)
    // of the leader's votes so all minority votes are read in unpredictable order before clinching
    const buckets: Record<string, string[]> = {};
    votes.forEach((name) => {
      if (!buckets[name]) buckets[name] = [];
      buckets[name].push(name);
    });
    const sortedBuckets = Object.values(buckets).sort(
      (a, b) => b.length - a.length
    );
    const leaderBucket = sortedBuckets[0] ?? [];
    const minorityVotes = sortedBuckets.slice(1).flat();
    const preClinchCount = Math.max(0, leaderBucket.length - 1);
    const suspensePool = [
      ...minorityVotes,
      ...leaderBucket.slice(0, preClinchCount),
    ].sort(() => Math.random() - 0.5);
    const orderedVotes = [
      ...suspensePool,
      ...leaderBucket.slice(preClinchCount),
    ];

    // Check for tie vote
    const validBuckets = Object.entries(buckets)
      .filter(([name]) => !idolCanceledTarget || name !== idolCanceledTarget.name)
      .sort((a, b) => b[1].length - a[1].length);
    let revoteVoterMap: Record<string, string> | undefined = undefined;
    let isRockDraw = false;
    let isFireMaking = false;
    if (
      validBuckets.length >= 2 &&
      validBuckets[0][1].length === validBuckets[1][1].length
    ) {
      const tieCount = validBuckets[0][1].length;
      const tiedNames = validBuckets
        .filter(([, arr]) => arr.length === tieCount)
        .map(([name]) => name);
      const revotePool = vulnerable.filter((m) => tiedNames.includes(m.name));
      if (
        remaining.length === 4 &&
        revotePool.length === 2 &&
        !(finaleFormat === "jury-eliminate" && finalCount === 4)
      ) {
        isFireMaking = true;
        const fireScore = (m: CharacterRecord) =>
          m.physical * 0.4 +
          m.strategy * 0.4 +
          m.social * 0.2 +
          (Math.random() * 1.6 - 0.8);
        const [p1, p2] = revotePool;
        const fireWinner = fireScore(p1) >= fireScore(p2) ? p1 : p2;
        const fireLoser = fireWinner.id === p1.id ? p2 : p1;
        booted = fireLoser;
        roundLogs.push(
          `ðŸ”¥ 2-2 tie at Final 4! No revote — ${p1.name} and ${p2.name} face off in a Fire-Making Challenge. ${fireWinner.name} wins fire and advances to Final 3; ${fireLoser.name} is eliminated in 4th place.`
        );
      } else if (revotePool.length >= 2) {
        roundLogs.push(
          `âš–ï¸ Tie Vote (${tieCount}-${tieCount}) between ${tiedNames.join(" & ")}! Going to a revote...`
        );
        revoteVoterMap = {};
        const revoteCounts: Record<string, number> = {};
        voters
          .filter((v) => !tiedNames.includes(v.name))
          .forEach((v) => {
            const origName = voterMap[v.id];
            const origTarget = revotePool.find((m) => m.name === origName);
            const pick =
              origTarget && Math.random() < 0.85
                ? origTarget
                : revotePool[Math.floor(Math.random() * revotePool.length)];
            revoteVoterMap![v.id] = pick.name;
            revoteCounts[pick.name] = (revoteCounts[pick.name] || 0) + 1;
          });
        const sortedRevote = Object.entries(revoteCounts).sort(
          (a, b) => b[1] - a[1]
        );
        if (
          sortedRevote.length >= 2 &&
          sortedRevote[0][1] === sortedRevote[1][1]
        ) {
          if (
            remaining.length === 4 &&
            revotePool.length === 2 &&
            !(finaleFormat === "jury-eliminate" && finalCount === 4)
          ) {
            isFireMaking = true;
            const fireScore = (m: CharacterRecord) =>
              m.physical * 0.4 +
              m.strategy * 0.4 +
              m.social * 0.2 +
              (Math.random() * 1.6 - 0.8);
            const [p1, p2] = revotePool;
            const fireWinner = fireScore(p1) >= fireScore(p2) ? p1 : p2;
            const fireLoser = fireWinner.id === p1.id ? p2 : p1;
            booted = fireLoser;
            roundLogs.push(
              `ðŸ”¥ Deadlocked 2-2 tie at Final 4! ${p1.name} and ${p2.name} face off in a Fire-Making Challenge. ${fireWinner.name} wins fire and advances to Final 3; ${fireLoser.name} is eliminated in 4th place.`
            );
          } else {
            isRockDraw = true;
            const rockPool = vulnerable.filter(
              (m) => !tiedNames.includes(m.name)
            );
            const rockVictim =
              rockPool.length > 0
                ? rockPool[Math.floor(Math.random() * rockPool.length)]
                : revotePool[Math.floor(Math.random() * revotePool.length)];
            booted = rockVictim;
            roundLogs.push(
              `ðŸª¨ Deadlocked tie! Drawing rocks... ${rockVictim.name} draws the odd rock and is eliminated!`
            );
          }
        } else if (sortedRevote.length > 0) {
          const revoteBoot = vulnerable.find(
            (m) => m.name === sortedRevote[0][0]
          );
          if (revoteBoot) {
            booted = revoteBoot;
            roundLogs.push(
              `âš–ï¸ Revote breaks the tie: ${revoteBoot.name} is eliminated!`
            );
          }
        }
      }
    } else if (validBuckets.length >= 1) {
      const actualTop = vulnerable.find(
        (m) => m.name === validBuckets[0][0]
      );
      if (actualTop) booted = actualTop;
    }

    setImmunityOverride("auto");
    setIdolPlayerId("auto");
    setLogs((prev) => [...roundLogs.reverse(), ...prev]);
    setVoteReveal({
      votes: orderedVotes,
      revealedCount: 0,
      booted,
      targetTribeId: targetTribe.id,
      targetTribeName: targetTribe.name,
      day,
      idolCanceledTarget,
      voterMap,
      revoteVoterMap,
      isRockDraw,
      isFireMaking,
      nextTribes: contextTribes,
    });
    setPhase("reading");
    setDirectedVotes({});
  }

  function getThreatStatus(player: CharacterRecord, resumeScore = 0) {
    const threatScore =
      player.physical * 0.4 + player.strategy * 0.35 + resumeScore;
    const winEquity =
      player.social * 0.45 + player.strategy * 0.35 + player.physical * 0.2;
    if (threatScore >= 6.0) return "High Threat" as const;
    if (winEquity >= 6.0 && threatScore < 5.0)
      return "Under-the-Radar" as const;
    if (winEquity < 4.5 && threatScore < 4.0) return "Goat" as const;
    return "Balanced" as const;
  }

  function finalizeVoteReveal(reveal: NonNullable<typeof voteReveal>) {
    if (!setup) return;
    if (reveal.isFtc) {
      const counts: Record<string, number> = {};
      remaining.forEach((f) => {
        counts[f.id] = 0;
      });
      reveal.votes.forEach((name) => {
        const f = remaining.find((m) => m.name === name);
        if (f) counts[f.id] = (counts[f.id] || 0) + 1;
      });
      const ranked = [...remaining].sort(
        (a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)
      );
      const placements: Record<string, { rank: 1 | 2 | 3; votes: number }> = {};
      const runnerUpTie =
        ranked.length === 3 &&
        (counts[ranked[1].id] || 0) === (counts[ranked[2].id] || 0);
      ranked.forEach((f, i) => {
        placements[f.id] = {
          rank: (i === 2 && runnerUpTie ? 2 : i + 1) as 1 | 2 | 3,
          votes: counts[f.id] || 0,
        };
      });
      setFtcPlacements(placements);
      const jurySummary = ranked.map((f) => counts[f.id] || 0).join("-");
      setVotingHistory((prev) => [
        ...prev,
        {
          round,
          day: reveal.day,
          tribeName: "Finale",
          tribeColor: "#D49B2A",
          eliminatedName: reveal.booted.name,
          eliminatedId: reveal.booted.id,
          voteSummary: jurySummary,
          votesByVoter: reveal.voterMap,
          isFtc: true,
        },
      ]);
      const ftcLine = `ðŸ† Day ${reveal.day} — Final Tribal Council: ${reveal.booted.name} is crowned Sole Survivor of ${setup.seasonName}!`;
      setWinner(reveal.booted);
      setLastRoundVotes({});
      setLogs((prev) => [ftcLine, ...prev]);
      setPhase("camp");
      setVoteReveal(null);
      return;
    }
    const nth = formatOrdinal(eliminated.length + 1);
    const bootedStatus = getThreatStatus(
      reveal.booted,
      resumeScores[reveal.booted.id] || 0
    );
    const sparedGoat = reveal.nextTribes
      .find((t) => t.id === reveal.targetTribeId)
      ?.members.find(
        (m) =>
          m.id !== reveal.booted.id &&
          getThreatStatus(m, resumeScores[m.id] || 0) === "Goat"
      );
    const reasonTag =
      bootedStatus === "High Threat"
        ? " Voted out — biggest perceived threat left."
        : sparedGoat
          ? ` (${sparedGoat.name} spared — seen as a non-threat to take to the Final 2.)`
          : "";
    const hostLabel = setup.hostName || "Host";
    const isJuryBoot =
      reveal.targetTribeName === "Merged Tribe" ||
      isMerged ||
      remaining.length <= setup.mergeAt;
    const totalCast = remaining.length + eliminated.length;
    const preMergeBoots = Math.max(0, totalCast - setup.mergeAt);
    const jurorNum = Math.max(1, eliminated.length - preMergeBoots + 1);
    const jurorSuffix =
      jurorNum % 10 === 1 && jurorNum % 100 !== 11
        ? "st"
        : jurorNum % 10 === 2 && jurorNum % 100 !== 12
          ? "nd"
          : jurorNum % 10 === 3 && jurorNum % 100 !== 13
            ? "rd"
            : "th";
    const juryPhrase = isJuryBoot
      ? ` and the ${jurorNum}${jurorSuffix} member of our jury`
      : "";
    const hostLine = isNonElimination
      ? `Day ${reveal.day}: ðŸ›¡ï¸ ${hostLabel}: "Non-Elimination Twist! ${reveal.booted.name} received the most votes, but nobody is going home tonight."`
      : `Day ${reveal.day}: ðŸ”¥ ${hostLabel}: "The ${nth} person voted out of Survivor ${seasonName}${juryPhrase}: ${reveal.booted.name}."${reasonTag}`;

    // Award +0.2 resumeScore to voters in the majority
    setResumeScores((prev) => {
      const next = { ...prev };
      Object.entries(reveal.voterMap).forEach(([voterId, votedName]) => {
        if (votedName === reveal.booted.name) {
          next[voterId] = (next[voterId] || 0) + 0.2;
        }
      });
      return next;
    });
    const updatedTribes = isNonElimination
      ? reveal.nextTribes
      : reveal.nextTribes.map((t) =>
          t.id === reveal.targetTribeId
            ? {
                ...t,
                members: t.members.filter((m) => m.id !== reveal.booted.id),
              }
            : t
        );

    const canceledName = reveal.idolCanceledTarget?.name ?? null;
    const tallyCounts: Record<string, number> = {};
    Object.values(reveal.voterMap).forEach((raw) => {
      if (
        !raw ||
        raw === "—" ||
        raw === "Banked" ||
        raw === "Safety" ||
        raw === "Shot (Safe)" ||
        raw === "Shot (No Vote)"
      ) {
        return;
      }
      raw.split(" / ").forEach((name) => {
        if (!name || name === "—") return;
        if (canceledName && name === canceledName) return;
        tallyCounts[name] = (tallyCounts[name] || 0) + 1;
      });
    });
    const voteSummary = Object.values(tallyCounts)
      .sort((a, b) => b - a)
      .join("-");
    const tribeObj = reveal.nextTribes.find(
      (t) => t.id === reveal.targetTribeId
    );

    setVotingHistory((prev) => [
      ...prev,
      {
        round,
        day: reveal.day,
        tribeName: reveal.targetTribeName,
        tribeColor: tribeObj?.color ?? "#D49B2A",
        eliminatedName: reveal.booted.name,
        eliminatedId: reveal.booted.id,
        voteSummary: voteSummary || "—",
        votesByVoter: reveal.voterMap,
        revoteByVoter: (
          reveal as { revoteVoterMap?: Record<string, string> }
        ).revoteVoterMap,
        isRockDraw: (reveal as { isRockDraw?: boolean }).isRockDraw,
        isFireMaking: (reveal as { isFireMaking?: boolean }).isFireMaking,
        idolCanceledName: canceledName,
        isNonElimination,
      },
    ]);

    setLastRoundVotes((prev) => ({ ...prev, ...reveal.voterMap }));
    if (!isNonElimination && reveal.booted) {
      setTribes((prev) => {
        const updated = prev.map((t) => ({
          ...t,
          members: t.members.filter((m) => m.id !== reveal.booted.id),
        }));
        const newRemaining = updated.flatMap((t) => t.members);
        if (
          !isMerged &&
          setup &&
          pendingTribalTribeId === null &&
          newRemaining.length <= setup.mergeAt &&
          newRemaining.length > finalCount
        ) {
          setIsMerged(true);
          setLogs((l) => [
            `ðŸ¤ Merge Phase! The remaining ${newRemaining.length} castaways have merged into one tribe.`,
            ...l,
          ]);
          return [
            {
              id: 99,
              name: setup?.mergeName?.trim() || "Merged Tribe",
              color: setup.mergeColor || "#D49B2A",
              logoUrl: "",
              members: newRemaining,
            },
          ];
        }
        return updated;
      });
    }
    if (!isNonElimination) {
      setEliminated((prev) => [
        { char: reveal.booted, day: reveal.day, tribeName: reveal.targetTribeName },
        ...prev,
      ]);
    }
    setIsNonElimination(false);
    setLogs((prev) => [hostLine, ...prev]);
    setRound((r) => r + 1);
    if (pendingTribalTribeId === null) {
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
    }
    if (pendingTribalTribeId !== null) {
      const nextTribe = reveal.nextTribes.find(
        (t) => t.id === pendingTribalTribeId
      );
      setPendingTribalTribeId(null);
      setVoteReveal(null);
      if (nextTribe && nextTribe.members.length > 0) {
        const nextDisc = generateTribalDiscussions(nextTribe.members, null);
        setTribalContext({
          targetTribeId: nextTribe.id,
          immuneId: null,
          roundLogs: [],
          discussions: nextDisc,
          mergedNow: reveal.mergedNow,
          nextTribes: reveal.nextTribes,
        });
        setPhase("tribal");
        return;
      }
    }
    setPhase("camp");
    setTribalContext(null);
    setVoteReveal(null);
  }

  function revealNextVote() {
    if (!voteReveal) return;
    const idx = voteReveal.revealedCount;
    if (idx >= voteReveal.votes.length) {
      finalizeVoteReveal(voteReveal);
      return;
    }
    const v = voteReveal.votes[idx];
    const prefix =
      idx === 0
        ? "First vote"
        : idx === voteReveal.votes.length - 1
          ? "Final vote"
          : "Next vote";
    const voteLine = ` ${prefix}: ${v}${
      voteReveal.idolCanceledTarget && v === voteReveal.idolCanceledTarget.name
        ? " (Does not count)"
        : ""
    }`;
    const reaction = getReactionLog(v);
    setLogs((prev) => [reaction, voteLine, ...prev]);

    const nextCount = idx + 1;
    const validTally: Record<string, number> = {};
    voteReveal.votes.slice(0, nextCount).forEach((name) => {
      if (
        !voteReveal.idolCanceledTarget ||
        name !== voteReveal.idolCanceledTarget.name
      ) {
        validTally[name] = (validTally[name] || 0) + 1;
      }
    });
    const sortedCounts = Object.values(validTally).sort((a, b) => b - a);
    const leaderCount = sortedCounts[0] ?? 0;
    const runnerUpCount = sortedCounts[1] ?? 0;
    const remainingVotes = voteReveal.votes.length - nextCount;
    const hasClinched = leaderCount > runnerUpCount + remainingVotes;

    if (hasClinched || nextCount >= voteReveal.votes.length) {
      finalizeVoteReveal({ ...voteReveal, revealedCount: nextCount });
    } else {
      setVoteReveal({ ...voteReveal, revealedCount: nextCount });
    }
  }

  function skipAllVotes() {
    if (!voteReveal) return;
    const remainingVotes = voteReveal.votes.slice(voteReveal.revealedCount);
    const newLines: string[] = [];
    remainingVotes.forEach((v, offset) => {
      const idx = voteReveal.revealedCount + offset;
      const prefix =
        idx === 0
          ? "First vote"
          : idx === voteReveal.votes.length - 1
            ? "Final vote"
            : "Next vote";
      newLines.push(
        ` ${prefix}: ${v}${
          voteReveal.idolCanceledTarget && v === voteReveal.idolCanceledTarget.name
            ? " (Does not count)"
            : ""
        }`
      );
      if (offset === 0) {
        newLines.push(getReactionLog(v));
      }
    });
    setLogs((prev) => [...newLines.reverse(), ...prev]);
    finalizeVoteReveal({ ...voteReveal, revealedCount: voteReveal.votes.length });
  }

  function resolveFinalTribal() {
    const finalists = remaining;
    if (finalists.length === 0) return;

    const mergedBoots = eliminated.filter((e) => e.tribeName === "Merged Tribe");
    const jury = (
      mergedBoots.length > 0
        ? mergedBoots
        : eliminated.slice(0, Math.min(9, eliminated.length))
    ).map((e) => e.char);
    const day = currentDay;
    // Environmental Mechanics: decrement existing conditions & roll for new location-based condition
    const nextConditions: typeof envConditions = {};
    for (const [cid, cond] of Object.entries(envConditions)) {
      if (cond.roundsLeft > 1) {
        nextConditions[cid] = { ...cond, roundsLeft: cond.roundsLeft - 1 };
      }
    }
    const lowResources =
      activeLoc.stats.shelter.value <= 2 || activeLoc.stats.water.value <= 2;
    const riskChance =
      activeLoc.stats.risk.severity === "high"
        ? 0.4
        : activeLoc.stats.risk.severity === "moderate"
          ? 0.22
          : 0.1;
    const totalEnvChance = riskChance + (lowResources ? 0.12 : 0);
    if (remaining.length > 0 && Math.random() < totalEnvChance) {
      const target = remaining[Math.floor(Math.random() * remaining.length)];
      const isPhy = lowResources || Math.random() < 0.65;
      const stat: "PHY" | "SOC" = isPhy ? "PHY" : "SOC";
      const label = lowResources && isPhy
        ? `${activeLoc.stats.risk.label} Fatigue`
        : activeLoc.stats.risk.label;
      const roundsLeft = Math.random() < 0.5 ? 1 : 2;
      nextConditions[target.id] = { label, stat, delta: -1, roundsLeft };
      setLogs((prev) => [
        `Day ${day} (${activeLoc.name}): ${target.name} is affected by ${label} (-1 ${stat} for ${roundsLeft} round${roundsLeft > 1 ? "s" : ""}).`,
        ...prev,
      ]);
    }
    setEnvConditions(nextConditions);

    if (roundMode === "camp-only") {
      const speakers = remaining.slice(0, Math.min(2, remaining.length));
      const campEvents: string[] = [];
      if (speakers.length >= 2) {
        const a = speakers[0];
        const b = remaining[Math.floor(Math.random() * remaining.length)];
        if (b && b.id !== a.id) {
          const relPool = ["Trust", "Close Ally", "Respect", "Tension"];
          const chosenRel = relPool[Math.floor(Math.random() * relPool.length)];
          const key = [a.id, b.id].sort().join("::");
          setRelationships((prev) => ({ ...prev, [key]: chosenRel }));
          setRelationshipRounds((prev) => ({ ...prev, [key]: round }));
          campEvents.push(
            `ðŸ•ï¸ Day ${day} (Camp Life): ${a.name} & ${b.name} bond around camp (${chosenRel}).`
          );
        }
      }
      if (campEvents.length === 0) {
        campEvents.push(
          `ðŸ•ï¸ Day ${day} (Camp Life): Castaways strategize around camp.`
        );
      }
      setLogs((prev) => [...campEvents.reverse(), ...prev]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }

    if (roundMode === "reward") {
      const activeT = tribes.filter((t) => t.members.length > 0);
      const overrideRewardTribe =
        effectiveOverride !== "auto" && effectiveOverride !== "minigame"
          ? activeT.find((t) => String(t.id) === effectiveOverride)
          : null;
      const rewardTribe =
        activeT.length > 1
          ? overrideRewardTribe ??
            [...activeT].sort((a, b) => Math.random() - 0.5)[0]
          : null;
      const rewardWinnerChar = !rewardTribe
        ? (effectiveOverride !== "auto" && effectiveOverride !== "minigame"
            ? remaining.find((m) => m.id === effectiveOverride)
            : null) ??
          remaining[Math.floor(Math.random() * remaining.length)]
        : null;
      const rewardWinner = rewardTribe
        ? rewardTribe.name
        : rewardWinnerChar?.name ?? "Winner";
      if (rewardTribe) {
        setTribes((prev) =>
          prev.map((t) =>
            t.id === rewardTribe.id
              ? {
                  ...t,
                  members: t.members.map((m) => ({
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  })),
                }
              : t
          )
        );
      } else if (rewardWinnerChar) {
        setTribes((prev) =>
          prev.map((t) => ({
            ...t,
            members: t.members.map((m) =>
              m.id === rewardWinnerChar.id
                ? {
                    ...m,
                    physical: Math.min(10, m.physical + 1),
                    social: Math.min(10, m.social + 1),
                  }
                : m
            ),
          }))
        );
      }
      const rewardOptions = [
        {
          name: "Fresh Fruit & Protein Feast",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Camp Comfort, Tarps & Pillows",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Fishing Gear & Fire-Making Kit",
          effect: "+1 Physical & +1 Social",
        },
        {
          name: "Coffee, Pastries & Letters from Home",
          effect: "+1 Physical & +1 Social",
        },
      ];
      const chosenReward =
        rewardOptions[Math.floor(Math.random() * rewardOptions.length)];
      setLastReward({
        winnerName: rewardWinner,
        rewardName: chosenReward.name,
        effect: chosenReward.effect,
        day,
        color: rewardTribe?.color,
      });
      setLogs((prev) => [
        `ðŸŽ Day ${day} (Reward Challenge — ${roundChallenge}): ${rewardWinner} wins "${chosenReward.name}"! (${chosenReward.effect} for all members)`,
        ...prev,
      ]);
      setCurrentDay((d) => {
        const next = d + 1;
        setMinDay(next);
        setDayInput(String(next));
        return next;
      });
      return;
    }
    const ftcLogs: string[] = [];
    const tally: Record<string, number> = {};

    if (jury.length === 0) {
      const sole = [...finalists].sort(
        (a, b) => b.social + b.strategy - (a.social + a.strategy)
      )[0];
      setWinner(sole);
      setLogs((prev) => [
        `  Day ${day}  Final Tribal Council: ${sole.name} is crowned Sole Survivor!`,
        ...prev,
      ]);
      setPhase("camp");
      return;
    }

    const RELATIONSHIP_WEIGHTS: Record<string, number> = {
      "Ride or Die": 4.0,
      Soulmates: 3.8,
      Showmance: 3.5,
      "Unbreakable Bond": 3.3,
      "Secret Alliance": 3.0,
      "Close Ally": 2.8,
      Trust: 2.2,
      Mentor: 2.0,
      "ProtÃ©gÃ©": 2.0,
      Crush: 1.8,
      Respect: 1.2,
      "Uneasy Truce": 0.3,
      Acquaintance: 0,
      Frenemy: -0.3,
      Suspicious: -0.6,
      Tension: -0.8,
      "Annoyed By": -1.0,
      Distrust: -1.8,
      Rival: -2.4,
      Target: -2.8,
      Betrayed: -3.2,
      "Bitter Rival": -3.5,
      "Blood Feud": -3.8,
      Nemesis: -4.0,
      "Arch-Nemesis": -4.5,
    };
    const juryRelBonus = (jurorId: string, finalistId: string) => {
      const mutual = relationships[[jurorId, finalistId].sort().join("::")];
      const oneSided = relationships[`${jurorId}::${finalistId}::one`];
      const rel = oneSided || mutual;
      if (!rel) return 0;
      return RELATIONSHIP_WEIGHTS[rel] ?? 0;
    };

    const immuneFinalist =
      finaleFormat === "jury-eliminate" && finalists.length > 1
        ? [...finalists].sort(
            (a, b) =>
              (b.physical ?? 5) +
              (b.social ?? 5) +
              (b.strategy ?? 5) -
              ((a.physical ?? 5) + (a.social ?? 5) + (a.strategy ?? 5))
          )[0]
        : null;

    const eligibleFinalists = immuneFinalist
      ? finalists.filter((f) => f.id !== immuneFinalist.id)
      : finalists;

    const juryVotesList: string[] = [];
    const juryVoterMap: Record<string, string> = {};
    jury.forEach((juror) => {
      const directedId = juryVotes[juror.id];
      const directedFinalist =
        directedId && directedId !== "auto"
          ? eligibleFinalists.find((f) => f.id === directedId)
          : null;
      const relSign = finaleFormat === "jury-eliminate" ? -1 : 1;
      const chosen =
        directedFinalist ??
        [...eligibleFinalists].sort(
          (a, b) =>
            b.social * 0.5 +
            b.strategy * 0.5 +
            juryRelBonus(juror.id, b.id) * relSign +
            Math.random() * 3 -
            (a.social * 0.5 +
              a.strategy * 0.5 +
              juryRelBonus(juror.id, a.id) * relSign +
              Math.random() * 3)
        )[0];
      tally[chosen.id] = (tally[chosen.id] || 0) + 1;
      juryVotesList.push(chosen.name);
      juryVoterMap[juror.id] = chosen.name;
    });

    const topVotedId = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
    const isJuryEliminate =
      finaleFormat === "jury-eliminate" && finalists.length >= 2;
    const bootedOrWinner =
      eligibleFinalists.find((f) => f.id === topVotedId) ?? eligibleFinalists[0];

    if (isJuryEliminate) {
      setLogs((prev) => [
        ...(immuneFinalist
          ? [
              `Day ${day}: ðŸ›¡ï¸ ${immuneFinalist.name} won Final Immunity from the jury vote.`,
            ]
          : []),
        `Day ${day}: ðŸ—³ï¸ Jury voted to eliminate ${bootedOrWinner.name}!`,
        ...prev,
      ]);
    }

    const buckets: Record<string, string[]> = {};
    juryVotesList.forEach((name) => {
      if (!buckets[name]) buckets[name] = [];
      buckets[name].push(name);
    });
    const bucketList = Object.values(buckets).sort((a, b) => b.length - a.length);
    const orderedVotes: string[] = [];
    let added = true;
    while (added) {
      added = false;
      for (const bucket of bucketList) {
        const next = bucket.pop();
        if (next) {
          orderedVotes.push(next);
          added = true;
        }
      }
    }

    setVoteReveal({
      votes: orderedVotes,
      revealedCount: 0,
      booted: bootedOrWinner,
      targetTribeId: 99,
      targetTribeName: isJuryEliminate
        ? "Jury Elimination"
        : "Final Tribal Council",
      day,
      idolCanceledTarget: null,
      voterMap: juryVoterMap,
      nextTribes: isJuryEliminate
        ? tribes.map((t) => ({
            ...t,
            members: t.members.filter((m) => m.id !== bootedOrWinner.id),
          }))
        : tribes,
      isFtc: !isJuryEliminate,
    });
    setPhase("reading");
  }

  const [showLocPopover, setShowLocPopover] = useState(false);
  const [showBackConfirm, setShowBackConfirm] = useState(false);
  const [envConditions, setEnvConditions] = useState<
    Record<string, { label: string; stat: "PHY" | "SOC"; delta: -1; roundsLeft: number }>
  >({});
  const activeLoc =
    LOCATIONS.find(
      (l) =>
        l.id === setup?.locationTheme ||
        l.id.includes(setup?.locationTheme || "")
    ) || LOCATIONS[0];
  const locPalette = LOCATION_THEMES[activeLoc.id] || DEFAULT_LOCATION_THEME;

  const locationThemeStyles: Record<string, { background: string; borderColor: string }> = {
    island: {
      background: "linear-gradient(180deg, rgba(14, 42, 47, 0.45) 0%, rgba(10, 18, 14, 0.2) 100%)",
      borderColor: "rgba(56, 189, 248, 0.22)",
    },
    jungle: {
      background: "linear-gradient(180deg, rgba(16, 48, 22, 0.45) 0%, rgba(10, 18, 14, 0.2) 100%)",
      borderColor: "rgba(74, 222, 128, 0.22)",
    },
    outback: {
      background: "linear-gradient(180deg, rgba(58, 28, 14, 0.45) 0%, rgba(18, 12, 10, 0.2) 100%)",
      borderColor: "rgba(234, 88, 12, 0.28)",
    },
    desert: {
      background: "linear-gradient(180deg, rgba(52, 40, 18, 0.45) 0%, rgba(18, 16, 10, 0.2) 100%)",
      borderColor: "rgba(212, 155, 42, 0.28)",
    },
    "tropical-island": {
      background: "linear-gradient(180deg, rgba(14, 42, 47, 0.45) 0%, rgba(10, 18, 14, 0.2) 100%)",
      borderColor: "rgba(56, 189, 248, 0.22)",
    },
    "dense-jungle": {
      background: "linear-gradient(180deg, rgba(16, 48, 22, 0.45) 0%, rgba(10, 18, 14, 0.2) 100%)",
      borderColor: "rgba(74, 222, 128, 0.22)",
    },
    "scorching-outback": {
      background: "linear-gradient(180deg, rgba(58, 28, 14, 0.45) 0%, rgba(18, 12, 10, 0.2) 100%)",
      borderColor: "rgba(234, 88, 12, 0.28)",
    },
    "arid-desert": {
      background: "linear-gradient(180deg, rgba(52, 40, 18, 0.45) 0%, rgba(18, 16, 10, 0.2) 100%)",
      borderColor: "rgba(212, 155, 42, 0.28)",
    },
    "pine-coastline": {
      background: "linear-gradient(180deg, rgba(18, 36, 42, 0.48) 0%, rgba(10, 16, 18, 0.2) 100%)",
      borderColor: "rgba(100, 160, 175, 0.28)",
    },
    "alpine-valley": {
      background: "linear-gradient(180deg, rgba(20, 44, 34, 0.48) 0%, rgba(10, 18, 14, 0.2) 100%)",
      borderColor: "rgba(110, 190, 150, 0.28)",
    },
    "bamboo-riverbank": {
      background: "linear-gradient(180deg, rgba(28, 52, 22, 0.48) 0%, rgba(12, 18, 10, 0.2) 100%)",
      borderColor: "rgba(132, 204, 22, 0.26)",
    },
    "savanna-riverbed": {
      background: "linear-gradient(180deg, rgba(56, 38, 16, 0.48) 0%, rgba(18, 14, 10, 0.2) 100%)",
      borderColor: "rgba(217, 119, 6, 0.28)",
    },
  };
  const activeLocStyle =
    locationThemeStyles[setup?.locationTheme || "island"] || locationThemeStyles.island;

  return (
    <div
      className="sim-themed space-y-5 rounded-3xl border p-4 sm:p-5 transition-colors duration-300"
      style={
        {
          "--sim-surface": locPalette.surface,
          "--sim-surface-nested": locPalette.nested,
          "--sim-border": locPalette.border,
          "--sim-accent": locPalette.accent,
          "--sim-accent-soft": locPalette.accentSoft,
          backgroundColor: "var(--sim-surface)",
          borderColor: "var(--sim-border)",
        } as React.CSSProperties
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col items-start">
          {onBack && (
            <button
              type="button"
              onClick={() => setShowBackConfirm(true)}
              className="mb-2 inline-flex items-center gap-1.5 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 hover:bg-[#223A21] px-2.5 py-1 text-xs font-medium text-[#a7b5a6] hover:text-[#f2efe9] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Simulations
            </button>
          )}
          <input
            type="text"
            value={seasonName}
            onChange={(e) => setSeasonName(e.target.value)}
            onBlur={() => {
              if (!seasonName.trim()) setSeasonName("Untitled Season");
            }}
            aria-label="Season Name"
            className="bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9] border-b border-transparent hover:border-[#4B724D]/50 focus:border-[#D49B2A] focus:outline-none w-full max-w-md"
          />
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#a7b5a6]">
            <span>
              Day {currentDay} · {isMerged ? "Merge Phase" : "Pre-Merge"} ·{" "}
              {remaining.length} Players Remaining ·{" "}
              {isMerged || remaining.length <= setup.mergeAt
                ? "Jury Active"
                : `Jury at ${setup.mergeAt}`}
              {setup.hostName ? ` · Host: ${setup.hostName}` : ""}
            </span>
            <div
              className="relative inline-block"
              onMouseEnter={() => setShowLocPopover(true)}
              onMouseLeave={() => setShowLocPopover(false)}
            >
              <button
                type="button"
                onClick={() => setShowLocPopover((v) => !v)}
                style={{
                  borderColor: "var(--sim-accent)",
                  backgroundColor: "var(--sim-accent-soft)",
                  color: "var(--sim-accent)",
                }}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition"
              >
                <span>{activeLoc.name}</span>
                <span className="text-[#a7b5a6]">•</span>
                <span>{activeLoc.stats.difficulty.split(" (")[0]}</span>
              </button>

              {showLocPopover && (
                <div className="absolute left-0 top-full mt-2 z-50 w-72 rounded-xl border border-[#4B724D]/55 bg-[#0d170e]/95 backdrop-blur-md p-3.5 shadow-2xl text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-[#4B724D]/30 pb-2">
                    <span className="font-bold text-[#f2efe9]">{activeLoc.name}</span>
                    <span className="text-[10px] font-semibold text-[#D49B2A]">
                      {activeLoc.stats.difficulty}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Shelter</p>
                      <p className="font-semibold text-[#f2efe9]">
                        {activeLoc.stats.shelter.rating} ({activeLoc.stats.shelter.value}/5)
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Foraging</p>
                      <p className="font-semibold text-emerald-300">
                        {activeLoc.stats.foraging.rating} ({activeLoc.stats.foraging.value}/5)
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Freshwater</p>
                      <p className="font-semibold text-[#D49B2A]">
                        {activeLoc.stats.water.rating} ({activeLoc.stats.water.value}/5)
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-[#a7b5a6]">Env. Risk</p>
                      <p className="font-semibold text-[#C84B22] truncate">
                        {activeLoc.stats.risk.label}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {winner && (
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/explore", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    seasonName: setup.seasonName,
                    winnerName: winner.name,
                    dayCount: round * 3,
                    castCount: remaining.length + eliminated.length,
                    summary: `${winner.name} won ${setup.seasonName} on Day ${round * 3}.`,
                  }),
                });
                if (res.ok) {
                  showToast("Simulation shared globally to Explore Simulations!");
                } else {
                  showToast("Sign in to share simulations globally.");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#8fb891]/40 bg-[#142214]/80 hover:bg-[#223A21] px-3.5 py-2.5 text-xs font-semibold text-[#8fb891] transition"
            >
              Share Globally
            </button>
          )}
          {roundSnapshot && phase === "camp" && (
            <button
              type="button"
              onClick={() =>
                setPendingDirectorConfirm({
                  title: "Redo Round",
                  message:
                    "Are you sure you want to undo the last round and restore the previous state?",
                  confirmLabel: "Redo Round",
                  onConfirm: handleRedoRound,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D49B2A]/40 bg-[#152216]/80 hover:bg-[#1d301e] px-3.5 py-2.5 text-xs font-semibold text-[#D49B2A] transition"
              title="Undo the last round and replay it"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Redo Round
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowEquityBoard((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              showEquityBoard
                ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#f2ca68]"
                : "border-[#4B724D]/50 bg-[#142214]/80 hover:bg-[#223A21] text-[#f2efe9]"
            }`}
            title="View live Threat & Win Equity rankings"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
            Power Rankings
          </button>
          <button
            type="button"
            onClick={() => setConfirmRestart(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 hover:bg-[#223A21] px-3.5 py-2.5 text-xs font-semibold text-[#f2efe9] transition"
            title="Restart the entire season from Day 1 with the same tribes"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#D49B2A]" />
            Restart Season
          </button>

          <button
            type="button"
            onClick={() =>
              setPendingDirectorConfirm({
                title: "Save Simulation",
                message:
                  "Are you sure you want to save your current simulation progress?",
                confirmLabel: "Save",
                onConfirm: handleSaveSimulation,
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              saveStatus === "saved"
                ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                : "border-[#D49B2A]/40 bg-[#152216]/80 hover:bg-[#1d301e] text-[#f2efe9]"
            }`}
          >
            {saveStatus === "saved" ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 text-[#D49B2A]" />
                Save
              </>
            )}
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/50 px-2.5 py-1.5">
              <span className="text-[11px] font-medium text-red-200 px-1">
                Delete?
              </span>
              <button
                type="button"
                onClick={() =>
                  setPendingDirectorConfirm({
                    title: "Delete Simulation",
                    message:
                      "Are you sure you want to permanently delete this simulation? This cannot be undone.",
                    confirmLabel: "Delete",
                    onConfirm: handleDeleteSimulation,
                  })
                }
                className="rounded-lg bg-red-600 hover:bg-red-500 px-2.5 py-1 text-[11px] font-bold text-white transition"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-[#f2efe9] transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-[#152216]/80 hover:border-red-500/60 hover:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-300 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}

          {winner ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#D49B2A] bg-[#D49B2A]/20 px-4 py-2.5 text-xs font-bold text-[#D49B2A]">
              <Trophy className="h-4 w-4" />
              Sole Survivor: {winner.name}
            </div>
          ) : phase === "ftc" ? (
            <button
              type="button"
              onClick={resolveFinalTribal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0c120d] transition"
            >
              <Trophy className="h-3.5 w-3.5" />
              Read Jury Votes &amp; Crown Winner
            </button>
          ) : null}
        </div>
      </div>

      {/* Live Threat & Win Equity Board */}
      {showEquityBoard && (
        <div className="torch-glass rounded-2xl border border-[#D49B2A]/40 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#f2efe9] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D49B2A]" />
                Live Threat &amp; Win Equity Rankings ({remaining.length}{" "}
                Active)
              </h2>
              <p className="text-[11px] text-[#a7b5a6]">
                Updates dynamically with Resume Score, active alliances, and
                positive/negative relationships.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEquityBoard(false)}
              className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-[#a7b5a6] hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="overflow-x-auto max-h-[540px] overflow-y-auto pr-1">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="sticky top-0 bg-[#0d170e] z-10 border-b border-[#4B724D]/30 text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Castaway</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-4 w-36">Win Equity</th>
                  <th className="py-2 pr-4 w-36">Threat</th>
                  <th className="py-2 pr-3 text-center">Correct Votes</th>
                  <th className="py-2 pr-3 text-center">Votes Received</th>
                  <th className="py-2">Likely Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {remaining
                  .map((m) => {
                    const resume = resumeScores[m.id] || 0;
                    const threatScore =
                      m.physical * 0.4 + m.strategy * 0.35 + resume;
                    const posCount = Object.entries(relationships).filter(
                      ([key, label]) => {
                        const [a, b] = key.split("::");
                        return (
                          (a === m.id || b === m.id) &&
                          [
                            "Close Ally",
                            "Ride or Die",
                            "Soulmates",
                            "Unbreakable Bond",
                            "Trust",
                            "Secret Alliance",
                            "Showmance",
                            "Crush",
                            "Mentor",
                            "ProtÃ©gÃ©",
                            "Respect",
                          ].includes(label)
                        );
                      }
                    ).length;
                    const negCount = Object.entries(relationships).filter(
                      ([key, label]) => {
                        const [a, b] = key.split("::");
                        return (
                          (a === m.id || b === m.id) &&
                          [
                            "Rival",
                            "Bitter Rival",
                            "Target",
                            "Distrust",
                            "Betrayed",
                            "Annoyed By",
                            "Blood Feud",
                            "Nemesis",
                            "Arch-Nemesis",
                          ].includes(label)
                        );
                      }
                    ).length;
                    const allianceCount = alliances.filter((al) =>
                      al.members.includes(m.id)
                    ).length;
                    const winEquity = Math.max(
                      0,
                      m.social * 0.45 +
                        m.strategy * 0.35 +
                        m.physical * 0.2 +
                        posCount * 0.25 -
                        negCount * 0.2 +
                        allianceCount * 0.3
                    );
                    const status = getThreatStatus(m, resume);
                    const myTribe = tribes.find((t) =>
                      t.members.some((tm) => tm.id === m.id)
                    );
                    const tribemates = (myTribe?.members ?? remaining).filter(
                      (tm) => tm.id !== m.id
                    );
                    const targetScore = (tm: CharacterRecord) => {
                      const baseThreat =
                        tm.physical * 0.4 +
                        tm.strategy * 0.35 +
                        (resumeScores[tm.id] || 0);
                      const sharedAlliance = alliances.some(
                        (al) =>
                          al.members.includes(m.id) &&
                          al.members.includes(tm.id)
                      );
                      const mutual =
                        relationships[[m.id, tm.id].sort().join("::")];
                      const oneSided = relationships[`${m.id}::${tm.id}::one`];
                      const rel = oneSided || mutual;
                      const relWeights: Record<string, number> = {
                        "Ride or Die": 4.0,
                        Soulmates: 3.8,
                        Showmance: 3.5,
                        "Unbreakable Bond": 3.3,
                        "Secret Alliance": 3.0,
                        "Close Ally": 2.8,
                        Trust: 2.2,
                        Mentor: 2.0,
                        "ProtÃ©gÃ©": 2.0,
                        Crush: 1.8,
                        Respect: 1.2,
                        "Uneasy Truce": 0.3,
                        Acquaintance: 0,
                        Frenemy: -0.3,
                        Suspicious: -0.6,
                        Tension: -0.8,
                        "Annoyed By": -1.0,
                        Distrust: -1.8,
                        Rival: -2.4,
                        Target: -2.8,
                        Betrayed: -3.2,
                        "Bitter Rival": -3.5,
                        "Blood Feud": -3.8,
                        Nemesis: -4.0,
                        "Arch-Nemesis": -4.5,
                      };
                      const relVal = rel ? (relWeights[rel] ?? 0) : 0;
                      return (
                        baseThreat - (sharedAlliance ? 3.5 : 0) - relVal * 1.2
                      );
                    };
                    const likelyTarget = [...tribemates].sort(
                      (a, b) => targetScore(b) - targetScore(a)
                    )[0];
                    return {
                      m,
                      myTribe,
                      threatScore,
                      winEquity,
                      resume,
                      status,
                      likelyTarget,
                      correctVotes: votingHistory.filter(
                        (h) =>
                          h.tribeName !== "Finale" &&
                          h.eliminatedId !== "none" &&
                          h.votesByVoter[m.id] === h.eliminatedName
                      ).length,
                      votesReceived: votingHistory.reduce(
                        (sum, h) =>
                          h.tribeName === "Finale"
                            ? sum
                            : sum +
                              Object.values(h.votesByVoter).filter(
                                (v) => v === m.name
                              ).length,
                        0
                      ),
                    };
                  })
                  .sort((a, b) => b.winEquity - a.winEquity)
                  .map(
                    (
                      {
                        m,
                        myTribe,
                        threatScore,
                        winEquity,
                        resume,
                        status,
                        likelyTarget,
                        correctVotes,
                        votesReceived,
                      },
                      idx
                    ) => (
                      <tr key={m.id} className="hover:bg-white/5">
                        <td className="py-2 pr-3 font-mono text-[11px] font-bold text-[#D49B2A]">
                          #{idx + 1}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[10px] font-bold shrink-0">
                              {m.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={m.image_url}
                                  alt={m.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                m.name[0]?.toUpperCase()
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-[#f2efe9]">
                                {m.name}
                              </p>
                              {myTribe && (
                                <p
                                  className="text-[9px]"
                                  style={{ color: myTribe.color }}
                                >
                                  {myTribe.name}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2 pr-3">
                          <span className="rounded-full border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#c4cfc3]">
                            {status}
                          </span>
                        </td>
                        <td className="py-2 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-black/40 overflow-hidden">
                              <div
                                className="h-full bg-[#4B724D]"
                                style={{
                                  width: `${Math.min(100, (winEquity / 12) * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-[#8fb891] w-7 text-right">
                              {winEquity.toFixed(1)}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-black/40 overflow-hidden">
                              <div
                                className="h-full bg-[#C84B22]"
                                style={{
                                  width: `${Math.min(100, (threatScore / 12) * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="font-mono text-[11px] text-[#D49B2A] w-7 text-right">
                              {threatScore.toFixed(1)}
                            </span>
                          </div>
                          {resume > 0 && (
                            <p className="text-[9px] text-[#a7b5a6]">
                              Resume +{resume.toFixed(1)}
                            </p>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-center font-mono text-[11px] font-semibold text-[#8fb891]">
                          {correctVotes}
                        </td>
                        <td className="py-2 pr-3 text-center font-mono text-[11px] font-semibold text-[#C84B22]">
                          {votesReceived}
                        </td>
                        <td className="py-2 text-[11px] text-[#c4cfc3]">
                          {likelyTarget ? (
                            <button
                              type="button"
                              onClick={() => {
                                const targetThreat =
                                  likelyTarget.physical * 0.4 +
                                  likelyTarget.strategy * 0.35 +
                                  (resumeScores[likelyTarget.id] || 0);
                                const mutual =
                                  relationships[
                                    [m.id, likelyTarget.id].sort().join("::")
                                  ];
                                const oneSided =
                                  relationships[
                                    `${m.id}::${likelyTarget.id}::one`
                                  ];
                                const relLabel =
                                  oneSided || mutual || "Neutral";
                                const sharedAlliance = alliances.some(
                                  (al) =>
                                    al.members.includes(m.id) &&
                                    al.members.includes(likelyTarget.id)
                                );
                                setSelectedLikelyTarget({
                                  voter: m,
                                  target: likelyTarget,
                                  targetThreat,
                                  relLabel,
                                  sharedAlliance,
                                });
                              }}
                              className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 -ml-1.5 hover:bg-white/10 transition text-left cursor-pointer"
                            >
                              <div className="h-5 w-5 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[9px] font-bold shrink-0">
                                {likelyTarget.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={likelyTarget.image_url}
                                    alt={likelyTarget.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  likelyTarget.name[0]?.toUpperCase()
                                )}
                              </div>
                              <span className="underline decoration-white/20 underline-offset-2">
                                {likelyTarget.name}
                              </span>
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    )
                  )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedLikelyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSelectedLikelyTarget(null)}
        >
          <div
            className="torch-glass w-full max-w-xl rounded-2xl border border-[#4B724D]/40 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D49B2A]">
                Likely Target Breakdown
              </p>
              <button
                type="button"
                onClick={() => setSelectedLikelyTarget(null)}
                className="rounded-lg border border-white/15 px-2 py-0.5 text-xs text-[#a7b5a6] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-white/20 flex items-center justify-center text-sm font-bold shrink-0">
                  {selectedLikelyTarget.voter.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedLikelyTarget.voter.image_url}
                      alt={selectedLikelyTarget.voter.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedLikelyTarget.voter.name[0]?.toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Voter
                  </p>
                  <p className="text-xs font-semibold text-[#f2efe9] truncate">
                    {selectedLikelyTarget.voter.name}
                  </p>
                </div>
              </div>

              <span className="text-[#D49B2A] font-bold text-sm shrink-0">
                &rarr;
              </span>

              <div className="flex items-center gap-2 min-w-0">
                <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-[#C84B22]/70 flex items-center justify-center text-sm font-bold shrink-0">
                  {selectedLikelyTarget.target.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedLikelyTarget.target.image_url}
                      alt={selectedLikelyTarget.target.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedLikelyTarget.target.name[0]?.toUpperCase()
                  )}
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-[10px] uppercase tracking-wider text-[#C84B22]">
                    Target
                  </p>
                  <p className="text-xs font-semibold text-[#f2efe9] truncate">
                    {selectedLikelyTarget.target.name}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">PHY</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.physical}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">SOC</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.social}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">STR</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.strategy}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">Resume</p>
                <p className="font-mono text-xs font-bold text-[#D49B2A]">
                  +{(resumeScores[selectedLikelyTarget.target.id] || 0).toFixed(1)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Threat Score
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#D49B2A]">
                  {selectedLikelyTarget.targetThreat.toFixed(1)}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Relationship
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#f2efe9] truncate">
                  {selectedLikelyTarget.relLabel}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Shared Alliance
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#f2efe9]">
                  {selectedLikelyTarget.sharedAlliance ? "Yes" : "No"}
                </p>
              </div>
            </div>

            {(() => {
              const t = selectedLikelyTarget.target;
              const tResume = resumeScores[t.id] || 0;
              const tAdvs = advantages[t.id] || [];
              const reasons: string[] = [];
              if (selectedLikelyTarget.targetThreat >= 7) {
                reasons.push(`High overall threat score (${selectedLikelyTarget.targetThreat.toFixed(1)}) makes them a dangerous endgame contender.`);
              }
              if (t.physical >= 7) {
                reasons.push(`Strong physical competitor (PHY ${t.physical}/10) likely to win immunity challenges.`);
              }
              if (t.strategy >= 7) {
                reasons.push(`Calculated strategist (STR ${t.strategy}/10) capable of orchestrating blindsides.`);
              }
              if (t.social >= 7) {
                reasons.push(`High social game (SOC ${t.social}/10) makes them a major jury threat.`);
              }
              if (tResume >= 1) {
                reasons.push(`Strong jury resume (+${tResume.toFixed(1)}) increases their odds of winning at Final Tribal Council.`);
              }
              if (!selectedLikelyTarget.sharedAlliance) {
                reasons.push(`Outside ${selectedLikelyTarget.voter.name.split(" ")[0]}'s alliance, making them a safe consensus target.`);
              } else {
                reasons.push(`Shares an alliance — targeting them would be a strategic blindside.`);
              }
              if (selectedLikelyTarget.relLabel && selectedLikelyTarget.relLabel !== "Neutral") {
                reasons.push(`Relationship status: ${selectedLikelyTarget.relLabel}.`);
              }
              if (tAdvs.length > 0) {
                reasons.push(`Known advantage holder (${tAdvs.join(", ")}), creating urgency to flush or eliminate.`);
              }
              return (
                <div className="rounded-xl border border-[#D49B2A]/25 bg-black/30 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                    Reasons to Target {t.name.split(" ")[0]}
                  </p>
                  <ul className="space-y-1 text-[11px] text-[#e7e1d5] list-disc list-inside leading-relaxed">
                    {reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            <div className="rounded-xl border border-[#D49B2A]/25 bg-[#D49B2A]/10 p-3 text-[11px] text-[#e7e1d5] leading-relaxed">
              <span className="font-semibold text-[#D49B2A]">Why target: </span>
              {[
                selectedLikelyTarget.targetThreat >= 7 &&
                  `High threat (${selectedLikelyTarget.targetThreat.toFixed(1)})`,
                !selectedLikelyTarget.sharedAlliance && "Outside alliance",
                [
                  "Rival",
                  "Bitter Rival",
                  "Target",
                  "Distrust",
                  "Betrayed",
                  "Annoyed By",
                  "Blood Feud",
                  "Nemesis",
                  "Arch-Nemesis",
                ].includes(selectedLikelyTarget.relLabel) &&
                  `Negative bond (${selectedLikelyTarget.relLabel})`,
                (resumeScores[selectedLikelyTarget.target.id] || 0) >= 2 &&
                  "Strong jury resume",
              ]
                .filter(Boolean)
                .join(" · ") || "Highest strategic threat among available targets."}
            </div>
          </div>
        </div>
      )}

      {/* Round Controls & Director Tools */}
      {!winner && (phase === "camp" || phase === "tribal") && (
        <div className="torch-glass rounded-2xl p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-end justify-between gap-4">
            {phase === "camp" ? (
              <div className="flex flex-wrap items-center gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
              Day (Min {minDay})
            </p>
            <input
              type="text"
              inputMode="numeric"
              value={dayInput}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, "");
                setDayInput(raw);
                const val = Number(raw);
                if (raw !== "" && val >= minDay) {
                  setCurrentDay(val);
                }
              }}
              onBlur={() => {
                const clamped = Math.max(minDay, Number(dayInput) || currentDay);
                setCurrentDay(clamped);
                setDayInput(String(clamped));
              }}
              className="torch-input w-20 rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
            />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
              Round Mode
            </p>
            <select
              value={roundMode}
              onChange={(e) =>
                setRoundMode(
                  e.target.value as "immunity" | "reward" | "camp-only"
                )
              }
              className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
            >
              <option value="immunity" disabled={currentDay < 3}>
                Immunity (Elimination){currentDay < 3 ? " (Unlocks Day 3)" : ""}
              </option>
              <option value="reward">Reward Challenge</option>
              <option value="camp-only">Camp Life (No Challenge)</option>
            </select>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
              Challenge Type
            </p>
            <select
              value={roundChallenge}
              disabled={roundMode === "camp-only"}
              onChange={(e) => setRoundChallenge(e.target.value)}
              className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="Balanced">Balanced</option>
              <option value="Random">Random (Mystery)</option>
              <optgroup label="Single-Focus Challenges">
                <option value="Physical">Physical</option>
                <option value="Endurance">Endurance</option>
                <option value="Puzzle">Puzzle</option>
                <option value="Strategy">Strategy</option>
                <option value="Social">Social</option>
                <option value="Memory">Memory</option>
              </optgroup>
              <optgroup label="Multi-Part Challenges">
                <option value="Multi-Part (Physical + Puzzle)">
                  Multi-Part (Physical + Puzzle)
                </option>
                <option value="Multi-Part (Endurance + Strategy)">
                  Multi-Part (Endurance + Strategy)
                </option>
                <option value="Multi-Part (Social + Physical)">
                  Multi-Part (Social + Physical)
                </option>
              </optgroup>
            </select>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
              {roundMode === "reward"
                ? isMerged
                  ? "Reward Winner"
                  : "Winning Tribe"
                : isMerged
                  ? "Immunity Winner"
                  : "Winning Tribe"}
            </p>
            <select
              value={immunityOverride}
              onChange={(e) => setImmunityOverride(e.target.value)}
              className="torch-input w-[240px] min-w-[240px] max-w-[240px] shrink-0 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
            >
              <option value="auto">Auto (Rule-Based)</option>
              <option value="minigame">Play Minigame</option>
              {isMerged
                ? remaining.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))
                : roundMode === "immunity" &&
                    tribes.filter((t) => t.members.length > 0).length === 3 &&
                    threeTribeImmunityMode === "two-win"
                  ? (() => {
                      const active = tribes.filter((t) => t.members.length > 0);
                      const pairs: Array<{ value: string; label: string }> = [];
                      for (const first of active) {
                        for (const second of active) {
                          if (first.id === second.id) continue;
                          pairs.push({
                            value: `${first.id}::${second.id}`,
                            label: `${first.name} (1st) · ${second.name} (2nd)`,
                          });
                        }
                      }
                      return pairs.map((pr) => (
                        <option key={pr.value} value={pr.value}>
                          {pr.label}
                        </option>
                      ));
                    })()
                  : tribes
                      .filter((t) => t.members.length > 0)
                      .map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.name}
                        </option>
                      ))}
            </select>
          </div>
            {tribes.filter((t) => t.members.length > 0).length === 3 &&
              roundMode === "immunity" && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#a7b5a6] mb-1">
                    3-Tribe Immunity
                  </label>
                  <select
                    value={threeTribeImmunityMode}
                    onChange={(e) => {
                      setThreeTribeImmunityMode(
                        e.target.value as
                          | "two-win"
                          | "one-win-separate"
                          | "one-win-joint"
                      );
                      setImmunityOverride("auto");
                    }}
                    className="torch-input w-48 rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
                  >
                    <option value="two-win">
                      2 Tribes Win (1 Tribal)
                    </option>
                    <option value="one-win-separate">
                      1 Tribe Wins (2 Tribals)
                    </option>
                    <option value="one-win-joint">
                      1 Tribe Wins (Joint Tribal)
                    </option>
                  </select>
                </div>
              )}
            </div>
            ) : (
              <p className="text-xs text-[#a7b5a6]">
                Tribal Council in session  adjust stats, alliances, relationships, or advantages before the vote.
              </p>
            )}

            <div className="flex items-center gap-2">
              {phase === "tribal" && (
                <button
                  type="button"
                  onClick={() => setIsNonElimination((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isNonElimination
                      ? "border-[#8fb891] bg-[#4B724D]/30 text-[#8fb891]"
                      : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6] hover:text-[#f2efe9]"
                  }`}
                  title="Toggle whether this Tribal Council eliminates someone"
                >
                  {isNonElimination ? "Non-Elimination" : "Elimination"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowDirectorTools((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showDirectorTools
                  ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#D49B2A]"
                  : "border-[#4B724D]/50 bg-[#142214]/80 hover:border-[#D49B2A]/60 text-[#f2efe9]"
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Director Tools
            </button>
              {!winner && phase === "tribal" && (
                <button
                  type="button"
                  onClick={resolveTribalVote}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#0c120d] transition"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Cast Votes &amp; Read Results
                </button>
              )}
              {!winner && phase !== "tribal" && phase !== "reading" && (
                <button
                  type="button"
                  onClick={() => playNextRound()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
                >
                  <Play className="h-3.5 w-3.5" />
                  Play Next Round
                </button>
              )}
            </div>
          </div>

          <ChallengeMinigameModal
            isOpen={showChallengeModal}
            onClose={() => setShowChallengeModal(false)}
            day={currentDay}
            roundChallenge={roundChallenge}
            roundMode={roundMode}
            isMerged={isMerged}
            tribes={isMerged ? remaining.map((m) => ({ id: m.id, name: m.name, color: setup?.mergeColor || "#4B724D", members: [m] })) : tribes}
            threeTribeImmunityMode={threeTribeImmunityMode}
            onConfirmResult={(overrideValue, summaryLog) => {
              setShowChallengeModal(false);
              if (summaryLog) {
                setLogs((prev) => [summaryLog, ...prev]);
              }
              playNextRound(overrideValue);
            }}
          />

          {showDirectorTools && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
              onClick={() => setShowDirectorTools(false)}
            >
              <div
                style={{ height: "min(820px, 85vh)", maxHeight: "85vh" }}
                className="torch-glass w-full max-w-7xl overflow-y-auto flex flex-col rounded-2xl p-6 space-y-4 border border-[#4B724D]/40"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#4B724D]/30 pb-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-[#D49B2A]" />
                    <h3 className="text-sm font-bold text-[#f2efe9]">
                      Director Tools
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDirectorTools(false)}
                    className="rounded-lg border border-[#4B724D]/40 px-2.5 py-1 text-xs text-[#a7b5a6] hover:text-white transition"
                  >
                    Close
                  </button>
                </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {(
                  [
                    { id: "stats", label: "Edit Stats", icon: Sliders },
                    { id: "alliances", label: "Alliances", icon: Users },
                    { id: "relationships", label: "Relationships", icon: Heart },
                    { id: "advantages", label: "Advantages", icon: Sparkles },
                    { id: "swap", label: "Tribe Swap", icon: Shuffle },
                    { id: "returnee", label: "Returnee", icon: RotateCcw },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDirectorTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        directorTab === tab.id
                          ? "bg-[#C84B22] text-white"
                          : "bg-[#142214]/80 text-[#a7b5a6] hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 p-0.5 text-[11px]">
                    {(
                      [
                        { id: "jury-crown", label: "Jury Crowns Winner" },
                        { id: "jury-eliminate", label: "Jury Eliminates → Challenge" },
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setFinaleFormat(fmt.id);
                          if (fmt.id === "jury-eliminate" && finalCount === 2) {
                            setFinalCount(3);
                          } else if (
                            fmt.id === "jury-crown" &&
                            finalCount === 4
                          ) {
                            setFinalCount(3);
                          }
                        }}
                        className={`rounded-md px-2.5 py-1 font-semibold transition ${
                          finaleFormat === fmt.id
                            ? "bg-[#C84B22] text-white"
                            : "text-[#a7b5a6] hover:text-[#f2efe9]"
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 p-0.5 text-[11px]">
                    {(finaleFormat === "jury-eliminate"
                      ? ([4, 3] as const)
                      : ([3, 2] as const)
                    ).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setFinalCount(cnt)}
                        className={`rounded-md px-2.5 py-1 font-semibold transition ${
                          finalCount === cnt
                            ? "bg-[#D49B2A] text-[#0c120d]"
                            : "text-[#a7b5a6] hover:text-[#f2efe9]"
                        }`}
                      >
                        Final {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {directorTab === "stats" && (
                <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                      Select Castaway
                    </p>
                    <select
                      value={selectedPlayerId || remaining[0]?.id || ""}
                      onChange={(e) => setSelectedPlayerId(e.target.value)}
                      className="torch-input w-full rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                    >
                      {remaining.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (P:{m.physical} S:{m.social} ST:{m.strategy})
                        </option>
                      ))}
                    </select>
                  </div>
                  {(() => {
                    const activeId = selectedPlayerId || remaining[0]?.id;
                    const player = remaining.find((m) => m.id === activeId);
                    if (!player) return null;
                    return (
                      <div className="flex flex-wrap gap-3">
                        {(["physical", "social", "strategy"] as const).map(
                          (statKey) => (
                            <div key={statKey} className="space-y-1">
                              <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                                {statKey}
                              </p>
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={player[statKey]}
                                onChange={(e) =>
                                  handleUpdateStat(
                                    player.id,
                                    statKey,
                                    Number(e.target.value)
                                  )
                                }
                                className="torch-input w-16 rounded-lg px-2 py-1 text-xs text-[#f2efe9]"
                              />
                            </div>
                          )
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[50vh] overflow-y-auto pr-1">
                  {remaining.map((m) => {
                    const isSelected = (selectedPlayerId || remaining[0]?.id) === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedPlayerId(m.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                          isSelected
                            ? "border-[#D49B2A] bg-[#D49B2A]/15"
                            : "border-[#4B724D]/30 bg-[#0c120d]/60 hover:border-[#4B724D]"
                        }`}
                      >
                        <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-sm font-bold text-[#D49B2A]">
                          {m.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" />
                          ) : (
                            m.name[0]?.toUpperCase()
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#f2efe9] truncate w-full">
                          {m.name}
                        </span>
                        <span className="text-[10px] text-[#a7b5a6]">
                          P:{m.physical} S:{m.social} ST:{m.strategy}
                        </span>
                        {(advantages[m.id] || []).length > 0 && (
                          <div className="flex flex-wrap justify-center gap-1 pt-0.5 w-full">
                            {(advantages[m.id] || []).map((adv, i) => (
                              <span
                                key={`${m.id}-adv-${i}`}
                                className="rounded-full border border-[#D49B2A]/60 bg-[#D49B2A]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#f2ca68] truncate max-w-full"
                                title={adv}
                              >
                                âœ¦ {adv}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                </div>
              )}

              {directorTab === "alliances" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <select
                      value={newAllianceFounderId || remaining[0]?.id || ""}
                      onChange={(e) => setNewAllianceFounderId(e.target.value)}
                      className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                      title="Alliance Founder"
                    >
                      {remaining.map((m) => (
                        <option key={m.id} value={m.id}>
                          Founder: {m.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newAllianceName}
                      onChange={(e) => setNewAllianceName(e.target.value)}
                      placeholder="New alliance name (e.g. Core Four)"
                      className="torch-input flex-1 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDirectorConfirm({
                          title: "Create Alliance",
                          message: `Are you sure you want to create the alliance "${newAllianceName.trim() || "New Alliance"}"?`,
                          confirmLabel: "Create",
                          onConfirm: handleCreateAlliance,
                        })
                      }
                      className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Create
                    </button>
                  </div>
                  {alliances.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">
                      No alliances created yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1 items-start">
                      {alliances.map((al) => {
                        const memberTribes = Array.from(
                          new Set(
                            al.members
                              .map((id) =>
                                tribes.find((t) =>
                                  t.members.some((m) => m.id === id)
                                )
                              )
                              .filter(Boolean)
                          )
                        );
                        const isCrossTribe = memberTribes.length > 1;
                        const singleTribe =
                          memberTribes.length === 1 ? memberTribes[0] : null;
                        return (
                          <div
                            key={al.id}
                            className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/60 p-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#D49B2A]">
                                  {al.name} ({al.members.length})
                                </span>
                                {(isCrossTribe || singleTribe) && (
                                  <span
                                    className="rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                                    style={
                                      isCrossTribe
                                        ? {
                                            borderColor: "#D49B2A66",
                                            color: "#f2ca68",
                                            backgroundColor: "#D49B2A1A",
                                          }
                                        : {
                                            borderColor: `${singleTribe!.color}66`,
                                            color: singleTribe!.color,
                                            backgroundColor: `${singleTribe!.color}1A`,
                                          }
                                    }
                                  >
                                    {isCrossTribe
                                      ? "Cross-Tribe"
                                      : singleTribe!.name}
                                  </span>
                                )}
                                {(() => {
                                  const fId = al.founderId || al.members[0];
                                  const founder = remaining.find(
                                    (m) => m.id === fId
                                  );
                                  return founder ? (
                                    <span className="text-[10px] text-[#a7b5a6]">
                                      Founded by{" "}
                                      <span className="text-[#f2efe9] font-medium">
                                        {founder.name}
                                      </span>
                                    </span>
                                  ) : null;
                                })()}
                              </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingAllianceId(
                                    editingAllianceId === al.id ? null : al.id
                                  )
                                }
                                className="rounded-lg border border-[#4B724D]/50 bg-[#142214]/70 px-2 py-0.5 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition"
                              >
                                {editingAllianceId === al.id
                                  ? "Done"
                                  : "Edit Members"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAlliances((prev) =>
                                    prev.filter((a) => a.id !== al.id)
                                  );
                                  setLogs((prev) => [
                                    `Day ${currentDay}: ðŸ’” Alliance "${al.name}" was disbanded.`,
                                    ...prev,
                                  ]);
                                }}
                                className="rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-300 hover:bg-red-500/20 transition"
                              >
                                Disband
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(editingAllianceId === al.id
                              ? remaining
                              : remaining
                                  .filter((m) => al.members.includes(m.id))
                                  .sort((a, b) => {
                                    const fId = al.founderId || al.members[0];
                                    const rank = (id: string) =>
                                      id === fId
                                        ? 0
                                        : (al.coreMembers || []).includes(id)
                                          ? 1
                                          : 2;
                                    return rank(a.id) - rank(b.id);
                                  })
                            ).map((m) => {
                              const inAl = al.members.includes(m.id);
                              const isCore = (al.coreMembers || []).includes(
                                m.id
                              );
                              const isFounder =
                                (al.founderId || al.members[0]) === m.id && inAl;
                              return (
                                <div
                                  key={m.id}
                                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[10px] font-medium transition ${
                                    isFounder
                                      ? "bg-[#C84B22]/20 border border-[#C84B22] text-[#ffbfa8]"
                                      : isCore
                                        ? "bg-[#D49B2A]/20 border border-[#D49B2A] text-[#f2ca68]"
                                        : inAl
                                          ? "bg-[#4B724D]/25 border border-[#4B724D] text-[#8fb891]"
                                          : "bg-white/5 border border-white/10 text-[#a7b5a6]"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="h-10 w-10 rounded-xl overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-xs font-bold shrink-0">
                                      {m.image_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={m.image_url}
                                          alt={m.name}
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        m.name[0]?.toUpperCase()
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="truncate">{m.name}</p>
                                      {inAl && (
                                        <p className="text-[8px] opacity-85">
                                          {isFounder ? "Founder · " : ""}
                                          {isCore ? "â˜… Core" : "Associate"}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {editingAllianceId === al.id && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setAlliances((prev) =>
                                            prev.map((a) => {
                                              if (a.id !== al.id) return a;
                                              const cores = a.coreMembers || [];
                                              return {
                                                ...a,
                                                members: inAl
                                                  ? a.members
                                                  : [...a.members, m.id],
                                                coreMembers: isCore
                                                  ? cores
                                                  : [...cores, m.id],
                                                founderId: a.founderId || m.id,
                                              };
                                            })
                                          );
                                          if (!inAl) {
                                            setLogs((prev) => [
                                              `Day ${currentDay}: ðŸ¤ ${m.name} joined "${al.name}".`,
                                              ...prev,
                                            ]);
                                          }
                                        }}
                                        className={`rounded px-1.5 py-0.5 text-[9px] border ${
                                          isCore
                                            ? "border-[#D49B2A] bg-[#D49B2A]/30 text-[#f2ca68]"
                                            : "border-white/15 bg-white/5 text-[#c4cfc3] hover:bg-white/10"
                                        }`}
                                        title="Set as Core"
                                      >
                                        Core
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setAlliances((prev) =>
                                            prev.map((a) => {
                                              if (a.id !== al.id) return a;
                                              const cores = a.coreMembers || [];
                                              return {
                                                ...a,
                                                members: inAl
                                                  ? a.members
                                                  : [...a.members, m.id],
                                                coreMembers: cores.filter(
                                                  (id) => id !== m.id
                                                ),
                                                founderId: a.founderId || m.id,
                                              };
                                            })
                                          )
                                        }
                                        className={`rounded px-1.5 py-0.5 text-[9px] border ${
                                          inAl && !isCore
                                            ? "border-[#4B724D] bg-[#4B724D]/30 text-[#8fb891]"
                                            : "border-white/15 bg-white/5 text-[#c4cfc3] hover:bg-white/10"
                                        }`}
                                        title="Set as Associate"
                                      >
                                        Assoc
                                      </button>
                                      {inAl && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAlliances((prev) =>
                                              prev.map((a) =>
                                                a.id !== al.id
                                                  ? a
                                                  : {
                                                      ...a,
                                                      members: a.members.filter(
                                                        (id) => id !== m.id
                                                      ),
                                                      coreMembers: (
                                                        a.coreMembers || []
                                                      ).filter(
                                                        (id) => id !== m.id
                                                      ),
                                                      founderId:
                                                        a.founderId === m.id
                                                          ? undefined
                                                          : a.founderId,
                                                    }
                                              )
                                            );
                                            setLogs((prev) => [
                                              `Day ${currentDay}: ðŸšª ${m.name} left "${al.name}".`,
                                              ...prev,
                                            ]);
                                          }}
                                          className="rounded px-1 text-[10px] text-red-300 hover:bg-red-500/20"
                                          title="Renege / Leave alliance"
                                        >
                                          &times;
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {directorTab === "relationships" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-end gap-2.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                        Castaway A
                      </p>
                      <select
                        value={relPlayerA || remaining[0]?.id || ""}
                        onChange={(e) => setRelPlayerA(e.target.value)}
                        className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                      >
                        {remaining.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                        Castaway B
                      </p>
                      <select
                        value={relPlayerB || remaining[1]?.id || ""}
                        onChange={(e) => setRelPlayerB(e.target.value)}
                        className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                      >
                        {remaining
                          .filter(
                            (m) => m.id !== (relPlayerA || remaining[0]?.id)
                          )
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                        Relationship
                      </p>
                      <select
                        value={relType}
                        onChange={(e) => setRelType(e.target.value)}
                        className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                      >
                        <optgroup label="Allied &amp; Positive (Strongest → Mildest)">
                          <option value="Ride or Die">Ride or Die</option>
                          <option value="Soulmates">Soulmates</option>
                          <option value="Showmance">Showmance</option>
                          <option value="Unbreakable Bond">
                            Unbreakable Bond
                          </option>
                          <option value="Secret Alliance">
                            Secret Alliance
                          </option>
                          <option value="Close Ally">Close Ally</option>
                          <option value="Voting Bloc">Voting Bloc</option>
                          <option value="Friend">Friend</option>
                          <option value="Friendly">Friendly</option>
                          <option value="Trust">Trust</option>
                          <option value="Working Together">
                            Working Together
                          </option>
                          <option value="Mentor">Mentor</option>
                          <option value="ProtÃ©gÃ©">ProtÃ©gÃ©</option>
                          <option value="Crush">Crush</option>
                          <option value="Respect">Respect</option>
                        </optgroup>
                        <optgroup label="Neutral &amp; Complicated">
                          <option value="Uneasy Truce">Uneasy Truce</option>
                          <option value="Acquaintance">Acquaintance</option>
                          <option value="Cautious">Cautious</option>
                          <option value="Skeptical">Skeptical</option>
                          <option value="Uneasy">Uneasy</option>
                          <option value="Frenemy">Frenemy</option>
                          <option value="Suspicious">Suspicious</option>
                          <option value="Tension">Tension</option>
                        </optgroup>
                        <optgroup label="Hostile &amp; Negative (Mildest → Most Severe)">
                          <option value="Annoyed By">Annoyed By</option>
                          <option value="Annoyed">Annoyed</option>
                          <option value="Dislikes">Dislikes</option>
                          <option value="Distrust">Distrust</option>
                          <option value="Rival">Rival</option>
                          <option value="Target">Target</option>
                          <option value="Betrayed">Betrayed</option>
                          <option value="Bitter Rival">Bitter Rival</option>
                          <option value="Blood Feud">Blood Feud</option>
                          <option value="Nemesis">Nemesis</option>
                          <option value="Arch-Nemesis">Arch-Nemesis</option>
                        </optgroup>
                      </select>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                        Direction
                      </p>
                      <select
                        value={relDirection}
                        onChange={(e) =>
                          setRelDirection(
                            e.target.value as "mutual" | "a-to-b" | "b-to-a"
                          )
                        }
                        className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                      >
                        <option value="mutual">Mutual (&harr;)</option>
                        <option value="a-to-b">A &rarr; B (One-Sided)</option>
                        <option value="b-to-a">A &larr; B (One-Sided)</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const a = relPlayerA || remaining[0]?.id;
                        const b = relPlayerB || remaining[1]?.id;
                        if (!a || !b || a === b) return;
                        const key =
                          relDirection === "mutual"
                            ? [a, b].sort().join("::")
                            : relDirection === "a-to-b"
                              ? `${a}::${b}::one`
                              : `${b}::${a}::one`;
                        setPendingDirectorConfirm({
                          title: "Set Relationship",
                          message: `Are you sure you want to set this "${relType}" relationship?`,
                          confirmLabel: "Set Relationship",
                          onConfirm: () => {
                            setRelationships((prev) => ({
                              ...prev,
                              [key]: relType,
                            }));
                            setRelationshipRounds((prev) => ({
                              ...prev,
                              [key]: round,
                            }));
                          },
                        });
                      }}
                      className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      Set Relationship
                    </button>
                    {Object.keys(relationships).length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRelationships({});
                          setRelationshipRounds({});
                        }}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-300 transition"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  {Object.keys(relationships).length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">
                      No custom relationships set yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={relSearch}
                          onChange={(e) => setRelSearch(e.target.value)}
                          placeholder="Search castaway or relationship (e.g. Ara, Rival)..."
                          className="torch-input w-full sm:w-72 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                        />
                        <select
                          value={relTribeFilter}
                          onChange={(e) => setRelTribeFilter(e.target.value)}
                          className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                        >
                          <option value="all">All Tribes</option>
                          <option value="cross">Cross-Tribe</option>
                          <option value="juror">Juror</option>
                          {tribes.map((t) => (
                            <option key={t.id} value={String(t.id)}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={relTypeFilter}
                          onChange={(e) => setRelTypeFilter(e.target.value)}
                          className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                        >
                          <option value="all">All Relationships</option>
                          <option value="positive">Positive / Allied</option>
                          <option value="neutral">Neutral / Complicated</option>
                          <option value="hostile">Hostile / Negative</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto pr-1">
                      {Object.entries(relationships)
                        .filter(([key, label]) => {
                          const [idA, idB] = key.split("::");
                          if (relTribeFilter !== "all") {
                            const tA = tribes.find((t) =>
                              t.members.some((m) => m.id === idA)
                            );
                            const tB = tribes.find((t) =>
                              t.members.some((m) => m.id === idB)
                            );
                            const hasJ = eliminated.some(
                              (e) =>
                                (e.char.id === idA || e.char.id === idB) &&
                                e.tribeName === "Merged Tribe"
                            );
                            if (relTribeFilter === "juror" && !hasJ) return false;
                            if (
                              relTribeFilter === "cross" &&
                              (hasJ || !tA || !tB || tA.id === tB.id)
                            )
                              return false;
                            if (
                              relTribeFilter !== "juror" &&
                              relTribeFilter !== "cross" &&
                              String(tA?.id) !== relTribeFilter &&
                              String(tB?.id) !== relTribeFilter
                            )
                              return false;
                          }
                          if (relTypeFilter !== "all") {
                            const norm = label
                              .trim()
                              .toLowerCase()
                              .replace(/-/g, " ");
                            const isHostile = [
                              "rival",
                              "bitter rival",
                              "target",
                              "distrust",
                              "betrayed",
                              "annoyed by",
                              "annoyed",
                              "dislikes",
                              "enemy",
                              "blood feud",
                              "nemesis",
                              "arch nemesis",
                            ].includes(norm);
                            const isPositive = [
                              "close ally",
                              "ally",
                              "friend",
                              "friendly",
                              "loyal",
                              "voting bloc",
                              "working together",
                              "ride or die",
                              "soulmates",
                              "unbreakable bond",
                              "trust",
                              "trusts",
                              "secret alliance",
                              "showmance",
                              "crush",
                              "mentor",
                              "protÃ©gÃ©",
                              "respect",
                            ].includes(norm);
                            if (relTypeFilter === "positive" && !isPositive)
                              return false;
                            if (relTypeFilter === "hostile" && !isHostile)
                              return false;
                            if (
                              relTypeFilter === "neutral" &&
                              (isPositive || isHostile)
                            )
                              return false;
                          }
                          const isVisibleParticipant = (id: string) =>
                            remaining.some((m) => m.id === id) ||
                            eliminated.some(
                              (e) =>
                                e.char.id === id &&
                                (e.tribeName === "Merged Tribe" ||
                                  e.tribeName ===
                                    (setup?.mergeName || "Merged Tribe") ||
                                  e.tribeName.toLowerCase().includes("merge"))
                            );
                          if (
                            !isVisibleParticipant(idA) ||
                            !isVisibleParticipant(idB)
                          ) {
                            return false;
                          }
                          if (!relSearch.trim()) return true;
                          const q = relSearch.toLowerCase();
                          const allKnown = [
                            ...remaining,
                            ...eliminated.map((e) => e.char),
                          ];
                          const nameA = (
                            allKnown.find((m) => m.id === idA)?.name ?? idA
                          ).toLowerCase();
                          const nameB = (
                            allKnown.find((m) => m.id === idB)?.name ?? idB
                          ).toLowerCase();
                          return (
                            nameA.includes(q) ||
                            nameB.includes(q) ||
                            label.toLowerCase().includes(q)
                          );
                        })
                        .map(([key, label]) => {
                        const [idA, idB, dir] = key.split("::");
                        const isOneSided = dir === "one";
                        const allKnown = [
                          ...remaining,
                          ...eliminated.map((e) => e.char),
                        ];
                        const charA = allKnown.find((m) => m.id === idA);
                        const charB = allKnown.find((m) => m.id === idB);
                        const nameA = charA?.name ?? idA;
                        const nameB = charB?.name ?? idB;
                        const normalizedLabel = label
                          .trim()
                          .toLowerCase()
                          .replace(/-/g, " ");
                        const isHostileRel = [
                          "rival",
                          "bitter rival",
                          "target",
                          "distrust",
                          "betrayed",
                          "annoyed by",
                          "dislikes",
                          "enemy",
                          "blood feud",
                          "nemesis",
                          "arch nemesis",
                        ].includes(normalizedLabel);
                        const isPositiveRel = [
                          "close ally",
                          "ally",
                          "friend",
                          "friendly",
                          "loyal",
                          "ride or die",
                          "soulmates",
                          "unbreakable bond",
                          "trust",
                          "secret alliance",
                          "showmance",
                          "crush",
                          "mentor",
                          "protÃ©gÃ©",
                          "respect",
                        ].includes(normalizedLabel);
                        const tribeA = tribes.find((t) =>
                          t.members.some((m) => m.id === idA)
                        );
                        const tribeB = tribes.find((t) =>
                          t.members.some((m) => m.id === idB)
                        );
                        const hasJuror =
                          eliminated.some(
                            (e) =>
                              (e.char.id === idA || e.char.id === idB) &&
                              e.tribeName === "Merged Tribe"
                          );
                        const isCrossTribe =
                          !hasJuror &&
                          tribeA &&
                          tribeB &&
                          tribeA.id !== tribeB.id;
                        const sameTribe =
                          !hasJuror &&
                          tribeA &&
                          tribeB &&
                          tribeA.id === tribeB.id
                            ? tribeA
                            : null;
                        const isCrossTribeRel =
                          Boolean(tribeA && tribeB && tribeA.id !== tribeB.id);
                        const borderStyle: React.CSSProperties = isCrossTribeRel
                          ? {
                              borderColor: "transparent",
                              backgroundImage: `linear-gradient(rgba(10, 12, 14, 0.85), rgba(10, 12, 14, 0.85)), linear-gradient(135deg, ${tribeA!.color}, ${tribeB!.color})`,
                              backgroundOrigin: "border-box",
                              backgroundClip: "padding-box, border-box",
                            }
                          : tribeA
                            ? { borderColor: `${tribeA.color}88` }
                            : {};

                        return (
                          <div
                            key={key}
                            onClick={() => {
                              setRelPlayerA(idA);
                              setRelPlayerB(idB);
                              setRelType(label);
                              setRelDirection(
                                isOneSided ? "a-to-b" : "mutual"
                              );
                            }}
                            title="Click to edit this relationship"
                            style={borderStyle}
                            className="flex items-center justify-between gap-3 rounded-xl border bg-black/45 hover:bg-black/60 px-4 py-3 text-xs cursor-pointer transition"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {(hasJuror || isCrossTribe || sameTribe) && (
                                <span
                                  className="rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase shrink-0"
                                  style={
                                    hasJuror
                                      ? {
                                          borderColor: "#8fb89166",
                                          color: "#8fb891",
                                          backgroundColor: "#4B724D22",
                                        }
                                      : isCrossTribe
                                        ? {
                                            backgroundImage: `linear-gradient(90deg, ${tribeA.color}40, ${tribeB.color}40)`,
                                            borderColor: `${tribeA.color}80`,
                                            color: "#f2efe9",
                                          }
                                        : {
                                            borderColor: `${sameTribe!.color}66`,
                                            color: sameTribe!.color,
                                          }
                                  }
                                >
                                  {hasJuror
                                    ? "Juror"
                                    : isCrossTribe
                                      ? "Cross-Tribe"
                                      : sameTribe!.name}
                                </span>
                              )}
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="h-8 w-8 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[10px] font-bold">
                                  {charA?.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={charA.image_url}
                                      alt={nameA}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    nameA[0]?.toUpperCase()
                                  )}
                                </div>
                                <span
                                  className={`text-xs font-bold ${
                                    isHostileRel
                                      ? "text-red-400"
                                      : isPositiveRel
                                        ? "text-emerald-400"
                                        : "text-[#D49B2A]"
                                  }`}
                                >
                                  {isOneSided ? "→" : "â†”"}
                                </span>
                                <div className="h-8 w-8 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[10px] font-bold">
                                  {charB?.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={charB.image_url}
                                      alt={nameB}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    nameB[0]?.toUpperCase()
                                  )}
                                </div>
                              </div>
                              <span className="text-[#f2efe9] font-medium truncate">
                                {nameA.split(" ")[0]} {isOneSided ? "→" : "&"}{" "}
                                {nameB.split(" ")[0]}
                              </span>
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold shrink-0 ${
                                  isHostileRel
                                    ? "bg-red-500/15 text-red-300"
                                    : isPositiveRel
                                      ? "bg-emerald-500/15 text-emerald-300"
                                      : "bg-[#D49B2A]/15 text-[#f2ca68]"
                                }`}
                              >
                                {label}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-mono text-[#a7b5a6]">
                                Ep {relationshipRounds[key] ?? 1}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRelationships((prev) => {
                                    const next = { ...prev };
                                    delete next[key];
                                    return next;
                                  });
                                }}
                                title="Delete relationship"
                                className="rounded px-1 text-[#a7b5a6] hover:text-red-300 hover:bg-red-500/15 transition"
                              >
                                &times;
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {directorTab === "advantages" && (
                <div className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                      Castaway
                    </p>
                    <select
                      value={selectedPlayerId || remaining[0]?.id || ""}
                      onChange={(e) => setSelectedPlayerId(e.target.value)}
                      className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                    >
                      {remaining.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                      Advantage
                    </p>
                    <select
                      value={selectedAdvantage}
                      onChange={(e) => setSelectedAdvantage(e.target.value)}
                      className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                    >
                      <optgroup label="Idols &amp; Nullifiers">
                        <option value="Hidden Immunity Idol">
                          Hidden Immunity Idol
                        </option>
                        <option value="Super Idol">Super Idol</option>
                        <option value="Idol Nullifier">Idol Nullifier</option>
                        <option value="Legacy Advantage">
                          Legacy Advantage
                        </option>
                      </optgroup>
                      <optgroup label="Voting Advantages">
                        <option value="Extra Vote">Extra Vote</option>
                        <option value="Steal-a-Vote">Steal-a-Vote</option>
                        <option value="Block-a-Vote">Block-a-Vote</option>
                        <option value="Bank Your Vote">Bank Your Vote</option>
                      </optgroup>
                      <optgroup label="Tribal &amp; Utility">
                        <option value="Safety Without Power">
                          Safety Without Power
                        </option>
                        <option value="Shot in the Dark">
                          Shot in the Dark
                        </option>
                        <option value="Knowledge is Power">
                          Knowledge is Power
                        </option>
                      </optgroup>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDirectorConfirm({
                        title: "Grant Advantage",
                        message: `Are you sure you want to grant "${selectedAdvantage}"?`,
                        confirmLabel: "Grant Advantage",
                        onConfirm: () =>
                          handleGrantAdvantage(
                            selectedPlayerId || remaining[0]?.id || "",
                            selectedAdvantage
                          ),
                      })
                    }
                    className="rounded-lg bg-[#D49B2A] hover:bg-[#e0a835] px-3.5 py-1.5 text-xs font-bold text-[#0c120d]"
                  >
                    Grant Advantage
                  </button>
                  <div className="flex flex-wrap items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => setManualAdvantagePlay((v) => !v)}
                      className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                        manualAdvantagePlay
                          ? "border-[#D49B2A] bg-[#D49B2A]/20 text-[#f2ca68]"
                          : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6] hover:text-[#f2efe9]"
                      }`}
                    >
                      {manualAdvantagePlay ? "Manual Play: ON" : "Manual Play: OFF"}
                    </button>
                    {!manualAdvantagePlay && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                          Play Chance (When Targeted):{" "}
                          <strong className="text-[#D49B2A]">
                            {advantagePlayChance}%
                          </strong>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={advantagePlayChance}
                          onChange={(e) =>
                            setAdvantagePlayChance(Number(e.target.value))
                          }
                          className="w-24 accent-[#D49B2A]"
                        />
                      </div>
                    )}
                  </div>
                  {(() => {
                    const holders = remaining.filter(
                      (m) => (advantages[m.id] || []).length > 0
                    );
                    if (holders.length === 0 || remaining.length < 2) return null;
                    const fromId =
                      holders.some((h) => h.id === transferFromId)
                        ? transferFromId
                        : holders[0].id;
                    const recipients = remaining.filter((m) => m.id !== fromId);
                    const toId =
                      recipients.some((r) => r.id === transferToId)
                        ? transferToId
                        : recipients[0]?.id || "";
                    const heldAdv = (advantages[fromId] || [])[0];
                    return (
                      <div className="w-full pt-2 mt-1 border-t border-[#4B724D]/25 flex flex-wrap items-center gap-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#a7b5a6]">
                          Give Advantage:
                        </span>
                        <select
                          value={fromId}
                          onChange={(e) => setTransferFromId(e.target.value)}
                          className="rounded-lg border border-[#4B724D]/50 bg-[#142214]/90 px-2.5 py-1 text-xs text-[#f2efe9] outline-none"
                        >
                          {holders.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name} ({(advantages[h.id] || [])[0]})
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-[#a7b5a6]">to</span>
                        <select
                          value={toId}
                          onChange={(e) => setTransferToId(e.target.value)}
                          className="rounded-lg border border-[#4B724D]/50 bg-[#142214]/90 px-2.5 py-1 text-xs text-[#f2efe9] outline-none"
                        >
                          {recipients.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!fromId || !toId || !heldAdv) return;
                            const fromName =
                              remaining.find((m) => m.id === fromId)?.name || "";
                            const toName =
                              remaining.find((m) => m.id === toId)?.name || "";
                            setAdvantages((prev) => {
                              const fromList = [...(prev[fromId] || [])];
                              const idx = fromList.indexOf(heldAdv);
                              if (idx !== -1) fromList.splice(idx, 1);
                              const toList = [...(prev[toId] || []), heldAdv];
                              return {
                                ...prev,
                                [fromId]: fromList,
                                [toId]: toList,
                              };
                            });
                            setLogs((prev) => [
                              `Day ${currentDay}: âœ¨ ${fromName} gave ${heldAdv} to ${toName}.`,
                              ...prev,
                            ]);
                          }}
                          className="rounded-lg border border-[#D49B2A]/60 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3 py-1 text-xs font-semibold text-[#f2ca68] transition"
                        >
                          Give Advantage
                        </button>
                      </div>
                    );
                  })()}
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[50vh] overflow-y-auto pr-1">
                  {remaining.map((m) => {
                    const isSelected = (selectedPlayerId || remaining[0]?.id) === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedPlayerId(m.id)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                          isSelected
                            ? "border-[#D49B2A] bg-[#D49B2A]/15"
                            : "border-[#4B724D]/30 bg-[#0c120d]/60 hover:border-[#4B724D]"
                        }`}
                      >
                        <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-sm font-bold text-[#D49B2A]">
                          {m.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" />
                          ) : (
                            m.name[0]?.toUpperCase()
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#f2efe9] truncate w-full">
                          {m.name}
                        </span>
                        <span className="text-[10px] text-[#a7b5a6]">
                          P:{m.physical} S:{m.social} ST:{m.strategy}
                        </span>
                        {(advantages[m.id] || []).length > 0 && (
                          <div className="flex flex-wrap justify-center gap-1 pt-0.5 w-full">
                            {(advantages[m.id] || []).map((adv, i) => (
                              <span
                                key={`${m.id}-adv-${i}`}
                                className="rounded-full border border-[#D49B2A]/60 bg-[#D49B2A]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#f2ca68] truncate max-w-full"
                                title={adv}
                              >
                                âœ¦ {adv}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                </div>
              )}

              {directorTab === "returnee" && (
                <div className="space-y-3">
                  {eliminated.length === 0 ? (
                    <p className="text-xs text-[#a7b5a6]">
                      No eliminated contestants available to return yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-end gap-2.5">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                          Eliminated Castaway
                        </p>
                        <select
                          value={returneeId || eliminated[0]?.char.id || ""}
                          onChange={(e) => setReturneeId(e.target.value)}
                          className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                        >
                          {eliminated.map((e) => (
                            <option key={e.char.id} value={e.char.id}>
                              {e.char.name} (Day {e.day})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                          Return To Tribe
                        </p>
                        <select
                          value={
                            returneeTribeId ||
                            tribes.find((t) => t.members.length > 0)?.id ||
                            ""
                          }
                          onChange={(e) =>
                            setReturneeTribeId(Number(e.target.value))
                          }
                          className="torch-input w-52 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                        >
                          {tribes
                            .filter((t) => t.members.length > 0)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const targetCharId =
                            returneeId || eliminated[0]?.char.id;
                          const targetTId =
                            returneeTribeId ||
                            tribes.find((t) => t.members.length > 0)?.id;
                          const found = eliminated.find(
                            (e) => e.char.id === targetCharId
                          );
                          const tObj = tribes.find((t) => t.id === targetTId);
                          if (!found || !tObj) return;
                          setEliminated((prev) =>
                            prev.filter((e) => e.char.id !== found.char.id)
                          );
                          setPendingDirectorConfirm({
                            title: "Bring Back Castaway",
                            message: `Are you sure you want to bring ${found.char.name} back to ${tObj.name}?`,
                            confirmLabel: "Bring Back",
                            onConfirm: () => {
                              setEliminated((prev) =>
                                prev.filter((e) => e.char.id !== found.char.id)
                              );
                              setTribes((prev) =>
                                prev.map((t) =>
                                  t.id === tObj.id
                                    ? { ...t, members: [...t.members, found.char] }
                                    : t
                                )
                              );
                              setLogs((prev) => [
                                `ðŸ”„ Returnee Twist: ${found.char.name} returns to the game and joins ${tObj.name}!`,
                                ...prev,
                              ]);
                              setReturneeId("");
                            },
                          });
                        }}
                        className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        Bring Back to Game
                      </button>
                    </div>
                  )}
                  {eliminated.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[50vh] overflow-y-auto pr-1 pt-1">
                      {eliminated.map((e) => {
                        const isSelected = (returneeId || eliminated[0]?.char.id) === e.char.id;
                        return (
                          <button
                            key={e.char.id}
                            type="button"
                            onClick={() => setReturneeId(e.char.id)}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                              isSelected
                                ? "border-[#C84B22] bg-[#C84B22]/15"
                                : "border-[#4B724D]/30 bg-[#0c120d]/60 hover:border-[#4B724D]"
                            }`}
                          >
                            <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-sm font-bold text-[#a7b5a6]">
                              {e.char.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={e.char.image_url} alt={e.char.name} className="h-full w-full object-cover grayscale" />
                              ) : (
                                e.char.name[0]?.toUpperCase()
                              )}
                            </div>
                            <span className="text-[11px] font-semibold text-[#f2efe9] truncate w-full">
                              {e.char.name}
                            </span>
                            <span className="text-[10px] text-[#a7b5a6]">
                              Day {e.day}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {directorTab === "swap" && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-[#a7b5a6]">
                      {isMerged
                        ? "Tribe Swaps are only available during the Pre-Merge phase."
                        : "Drag and drop any castaway card below onto another tribe, or randomly shuffle everyone."}
                    </p>
                    {!isMerged && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D49B2A]">
                        Merge at {setup.mergeAt}
                        <span className="text-[#a7b5a6]">
                          ({Math.max(0, remaining.length - setup.mergeAt)}{" "}
                          {remaining.length - setup.mergeAt === 1
                            ? "round"
                            : "rounds"}{" "}
                          left)
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4B724D]/30 bg-[#142214]/50 p-2.5">
                    <select
                      value={swapTribeCount}
                      disabled={isMerged}
                      onChange={(e) =>
                        setSwapTribeCount(Number(e.target.value) as 2 | 3)
                      }
                      className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9] disabled:opacity-40"
                    >
                      <option value={2}>Swap into 2 Tribes</option>
                      <option value={3}>Swap into 3 Tribes</option>
                    </select>
                    <button
                      type="button"
                      disabled={isMerged}
                      onClick={() => {
                        setPendingDirectorConfirm({
                          title: "Randomize Tribes",
                          message: `Are you sure you want to randomly shuffle all active castaways into ${swapTribeCount} tribes?`,
                          confirmLabel: "Randomize",
                          onConfirm: () => {
                            const shuffled = [...remaining].sort(
                              () => Math.random() - 0.5
                            );
                        const baseTribes = [
                          tribes[0] ?? {
                            id: 1,
                            name: "Tribe 1",
                            color: "#4B724D",
                            logoUrl: "",
                            members: [],
                          },
                          tribes[1] ?? {
                            id: 2,
                            name: "Tribe 2",
                            color: "#D49B2A",
                            logoUrl: "",
                            members: [],
                          },
                          tribes[2] ?? {
                            id: 3,
                            name: "Tribe 3",
                            color: "#C84B22",
                            logoUrl: "",
                            members: [],
                          },
                        ].slice(0, swapTribeCount);
                        const next = baseTribes.map((t, idx) => ({
                          ...t,
                          members: shuffled.filter(
                            (_, cIdx) => cIdx % swapTribeCount === idx
                          ),
                        }));
                        setTribes(next);
                        setLogs((prev) => [
                          `ðŸ”€ Tribes randomized into ${swapTribeCount} tribes. Click "Confirm New Tribes" to lock them in.`,
                          ...prev,
                        ]);
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B22] hover:bg-[#d9562b] disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Randomize Tribes
                    </button>
                    <button
                      type="button"
                      disabled={isMerged}
                      onClick={() => setConfirmTribeSwap(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4B724D] hover:bg-[#5b875d] disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      Confirm New Tribes
                    </button>
                    <button
                      type="button"
                      disabled={isMerged}
                      onClick={() => {
                        setPendingDirectorConfirm({
                          title: "Merge Tribes",
                          message: `Are you sure you want to merge all ${remaining.length} remaining castaways into one tribe?`,
                          confirmLabel: "Merge Tribes",
                          onConfirm: () => {
                            setIsMerged(true);
                            setTribes([
                              {
                                id: 99,
                                name: setup?.mergeName?.trim() || "Merged Tribe",
                                color: setup?.mergeColor || "#D49B2A",
                                logoUrl: "",
                                members: remaining,
                              },
                            ]);
                            setLogs((prev) => [
                              `ðŸ¤ Merge Phase! All ${remaining.length} remaining castaways have manually merged into one tribe.`,
                              ...prev,
                            ]);
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-[#f2ca68] transition"
                    >
                      Merge Tribes Now
                    </button>
                  </div>
                  {!isMerged && (
                    <div
                      className={`grid grid-cols-1 gap-3 pt-2 ${
                        tribes.filter((t) => t.members.length > 0).length >= 3
                          ? "md:grid-cols-3"
                          : "md:grid-cols-2"
                      }`}
                    >
                      {tribes
                        .filter((t) => t.members.length > 0)
                        .map((t) => (
                          <div
                            key={`swap-preview-${t.id}`}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropOnTribe(t.id)}
                            style={{ borderColor: `${t.color}55` }}
                            className="rounded-xl border bg-[#0d170e]/70 p-3 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                style={{ color: t.color }}
                                className="text-xs font-bold"
                              >
                                {t.name} ({t.members.length})
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                              {t.members.map((m) => (
                                <div
                                  key={`swap-m-${m.id}`}
                                  draggable
                                  onDragStart={() =>
                                    setDraggedPlayer({
                                      playerId: m.id,
                                      fromTribeId: t.id,
                                    })
                                  }
                                  style={{ borderColor: `${t.color}35` }}
                                  className="flex flex-col items-center gap-1.5 rounded-lg border bg-black/45 hover:bg-black/60 cursor-grab active:cursor-grabbing p-2 text-center transition"
                                >
                                  {m.image_url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={m.image_url}
                                      alt={m.name}
                                      className="h-9 w-9 rounded-lg object-cover shrink-0"
                                    />
                                  ) : (
                                    <span className="h-9 w-9 rounded-lg bg-[#1d301e] flex items-center justify-center text-xs font-bold text-[#f2efe9] shrink-0">
                                      {m.name[0]?.toUpperCase()}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-medium text-[#f2efe9] leading-tight line-clamp-2">
                                    {m.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}

                  {!isMerged && (
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
                      {tribes
                        .filter((t) => t.members.length > 0)
                        .map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#142214]/70 px-2.5 py-1"
                          >
                            <input
                              type="color"
                              value={t.color}
                              onChange={(e) => {
                                const newColor = e.target.value;
                                setTribes((prev) =>
                                  prev.map((tr) =>
                                    tr.id === t.id
                                      ? { ...tr, color: newColor }
                                      : tr
                                  )
                                );
                              }}
                              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
                              title={`Change ${t.name} color`}
                            />
                            <input
                              type="text"
                              value={t.name}
                              onChange={(e) => {
                                const newName = e.target.value;
                                setTribes((prev) =>
                                  prev.map((tr) =>
                                    tr.id === t.id
                                      ? { ...tr, name: newName }
                                      : tr
                                  )
                                );
                              }}
                              className="bg-transparent text-xs font-semibold text-[#f2efe9] w-28 outline-none border-b border-transparent focus:border-[#D49B2A]"
                            />
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tribes Remaining (Grid) */}
      {lastReward && (
        <div
          className="torch-glass rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: `${lastReward.color || "#D49B2A"}66` }}
        >
          <div>
            <p
              className="text-sm font-bold"
              style={{ color: lastReward.color || "#f2ca68" }}
            >
              {lastReward.rewardName.includes("Immunity")
                ? `ðŸ† Day ${lastReward.day} Immunity Winner: ${lastReward.winnerName}`
                : `ðŸŽ Day ${lastReward.day} Reward Winner: ${lastReward.winnerName}`}
            </p>
            <p className="text-xs text-[#c4cfc3] mt-0.5">
              Won{" "}
              <strong className="text-[#f2efe9]">
                {lastReward.rewardName}
              </strong>{" "}
              — {lastReward.effect}
              {lastReward.rewardName.includes("Immunity") ? "." : " for all members."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLastReward(null)}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-[#a7b5a6] hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
      <div
        className={`grid gap-4 ${
          ((phase === "tribal" || phase === "reading") &&
            !(showDirectorTools && directorTab === "swap")) ||
          tribes.filter((t) => t.members.length > 0).length === 1
            ? "grid-cols-1"
            : "grid-cols-1 md:grid-cols-2"
        }`}
      >
        {tribes
          .filter((t) =>
            (phase === "tribal" || phase === "reading") &&
            tribalContext &&
            !(showDirectorTools && directorTab === "swap")
              ? tribalContext?.jointTribeIds
                ? tribalContext?.jointTribeIds.includes(t.id)
                : t.id === tribalContext.targetTribeId
              : t.members.length > 0
          )
          .map((t) => (
            <div
              key={t.id}
              onDragOver={(e) => {
                if (
                  !isMerged &&
                  phase === "camp" &&
                  showDirectorTools &&
                  directorTab === "swap"
                ) {
                  e.preventDefault();
                }
              }}
              onDrop={() => {
                if (showDirectorTools && directorTab === "swap") {
                  handleDropOnTribe(t.id);
                }
              }}
              className={`rounded-2xl border p-4 space-y-3 transition ${
                draggedPlayer && draggedPlayer.fromTribeId !== t.id
                  ? "ring-2 ring-[#D49B2A]/60"
                  : ""
              }`}
              style={{
                borderColor: `${t.color}88`,
                background: `linear-gradient(160deg, ${t.color}20 0%, rgba(12, 18, 13, 0.9) 100%)`,
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {t.logoUrl && (
                    <img
                      src={t.logoUrl}
                      alt={t.name}
                      className="h-7 w-7 rounded-lg object-cover border"
                      style={{ borderColor: `${t.color}88` }}
                    />
                  )}
                  <p className="text-sm font-bold" style={{ color: t.color }}>
                    {t.name} ({t.members.length})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {t.members.length > 0 && (
                    <span className="text-[10px] font-mono text-[#a7b5a6]">
                      Avg P:
                      {(
                        t.members.reduce((s, m) => s + m.physical, 0) /
                        t.members.length
                      ).toFixed(1)}{" "}
                      · S:
                      {(
                        t.members.reduce((s, m) => s + m.social, 0) /
                        t.members.length
                      ).toFixed(1)}{" "}
                      · ST:
                      {(
                        t.members.reduce((s, m) => s + m.strategy, 0) /
                        t.members.length
                      ).toFixed(1)}
                    </span>
                  )}
                  {setup.idolsEnabled && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#D49B2A]">
                      <Shield className="h-3 w-3" /> Idols Active
                    </span>
                  )}
                </div>
              </div>
              <div
                className={
                  winner
                    ? "flex flex-wrap items-end justify-center gap-4 py-2"
                    : phase === "tribal" ||
                        phase === "reading" ||
                        tribes.filter((tr) => tr.members.length > 0).length === 1
                      ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
                      : "grid grid-cols-2 sm:grid-cols-3 gap-3"
                }
              >
                {(winner
                  ? [...t.members].sort((a, b) => {
                      const getRank = (char: CharacterRecord) => {
                        if (ftcPlacements[char.id]?.rank) {
                          return ftcPlacements[char.id].rank;
                        }
                        if (winner && char.id === winner.id) return 1;
                        const ftcEntry = votingHistory.find(
                          (h) => (h as { isFtc?: boolean }).isFtc
                        );
                        const countFor = (name: string) =>
                          ftcEntry?.votesByVoter
                            ? Object.values(ftcEntry.votesByVoter).filter(
                                (v) => v === name
                              ).length
                            : 0;
                        const others = remaining
                          .filter((f) => f.id !== winner?.id)
                          .sort((x, y) => countFor(y.name) - countFor(x.name));
                        const idx = others.findIndex((o) => o.id === char.id);
                        return idx === 0 ? 2 : 3;
                      };
                      const order = (char: CharacterRecord) => {
                        const r = getRank(char);
                        return r === 2 ? 0 : r === 1 ? 1 : 2;
                      };
                      return order(a) - order(b);
                    })
                  : t.members
                ).map((m) => {
                  const canDragSwap =
                    !isMerged &&
                    phase === "camp" &&
                    showDirectorTools &&
                    directorTab === "swap";
                  const podium =
                    ftcPlacements[m.id] ??
                    (winner
                      ? (() => {
                          const ftcEntry = votingHistory.find(
                            (h) => (h as { isFtc?: boolean }).isFtc
                          );
                          const countFor = (name: string) =>
                            ftcEntry?.votesByVoter
                              ? Object.values(ftcEntry.votesByVoter).filter(
                                  (v) => v === name
                                ).length
                              : 0;
                          const votes = countFor(m.name);
                          if (m.id === winner.id) return { rank: 1 as const, votes };
                          const others = remaining
                            .filter((f) => f.id !== winner.id)
                            .sort(
                              (a, b) => countFor(b.name) - countFor(a.name)
                            );
                          const isTie =
                            others.length >= 2 &&
                            countFor(others[0].name) ===
                              countFor(others[1].name);
                          const idx = others.findIndex((o) => o.id === m.id);
                          const rank =
                            isTie || idx === 0 ? (2 as const) : (3 as const);
                          return { rank, votes };
                        })()
                      : undefined);
                  const podiumColor =
                    podium?.rank === 1
                      ? "#D49B2A"
                      : podium?.rank === 2
                        ? "#CBD5E1"
                        : podium?.rank === 3
                          ? "#CD7F32"
                          : null;
                  return (
                  <div
                    key={m.id}
                    draggable={canDragSwap}
                    onDragStart={() => {
                      if (canDragSwap) {
                        setDraggedPlayer({ playerId: m.id, fromTribeId: t.id });
                      }
                    }}
                    onDragEnd={() => setDraggedPlayer(null)}
                    className={`relative rounded-xl border p-2.5 text-center space-y-1.5 ${
                      canDragSwap ? "cursor-grab active:cursor-grabbing" : ""
                    } ${
                      podium?.rank === 1
                        ? "w-48 sm:w-52 py-4"
                        : podium?.rank === 2
                          ? "w-40 sm:w-44 py-3"
                          : podium?.rank === 3
                            ? "w-36 sm:w-40 py-2"
                            : ""
                    }`}
                    style={{
                      borderColor: podiumColor ?? `${t.color}55`,
                      backgroundColor: podiumColor
                        ? `${podiumColor}22`
                        : `${t.color}16`,
                    }}
                  >
                    {podium && (
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0c120d]"
                        style={{ backgroundColor: podiumColor ?? "#D49B2A" }}
                      >
                        {podium.rank === 1
                          ? "1st · Sole Survivor"
                          : podium.rank === 2
                            ? Object.values(ftcPlacements).filter(
                                (p) => p.rank === 2
                              ).length > 1
                              ? "Co-Runner-Up"
                              : "2nd · Runner-Up"
                            : "3rd · Finalist"}{" "}
                        ({podium.votes})
                      </span>
                    )}
                    <div
                      className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-[#223A21] border overflow-hidden text-sm font-bold text-[#f2efe9]"
                      style={{ borderColor: `${t.color}88` }}
                    >
                      {m.image_url ? (
                        <img
                          src={m.image_url}
                          alt={m.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        m.name[0]?.toUpperCase()
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-[#f2efe9] truncate">
                      {m.name}
                    </p>
                    {(phase === "tribal" || phase === "reading") &&
                      tribalContext?.immuneId === m.id && (
                        <div className="mt-1 flex justify-center">
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#D49B2A] bg-[#D49B2A]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#f2ca68]">
                            ðŸ›¡ï¸ Immune
                          </span>
                        </div>
                      )}
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-left">
                      {[
                        {
                          label: "PHY",
                          value: m.physical,
                          barColor: "#E06D44",
                        },
                        {
                          label: "SOC",
                          value: m.social,
                          barColor: "#38BDF8",
                        },
                        {
                          label: "STR",
                          value: m.strategy,
                          barColor: "#D49B2A",
                        },
                      ].map((stat) => (
                        <div key={stat.label} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[9px] leading-none">
                            <span className="font-semibold text-[#a7b5a6]">
                              {stat.label}
                            </span>
                            <span className="font-mono font-bold text-[#f2efe9]">
                              {stat.value}
                            </span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-black/35">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(0, (stat.value / 10) * 100))}%`,
                                backgroundColor: stat.barColor,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    {(() => {
                      const status = getThreatStatus(
                        m,
                        resumeScores[m.id] || 0
                      );
                      const badgeClass =
                        status === "High Threat"
                          ? "border-red-500/40 bg-red-500/15 text-red-300"
                          : status === "Under-the-Radar"
                            ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                            : status === "Goat"
                              ? "border-zinc-500/40 bg-zinc-500/15 text-zinc-300"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
                      return (
                        <div className="mt-1 flex justify-center">
                          <span
                            className={`rounded-full border px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider ${badgeClass}`}
                          >
                            {status}
                          </span>
                        </div>
                      );
                    })()}
                    {alliances.filter((al) => al.members.includes(m.id)).length >
                      0 && (
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {alliances
                          .filter((al) => al.members.includes(m.id))
                          .map((al) => {
                            const isCore = (al.coreMembers || []).includes(
                              m.id
                            );
                            return (
                              <span
                                key={al.id}
                                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[8px] font-medium ${
                                  isCore
                                    ? "border-[#D49B2A]/45 bg-[#D49B2A]/15 text-[#f2ca68]"
                                    : "border-[#4B724D]/45 bg-[#4B724D]/15 text-[#8fb891]"
                                }`}
                                title={
                                  isCore
                                    ? `${al.name} (Core)`
                                    : `${al.name} (Associate)`
                                }
                              >
                                <span className="truncate max-w-[90px]">
                                  {isCore ? `â˜… ${al.name}` : al.name}
                                </span>
                              </span>
                            );
                          })}
                      </div>
                    )}
                    {!winner &&
                      phase !== "ftc" &&
                      (advantages[m.id] || []).length > 0 && (
                      <div className="mt-1 flex flex-wrap justify-center gap-1">
                        {(advantages[m.id] || []).map((adv, idx) => (
                          <span
                            key={`${adv}-${idx}`}
                            className="inline-flex items-center gap-0.5 rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-1.5 py-0.5 text-[9px] font-medium text-[#f2ca68]"
                            title={adv}
                          >
                            <Sparkles className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate max-w-[110px]">{adv}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">

                      {lastRoundVotes[m.id] && (
                        <span
                          title={`Voted for ${lastRoundVotes[m.id]}`}
                          className="rounded bg-[#C84B22]/90 px-1.5 py-0.5 text-[9px] font-bold text-white"
                        >
                          {lastRoundVotes[m.id].split(" ")[0]}
                        </span>
                      )}
                    </div>

                  </div>
                  );
                })}
              </div>
            </div>
          ))}
      </div>

      {/* Conversations & Confessionals */}
      <div className="torch-glass rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-[#f2efe9] flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#D49B2A]" />
            Conversations &amp; Confessionals ({conversations.length})
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const speaker =
              remaining.find((r) => r.id === saySpeakerId) ?? remaining[0];
            if (!speaker) return;
            const trimmed = customQuote.trim();
            if (!trimmed) return;
            const listener =
              sayKind === "conversation"
                ? remaining.find((r) => r.id === sayTargetId)
                : undefined;
            setConversations((prev) => [
              {
                id: String(Date.now()),
                day: currentDay,
                speaker: speaker.name,
                imageUrl: speaker.image_url,
                text: trimmed,
                kind: sayKind,
                listenerName: listener?.name,
                listenerImageUrl: listener?.image_url,
              },
              ...prev,
            ]);
            setCustomQuote("");
          }}
          className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/65 p-3 flex flex-wrap items-center gap-2.5"
        >
          <div className="flex rounded-lg border border-[#4B724D]/40 overflow-hidden">
            {(
              [
                { id: "confessional", label: "Confessional" },
                { id: "conversation", label: "Conversation" },
              ] as const
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSayKind(k.id)}
                className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition ${
                  sayKind === k.id
                    ? "bg-[#D49B2A] text-[#0c120d]"
                    : "bg-[#142214]/80 text-[#a7b5a6] hover:text-[#f2efe9]"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          {(() => {
            const eligibleSpeakers =
              (phase === "tribal" || phase === "reading") &&
              tribalContext &&
              !isMerged
                ? tribalContext.jointTribeIds
                  ? tribes
                      .filter((t) => tribalContext.jointTribeIds?.includes(t.id))
                      .flatMap((t) => t.members)
                  : tribes.find((t) => t.id === tribalContext.targetTribeId)
                      ?.members ?? remaining
                : remaining;
            const activeSpeakerId = eligibleSpeakers.some(
              (r) => r.id === saySpeakerId
            )
              ? saySpeakerId
              : eligibleSpeakers[0]?.id || "";
            return (
              <>
                <select
                  value={activeSpeakerId}
                  onChange={(e) => setSaySpeakerId(e.target.value)}
                  className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
                >
                  {eligibleSpeakers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                {sayKind === "conversation" && (
                  <>
                    <span className="text-xs text-[#a7b5a6]">to</span>
                    <select
                      value={sayTargetId}
                      onChange={(e) => setSayTargetId(e.target.value)}
                      className="torch-input rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
                    >
                      <option value="">Any tribemate</option>
                      {eligibleSpeakers
                        .filter((r) => r.id !== activeSpeakerId)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                    </select>
                  </>
                )}
              </>
            );
          })()}
          <input
            type="text"
            value={customQuote}
            onChange={(e) => setCustomQuote(e.target.value)}
            placeholder="Write a confessional or conversation..."
            className="torch-input min-w-[200px] flex-1 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#D49B2A] hover:bg-[#e0a835] px-4 py-1.5 text-xs font-bold text-[#0c120d] transition"
          >
            Log
          </button>
        </form>
        {conversations.length === 0 ? (
          <p className="text-xs text-[#a7b5a6]">
            No conversations or confessionals yet. Use the form above to log one.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {(() => {
              const dayMap = new Map<number, typeof conversations>();
              for (const c of conversations) {
                const list = dayMap.get(c.day) || [];
                list.push(c);
                dayMap.set(c.day, list);
              }
              const sortedDays = Array.from(dayMap.entries()).sort(
                (a, b) => b[0] - a[0]
              );
              return sortedDays.map(([dayNum, items], dIdx) => (
                <details
                  key={dayNum}
                  open={dIdx === 0}
                  className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 overflow-hidden"
                >
                  <summary className="cursor-pointer select-none px-3.5 py-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#f2efe9] hover:bg-[#223A21]/50 transition">
                    <span>Day {dayNum}</span>
                    <span className="text-[10px] font-normal text-[#a7b5a6]">
                      {items.length} {items.length === 1 ? "entry" : "entries"}
                    </span>
                  </summary>
                  <div className="space-y-2.5 p-3 border-t border-[#4B724D]/20">
                    {items.map((c) => {
                      const speakerTribe = tribes.find((t) =>
                        t.members.some((m) => m.name === c.speaker)
                      );
                      const accent = speakerTribe?.color || "#6B1D57";
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border overflow-hidden"
                          style={{
                            borderColor: `${accent}70`,
                            backgroundColor: `${accent}24`,
                          }}
                        >
                          <div className="bg-[#142214]/85 px-3 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#f2efe9] border-b border-white/10">
                            <span>
                              {c.kind === "conversation"
                                ? c.listenerName
                                  ? `Conversation · ${c.speaker.split(" ")[0]} → ${c.listenerName.split(" ")[0]}`
                                  : "Conversation"
                                : "Confessional"}
                            </span>
                            <span className="text-[#a7b5a6] font-normal">
                              Day {c.day}
                            </span>
                          </div>
                          <div className="p-3.5 flex items-center gap-4">
                            <div className="flex flex-col items-center gap-1 shrink-0 w-16">
                              <div className="h-14 w-14 rounded-lg overflow-hidden bg-[#142214] border border-white/25 flex items-center justify-center text-sm font-bold text-[#f2efe9]">
                                {c.imageUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={c.imageUrl}
                                    alt={c.speaker}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  c.speaker[0]?.toUpperCase()
                                )}
                              </div>
                              <span className="text-[11px] font-bold text-white truncate max-w-full">
                                {c.speaker.split(" ")[0]}
                              </span>
                            </div>
                            <div className="flex-1 flex items-center gap-2 text-xs sm:text-sm text-white leading-relaxed">
                              <span className="text-2xl font-serif leading-none text-white/80 self-start">
                                &ldquo;
                              </span>
                              <p className="flex-1">{c.text}</p>
                              <span className="text-2xl font-serif leading-none text-white/80 self-end">
                                &rdquo;
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </details>
              ));
            })()}
          </div>
        )}
      </div>

      {/* Tribal Council ï¿½ Reading the Votes (on-page) */}
      {phase === "reading" && voteReveal && (
        <div className="torch-glass rounded-2xl border border-[#D49B2A]/40 overflow-hidden shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#161a1d] border-b border-white/10 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#D49B2A]" />
              <p className="text-sm font-bold text-[#f2efe9]">
                Tribal Council ï¿½ Reading the Votes ({voteReveal.revealedCount}/
                {voteReveal.votes.length})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={revealNextVote}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e5aa36] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#0c120d] transition"
              >
                <Flame className="h-3.5 w-3.5" />
                {voteReveal.revealedCount >= voteReveal.votes.length
                  ? "Finish Reading"
                  : `Read Next Vote (${voteReveal.revealedCount}/${voteReveal.votes.length})`}
              </button>
              <button
                type="button"
                onClick={() => finalizeVoteReveal(voteReveal)}
                className="rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 hover:bg-[#223A21] px-3 py-2 text-xs font-semibold text-[#f2efe9] transition"
              >
                Skip All
              </button>
            </div>
          </div>
          <div className="p-5 space-y-4">
          {voteReveal.revealedCount === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              The votes have been cast. Ready to read the first vote...
            </p>
          ) : (
            (() => {
              const revealed = voteReveal.votes.slice(
                0,
                voteReveal.revealedCount
              );
              const tally: Record<string, number> = {};
              revealed.forEach((name) => {
                if (
                  !voteReveal.idolCanceledTarget ||
                  name !== voteReveal.idolCanceledTarget.name
                ) {
                  tally[name] = (tally[name] || 0) + 1;
                }
              });
              const sortedTally = Object.entries(tally).sort(
                (a, b) => b[1] - a[1]
              );
              const topCount = sortedTally[0]?.[1] ?? 0;
              const tiedEntries =
                topCount > 0
                  ? sortedTally.filter(([, count]) => count === topCount)
                  : [];
              const isTied = tiedEntries.length >= 2;

              return (
                <div className="space-y-2">
                  {sortedTally.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#142214]/70 border border-[#4B724D]/35 px-3 py-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold uppercase tracking-wider text-[#a7b5a6]">
                          Tally:
                        </span>
                        {sortedTally.map(([name, count]) => {
                          const targetChar =
                            remaining.find((c) => c.name === name) ??
                            eliminated.find((e) => e.char.name === name)?.char;
                          const isContenderTied =
                            isTied && count === topCount;
                          return (
                            <span
                              key={name}
                              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-semibold text-[#f2efe9] transition ${
                                isContenderTied
                                  ? "bg-[#D49B2A]/20 border border-[#D49B2A]/70 shadow-[0_0_8px_rgba(212,155,42,0.2)]"
                                  : "bg-[#1d301e] border border-[#4B724D]/40"
                              }`}
                            >
                              <span className="h-4 w-4 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[8px] font-bold shrink-0">
                                {targetChar?.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={targetChar.image_url}
                                    alt={name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  name[0]?.toUpperCase()
                                )}
                              </span>
                              {name}:{" "}
                              <span className="text-[#D49B2A]">{count}</span>
                            </span>
                          );
                        })}
                      </div>
                      {isTied && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D49B2A]/70 bg-[#D49B2A]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                          Tied ({tiedEntries.map(([, c]) => c).join("-")})
                        </span>
                      )}
                    </div>
                  )}
                  {(() => {
                    const latestIdx = revealed.length - 1;
                    const latestName = revealed[latestIdx];
                    const latestPrefix =
                      latestIdx === 0
                        ? "First Vote"
                        : latestIdx === voteReveal.votes.length - 1
                          ? "Final Vote"
                          : "Next Vote";
                    const latestCanceled =
                      voteReveal.idolCanceledTarget &&
                      latestName === voteReveal.idolCanceledTarget.name;
                    const latestChar =
                      remaining.find((c) => c.name === latestName) ??
                      eliminated.find((e) => e.char.name === latestName)?.char;
                    const jointTribeColors =
                      tribalContext?.jointTribeIds &&
                      tribalContext.jointTribeIds.length >= 2
                        ? tribalContext.jointTribeIds
                            .map((id) => tribes.find((t) => t.id === id)?.color)
                            .filter((c): c is string => Boolean(c))
                        : [];
                    const voteTribeColor =
                      tribes.find(
                        (t) =>
                          t.id === voteReveal.targetTribeId ||
                          t.name === voteReveal.targetTribeName
                      )?.color ||
                      setup?.tribes.find(
                        (t) => t.name === voteReveal.targetTribeName
                      )?.color ||
                      "#D49B2A";
                    const voteCardBackground =
                      jointTribeColors.length >= 2
                        ? `linear-gradient(135deg, ${jointTribeColors[0]}45 0%, ${jointTribeColors[1]}35 60%, rgba(13,23,14,0.9) 100%)`
                        : `linear-gradient(135deg, ${voteTribeColor}45 0%, ${voteTribeColor}22 60%, rgba(13,23,14,0.9) 100%)`;
                    const voteCardBorderColor =
                      jointTribeColors.length >= 2
                        ? `${jointTribeColors[0]}88`
                        : `${voteTribeColor}88`;
                    return (
                      <>
                        <div
                          className="flex items-center gap-4 rounded-xl border p-4"
                          style={{
                            borderColor: voteCardBorderColor,
                            background: voteCardBackground,
                          }}
                        >
                          <div className="flex flex-col items-center gap-1.5 shrink-0 w-20">
                            <div className="h-16 w-16 rounded-xl overflow-hidden bg-[#142214] border-2 border-[#D49B2A]/70 flex items-center justify-center text-sm font-bold text-[#f2efe9] shadow-lg">
                              {latestChar?.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={latestChar.image_url}
                                  alt={latestName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                latestName.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <span className="text-[11px] font-bold text-[#f2efe9] text-center leading-tight truncate w-full">
                              {latestName}
                            </span>
                          </div>
                          <div className="flex-1 flex items-center gap-3 min-w-0">
                            <span className="text-3xl font-serif text-[#D49B2A]/70 leading-none select-none shrink-0">
                              &ldquo;
                            </span>
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-base sm:text-lg font-bold tracking-tight ${
                                  latestCanceled
                                    ? "line-through text-red-300"
                                    : "text-[#f2efe9]"
                                }`}
                              >
                                <span className="text-[#D49B2A]">
                                  {latestPrefix}:
                                </span>{" "}
                                {latestName}
                                {latestCanceled ? " — Does not count!" : "."}
                              </p>
                            </div>
                            <span className="text-3xl font-serif text-[#D49B2A]/70 leading-none select-none shrink-0">
                              &rdquo;
                            </span>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              );
            })()
          )}
          </div>
        </div>
      )}

      {/* Tribal Council Focus & Tribemate Discussion */}
      {phase === "tribal" && tribalContext && (
        <div className="torch-glass rounded-2xl border border-[#D49B2A]/40 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#D49B2A]" />
              <p className="text-sm font-bold text-[#f2efe9]">
                {tribalContext?.jointTribeIds ? "ðŸ”¥ Joint Tribal Council" : "Tribal Council"}
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#D49B2A]">
              Safe tribes hidden until votes are read
            </span>
          </div>

          {(() => {
            const targetTribe = tribes.find(
              (t) => t.id === tribalContext.targetTribeId
            );
            if (!targetTribe) return null;
            const vulnerable = targetTribe.members.filter(
              (m) => m.id !== tribalContext.immuneId
            );
            const tribeMemberIds = new Set(targetTribe.members.map((m) => m.id));
            const tribeAlliances = alliances.filter((al) =>
              al.members.some((id) => tribeMemberIds.has(id))
            );
            const tribeRels = Object.entries(relationships).filter(([key]) => {
              const [a, b] = key.split("::");
              return tribeMemberIds.has(a) && tribeMemberIds.has(b);
            });
            return (
              <>
                {(tribeAlliances.length > 0 || tribeRels.length > 0) && (
                  <div className="border-t border-[#4B724D]/30 pt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#a7b5a6]">
                        Alliances Formed
                      </p>
                      {tribeAlliances.length === 0 ? (
                        <p className="text-xs text-[#a7b5a6]/70">
                          No alliances formed in this tribe.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {tribeAlliances.map((al) => {
                            const fId = al.founderId || al.members[0];
                            const sortedIds = al.members
                              .filter((id) => tribeMemberIds.has(id))
                              .sort((a, b) => {
                                const rank = (id: string) =>
                                  id === fId
                                    ? 0
                                    : (al.coreMembers || []).includes(id)
                                      ? 1
                                      : 2;
                                return rank(a) - rank(b);
                              });
                            const nonMembers = targetTribe.members.filter(
                              (m) =>
                                m.id !== tribalContext.immuneId &&
                                !al.members.includes(m.id)
                            );
                            const consensusTarget = [...nonMembers].sort(
                              (a, b) =>
                                b.physical +
                                b.strategy -
                                b.social * 0.2 -
                                (a.physical + a.strategy - a.social * 0.2)
                            )[0];
                            const coreCount = sortedIds.filter((id) =>
                              (al.coreMembers || []).includes(id)
                            ).length;
                            const likelihoodPct = Math.min(
                              95,
                              Math.max(
                                45,
                                Math.round(
                                  60 +
                                    (coreCount / Math.max(1, sortedIds.length)) *
                                      25 +
                                    (consensusTarget
                                      ? (consensusTarget.physical +
                                          consensusTarget.strategy) *
                                        0.8
                                      : 0)
                                )
                              )
                            );
                            const likelihoodLabel =
                              likelihoodPct >= 80
                                ? "High"
                                : likelihoodPct >= 60
                                  ? "Moderate"
                                  : "Uncertain";
                            return (
                              <div
                                key={al.id}
                                className="rounded-xl bg-[#142214]/65 border border-[#4B724D]/30 px-3 py-2 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-[#D49B2A]">
                                      {al.name}
                                    </span>
                                    {consensusTarget && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const memberRelations = sortedIds
                                            .map((id) => {
                                              const m = targetTribe.members.find(
                                                (x) => x.id === id
                                              );
                                              if (!m) return null;
                                              const mutualKey = [
                                                m.id,
                                                consensusTarget.id,
                                              ]
                                                .sort()
                                                .join("::");
                                              const oneA = `${m.id}::${consensusTarget.id}::one`;
                                              const oneB = `${consensusTarget.id}::${m.id}::one`;
                                              const rel =
                                                relationships[mutualKey] ||
                                                relationships[oneA] ||
                                                relationships[oneB] ||
                                                "Neutral";
                                              return {
                                                memberName: m.name,
                                                relation: rel,
                                              };
                                            })
                                            .filter(
                                              (
                                                x
                                              ): x is {
                                                memberName: string;
                                                relation: string;
                                              } => Boolean(x)
                                            );
                                          setConsensusModal({
                                            allianceName: al.name,
                                            targetName: consensusTarget.name,
                                            targetPhysical:
                                              consensusTarget.physical,
                                            targetStrategy:
                                              consensusTarget.strategy,
                                            likelihoodPct,
                                            likelihoodLabel,
                                            coreCount,
                                            totalMembers: sortedIds.length,
                                            memberRelations,
                                          });
                                        }}
                                        className="rounded-md border border-[#D49B2A]/40 bg-[#D49B2A]/10 hover:bg-[#D49B2A]/20 px-2 py-0.5 text-[10px] font-semibold text-[#f2ca68] transition"
                                      >
                                        ðŸŽ¯ Consensus Target
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                  {sortedIds.map((id) => {
                                    const member = targetTribe.members.find(
                                      (m) => m.id === id
                                    );
                                    if (!member) return null;
                                    const isFounder = id === fId;
                                    const isCore = (
                                      al.coreMembers || []
                                    ).includes(id);
                                    return (
                                      <div
                                        key={id}
                                        title={`${member.name} (${
                                          isFounder
                                            ? "Founder"
                                            : isCore
                                              ? "Core"
                                              : "Associate"
                                        })`}
                                        className={`h-6 w-6 rounded-full overflow-hidden border-2 bg-[#142214] flex items-center justify-center text-[9px] font-bold text-[#f2efe9] ${
                                          isFounder
                                            ? "border-[#C84B22]"
                                            : isCore
                                              ? "border-[#D49B2A]"
                                              : "border-[#4B724D]"
                                        }`}
                                      >
                                        {member.image_url ? (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={member.image_url}
                                            alt={member.name}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          member.name[0]?.toUpperCase()
                                        )}
                                      </div>
                                    );
                                  })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#a7b5a6]">
                        Relationship Chart
                      </p>
                      {tribeRels.length === 0 ? (
                        <p className="text-xs text-[#a7b5a6]/70">
                          No custom relationships set for this tribe.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {tribeRels.map(([key, label]) => {
                            const [a, b] = key.split("::");
                            const charA = targetTribe.members.find(
                              (m) => m.id === a
                            );
                            const charB = targetTribe.members.find(
                              (m) => m.id === b
                            );
                            const nameA = charA?.name ?? a;
                            const nameB = charB?.name ?? b;
                            const isOneSided = key.split("::")[2] === "one";
                            const isNegative = [
                              "Rival",
                              "Bitter Rival",
                              "Target",
                              "Distrust",
                              "Betrayed",
                              "Annoyed By",
                              "Blood Feud",
                              "Nemesis",
                              "Arch-Nemesis",
                              "Tension",
                            ].includes(label);
                            const isNeutral = [
                              "Acquaintance",
                              "Uneasy Truce",
                              "Frenemy",
                              "Suspicious",
                            ].includes(label);
                            return (
                              <div
                                key={key}
                                className="inline-flex items-center gap-2.5 rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 px-3.5 py-2.5 text-xs"
                              >
                                <div className="flex items-center gap-2 shrink-0">
                                  <div className="h-7 w-7 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[10px] font-bold">
                                    {charA?.image_url ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={charA.image_url}
                                        alt={nameA}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      nameA[0]?.toUpperCase()
                                    )}
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold ${
                                      isNegative
                                        ? "text-red-400"
                                        : isNeutral
                                          ? "text-[#D49B2A]"
                                          : "text-emerald-400"
                                    }`}
                                  >
                                    {isOneSided ? "\u2192" : "\u2194"}
                                  </span>
                                  <div className="h-7 w-7 rounded-full overflow-hidden bg-[#142214] border border-white/15 flex items-center justify-center text-[10px] font-bold">
                                    {charB?.image_url ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={charB.image_url}
                                        alt={nameB}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      nameB[0]?.toUpperCase()
                                    )}
                                  </div>
                                </div>
                                <span className="text-[#f2efe9] font-medium">
                                  {nameA.split(" ")[0]}{" "}
                                  {isOneSided ? "\u2192" : "&"}{" "}
                                  {nameB.split(" ")[0]}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                                    isNegative
                                      ? "bg-red-500/15 text-red-300"
                                      : isNeutral
                                        ? "bg-[#D49B2A]/15 text-[#f2ca68]"
                                        : "bg-emerald-500/15 text-emerald-300"
                                  }`}
                                >
                                  {label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="border-t border-[#4B724D]/30 pt-3 space-y-2.5">
                <p className="text-xs font-bold text-[#f2efe9]">
                  Direct Votes (Optional  override formula)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(tribalContext?.jointTribeIds
                    ? tribes
                        .filter((t) => tribalContext?.jointTribeIds!.includes(t.id))
                        .flatMap((t) => t.members)
                    : targetTribe.members
                  ).map((voter) => {
                    const voterTribe =
                      tribes.find((t) =>
                        t.members.some((tm) => tm.id === voter.id)
                      ) ?? targetTribe;
                    const jointVulnerable = (
                      tribalContext.jointTribeIds
                        ? tribes
                            .filter((t) =>
                              tribalContext.jointTribeIds!.includes(t.id)
                            )
                            .flatMap((t) => t.members)
                        : targetTribe.members
                    ).filter((m) => m.id !== tribalContext.immuneId);
                    return (
                    <div
                      key={voter.id}
                      className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                      style={{
                        borderColor: `${voterTribe.color}55`,
                        backgroundColor: `${voterTribe.color}18`,
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="h-9 w-9 rounded-full overflow-hidden bg-[#142214] border-2 flex items-center justify-center text-xs font-bold text-[#f2efe9] shrink-0"
                          style={{ borderColor: voterTribe.color }}
                        >
                          {voter.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={voter.image_url}
                              alt={voter.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            voter.name[0]?.toUpperCase()
                          )}
                        </div>
                        <span className="font-medium text-[#f2efe9] truncate">
                          {voter.name}
                        </span>
                      </div>
                      <select
                        value={directedVotes[voter.id] || "auto"}
                        onChange={(e) =>
                          setDirectedVotes((prev) => ({
                            ...prev,
                            [voter.id]: e.target.value,
                          }))
                        }
                        className="torch-input rounded-lg px-2 py-1 text-[11px] text-[#f2efe9]"
                      >
                        <option value="auto">Auto (Formula)</option>
                        {jointVulnerable.filter((m) => m.id !== voter.id)
                          .map((target) => (
                            <option key={target.id} value={target.id}>
                              Vote {target.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  );})}
                </div>
                {(() => {
                  const tribalHolders = targetTribe.members.filter(
                    (m) => (advantages[m.id] || []).length > 0
                  );
                  if (tribalHolders.length === 0) return null;
                  return (
                    <div className="pt-3 mt-3 border-t border-[#4B724D]/25 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#D49B2A]">
                        Play Advantage at Tribal (Optional)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {tribalHolders.map((holder) =>
                          (advantages[holder.id] || []).map((adv) => {
                            const selectedEntry = forcedAdvantages.find(
                              (fa) =>
                                fa.playerId === holder.id &&
                                fa.advantage === adv
                            );
                            const isSelected = Boolean(selectedEntry);
                            const advColor = [
                              "Extra Vote",
                              "Steal-a-Vote",
                              "Block-a-Vote",
                              "Bank Your Vote",
                            ].includes(adv)
                              ? "#38BDF8"
                              : [
                                    "Safety Without Power",
                                    "Shot in the Dark",
                                    "Knowledge is Power",
                                  ].includes(adv)
                                ? "#C084FC"
                                : "#D49B2A";
                            const needsTarget = [
                              "Extra Vote",
                              "Steal-a-Vote",
                              "Block-a-Vote",
                            ].includes(adv);
                            return (
                              <div
                                key={`${holder.id}-${adv}`}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition"
                                style={
                                  isSelected
                                    ? {
                                        borderColor: advColor,
                                        backgroundColor: `${advColor}22`,
                                      }
                                    : {
                                        borderColor: `${advColor}55`,
                                        backgroundColor: `${advColor}10`,
                                      }
                                }
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div
                                    className="h-9 w-9 rounded-full overflow-hidden bg-[#142214] border-2 flex items-center justify-center text-xs font-bold text-[#f2efe9] shrink-0"
                                    style={{ borderColor: targetTribe.color }}
                                  >
                                    {holder.image_url ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={holder.image_url}
                                        alt={holder.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      holder.name[0]?.toUpperCase()
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#f2efe9] truncate">
                                      {holder.name}
                                    </p>
                                    <p
                                      className="text-[10px] font-semibold truncate"
                                      style={{ color: advColor }}
                                    >
                                      {adv}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {needsTarget && (
                                    <select
                                      value={selectedEntry?.targetId || ""}
                                      onChange={(e) => {
                                        const tId = e.target.value || undefined;
                                        setForcedAdvantages((prev) =>
                                          isSelected
                                            ? prev.map((fa) =>
                                                fa.playerId === holder.id &&
                                                fa.advantage === adv
                                                  ? { ...fa, targetId: tId }
                                                  : fa
                                              )
                                            : [
                                                ...prev,
                                                {
                                                  playerId: holder.id,
                                                  advantage: adv,
                                                  targetId: tId,
                                                },
                                              ]
                                        );
                                      }}
                                      className="torch-input rounded-lg px-2 py-1 text-[11px] text-[#f2efe9]"
                                      title="Target castaway"
                                    >
                                      <option value="">Target: Auto</option>
                                      {targetTribe.members
                                        .filter((m) => m.id !== holder.id)
                                        .map((m) => (
                                          <option key={m.id} value={m.id}>
                                            {m.name}
                                          </option>
                                        ))}
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setForcedAdvantages((prev) =>
                                        isSelected
                                          ? prev.filter(
                                              (fa) =>
                                                !(
                                                  fa.playerId === holder.id &&
                                                  fa.advantage === adv
                                                )
                                            )
                                          : [
                                              ...prev,
                                              {
                                                playerId: holder.id,
                                                advantage: adv,
                                              },
                                            ]
                                      )
                                    }
                                    className="rounded-lg px-2.5 py-1 text-[11px] font-bold shrink-0 transition"
                                    style={
                                      isSelected
                                        ? {
                                            backgroundColor: advColor,
                                            color: "#0c120d",
                                          }
                                        : {
                                            border: `1px solid ${advColor}80`,
                                            color: advColor,
                                          }
                                    }
                                  >
                                    {isSelected ? "Playing âœ“" : "Play"}
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })()}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Final Tribal Council (Final 3 Jury Vote) */}
      {phase === "ftc" && !winner && (
        <div className="torch-glass rounded-2xl border border-[#D49B2A]/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#D49B2A]" />
              <p className="text-sm font-bold text-[#f2efe9]">
                {finaleFormat === "jury-eliminate"
                  ? `Final Tribal Council · Jury Elimination → Final Challenge (${remaining.length} Finalists)`
                  : `Final Tribal Council · Jury Vote (${remaining.length} Finalists)`}
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#D49B2A]">
              Direct each juror&apos;s vote or leave as Auto
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(eliminated.some((e) => e.tribeName === "Merged Tribe")
              ? eliminated.filter((e) => e.tribeName === "Merged Tribe")
              : eliminated.slice(0, Math.min(9, eliminated.length))
            ).map((e) => (
              <div
                key={e.char.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#142214]/65 border border-[#4B724D]/35 px-3 py-2 text-xs"
              >
                <span className="font-medium text-[#f2efe9] truncate">
                  Juror: {e.char.name}
                </span>
                <select
                  value={juryVotes[e.char.id] || "auto"}
                  onChange={(ev) =>
                    setJuryVotes((prev) => ({
                      ...prev,
                      [e.char.id]: ev.target.value,
                    }))
                  }
                  className="torch-input rounded-lg px-2 py-1 text-[11px] text-[#f2efe9]"
                >
                  <option value="auto">Auto (Formula)</option>
                  {remaining.map((finalist) => (
                    <option key={finalist.id} value={finalist.id}>
                      Vote {finalist.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}


      {/* Voting History Table (Survivor-style) */}
      {votingHistory.length > 0 && (
        <div className="torch-glass rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-[#f2efe9]">
              Voting History ({votingHistory.length} Tribal{votingHistory.length === 1 ? "" : "s"})
            </p>
            <span className="text-[11px] text-[#a7b5a6]">
              Updates each round · Active castaways on top
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-[#4B724D]/25 text-[9px] uppercase tracking-wider text-[#a7b5a6]">
                  <th className="py-1 px-3 text-left sticky left-0 bg-[#0d170e] z-10">
                    Phase
                  </th>
                  {(() => {
                    const preCount = votingHistory.filter(
                      (h) =>
                        !(h as { isFtc?: boolean }).isFtc &&
                        h.tribeName !== "Merged Tribe"
                    ).length;
                    const mergeCount = votingHistory.filter(
                      (h) =>
                        !(h as { isFtc?: boolean }).isFtc &&
                        h.tribeName === "Merged Tribe"
                    ).length;
                    const ftcCount = votingHistory.filter((h) =>
                      Boolean((h as { isFtc?: boolean }).isFtc)
                    ).length;
                    return (
                      <>
                        {preCount > 0 && (
                          <th
                            colSpan={preCount}
                            className="py-1 px-2 text-center border-r border-white/10"
                          >
                            Pre-Merge
                          </th>
                        )}
                        {mergeCount > 0 && (
                          <th
                            colSpan={mergeCount}
                            className="py-1 px-2 text-center text-[#8fb891] font-semibold border-r border-white/10"
                          >
                            Merge · Jury
                          </th>
                        )}
                        {ftcCount > 0 && (
                          <th
                            colSpan={ftcCount}
                            className="py-1 px-2 text-center text-[#D49B2A] font-bold"
                          >
                            Finale
                          </th>
                        )}
                      </>
                    );
                  })()}
                </tr>
                <tr className="border-b border-[#4B724D]/40 text-[#a7b5a6]">
                  <th className="py-2 px-3 text-left font-bold sticky left-0 bg-[#0d170e] z-10 min-w-[140px]">
                    Voter
                  </th>
                  {votingHistory.map((h, hIdx) => {
                    const targetChar = [
                      ...remaining,
                      ...eliminated.map((e) => e.char),
                    ].find((c) => c.id === h.eliminatedId);
                    const isNonElim =
                      Boolean(
                        (h as { isNonElimination?: boolean }).isNonElimination
                      ) ||
                      (!(h as { isFtc?: boolean }).isFtc &&
                        (remaining.some((m) => m.id === h.eliminatedId) ||
                          votingHistory.some(
                            (later) =>
                              later.round > h.round &&
                              later.eliminatedId === h.eliminatedId
                          )));
                    let epNum = 0;
                    for (let idx = 0; idx <= hIdx; idx++) {
                      if (
                        idx === 0 ||
                        votingHistory[idx].day !== votingHistory[idx - 1].day
                      ) {
                        epNum += 1;
                      }
                    }
                    return (
                      <th
                        key={`${h.round}-${hIdx}`}
                        className="py-2 px-2.5 text-center font-semibold min-w-[95px]"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                          {(h as { isFtc?: boolean }).isFtc
                            ? "Finale"
                            : `Ep ${epNum}`}
                        </div>
                        {(h as { isFtc?: boolean }).isFtc && winner ? (
                          <div className="flex items-end justify-center gap-2.5 mb-1">
                            {[...remaining]
                              .sort((a, b) => {
                                const countFor = (name: string) =>
                                  Object.values(h.votesByVoter).filter(
                                    (v) => v === name
                                  ).length;
                                return countFor(a.name) - countFor(b.name);
                              })
                              .map((f) => {
                                const isWin = f.id === winner.id;
                                return (
                                  <div
                                    key={f.id}
                                    className="flex flex-col items-center gap-0.5"
                                    title={f.name}
                                  >
                                    <div
                                      className={`${
                                        isWin ? "h-8 w-8" : "h-6 w-6 opacity-85"
                                      } rounded-full overflow-hidden border bg-[#142214] flex items-center justify-center text-[9px] font-bold text-[#f2efe9]`}
                                      style={{
                                        borderColor: isWin
                                          ? "#D49B2A"
                                          : "#71717a",
                                      }}
                                    >
                                      {f.image_url ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={f.image_url}
                                          alt={f.name}
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        f.name[0]?.toUpperCase()
                                      )}
                                    </div>
                                    <span className="text-[8px] text-[#a7b5a6] truncate max-w-[44px]">
                                      {f.name.split(" ")[0]}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>
                        ) : (
                          <div
                            className={`mx-auto mb-1 h-8 w-8 rounded-full overflow-hidden border bg-[#142214] flex items-center justify-center text-[11px] font-bold text-[#f2efe9] ${
                              isNonElim ? "grayscale opacity-45" : ""
                            }`}
                            style={{
                              borderColor: isNonElim
                                ? "#71717a"
                                : h.tribeName === "Merged Tribe" ||
                                    h.tribeName ===
                                      (setup?.mergeName?.trim() ||
                                        "Merged Tribe") ||
                                    h.tribeName === "Jury Elimination"
                                  ? setup?.mergeColor || h.tribeColor || "#D49B2A"
                                  : tribes.find((t) =>
                                      t.members.some(
                                        (m) => m.id === h.eliminatedId
                                      )
                                    )?.color ||
                                    h.tribeColor ||
setup?.tribes.find((t) =>
                                      t.members.some(
                                        (m) => m.id === h.eliminatedId
                                      )
                                    )?.color,
                            }}
                            title={
                              isNonElim
                                ? `${h.eliminatedName} (Non-Elimination)`
                                : h.eliminatedName
                            }
                          >
                            {targetChar?.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={targetChar.image_url}
                                alt={h.eliminatedName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              h.eliminatedName[0]?.toUpperCase()
                            )}
                          </div>
                        )}
                        <div
                          className="font-bold truncate"
                          style={{
                            color:
                              h.tribeName === "Merged Tribe" ||
                              h.tribeName === "Jury Elimination" ||
                              h.tribeName ===
                                (setup?.mergeName?.trim() || "Merged Tribe")
                                ? setup?.mergeColor || h.tribeColor || "#D49B2A"
                                : tribes.find((t) =>
                                    t.members.some(
                                      (m) =>
                                        m.id === h.eliminatedId ||
                                        m.name === h.eliminatedName
                                    )
                                  )?.color ||
                                  h.tribeColor ||
setup?.tribes.find((t) =>
                                    t.members.some(
                                      (m) =>
                                        m.id === h.eliminatedId ||
                                        m.name === h.eliminatedName
                                    )
                                  )?.color,
                          }}
                        >
                          {h.eliminatedName.split(" ")[0]}
                        </div>
                        <div className="text-[10px] font-mono text-[#D49B2A]">
                          {h.voteSummary}
                        </div>
                        {(h as { isFireMaking?: boolean }).isFireMaking && (
                          <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#D49B2A]/60 bg-[#C84B22]/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#D49B2A]">
                            <Flame className="h-2.5 w-2.5 text-[#C84B22]" />
                            Fire-Making
                          </div>
                        )}
                        {(h as { isRockDraw?: boolean }).isRockDraw && (
                          <div className="text-[9px] font-semibold text-red-300 mt-0.5">
                            ðŸª¨ Rock Draw
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {[
                  ...[...remaining]
                    .sort((a, b) => {
                      if (winner) {
                        const ftcEntry = votingHistory.find(
                          (h) => (h as { isFtc?: boolean }).isFtc
                        );
                        if (ftcEntry) {
                          const countFor = (name: string) =>
                            Object.values(ftcEntry.votesByVoter).filter(
                              (v) => v === name
                            ).length;
                          const diff = countFor(b.name) - countFor(a.name);
                          if (diff !== 0) return diff;
                        }
                        if (a.id === winner.id) return -1;
                        if (b.id === winner.id) return 1;
                      }
                      return a.name.localeCompare(b.name);
                    })
                    .map((c) => ({ char: c, elimRound: Infinity })),
                  ...eliminated.map((e) => {
                    const vh = [...votingHistory]
                      .reverse()
                      .find((h) => h.eliminatedId === e.char.id);
                    return { char: e.char, elimRound: vh?.round ?? 0 };
                  }),
                ].map(({ char, elimRound }) => (
                  <tr
                    key={char.id}
                    className="border-b border-[#4B724D]/20 hover:bg-white/5"
                  >
                    <td
                      className="py-1.5 px-3 font-semibold text-[#f2efe9] sticky left-0 z-10 truncate bg-[#0d170e]"
                      style={{
                        backgroundImage: (() => {
                          const mergeName =
                            setup?.mergeName?.trim() || "Merged Tribe";
                          const madeMerge =
                            (isMerged &&
                              remaining.some((m) => m.id === char.id)) ||
                            eliminated.some(
                              (e) =>
                                e.char.id === char.id &&
                                (e.tribeName === "Merged Tribe" ||
                                  e.tribeName === mergeName ||
                                  e.tribeName === "Jury Elimination")
                            ) ||
                            votingHistory.some(
                              (h) =>
                                (h.tribeName === "Merged Tribe" ||
                                  h.tribeName === mergeName) &&
                                (h.eliminatedId === char.id ||
                                  Boolean(h.votesByVoter[char.id]))
                            );
                          if (madeMerge) {
                            const mc = setup?.mergeColor || "#D49B2A";
                            return `linear-gradient(${mc}28, ${mc}28)`;
                          }
                          const cur = tribes.find((t) =>
                            t.members.some((m) => m.id === char.id)
                          );
                          const hist = tribeHistory[char.id];
                          const col = cur?.color || hist?.[hist.length - 1];
                          return col
                            ? `linear-gradient(${col}28, ${col}28)`
                            : undefined;
                        })(),
                      }}
                    >
                      <div className="flex items-center gap-2">
                        {(tribeHistory[char.id] || []).length > 0 && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            {(tribeHistory[char.id] || []).map((col, i) => (
                              <span
                                key={`${char.id}-th-${i}`}
                                className="text-[10px] leading-none"
                                style={{ color: col }}
                              >
                                &#9654;
                              </span>
                            ))}
                          </div>
                        )}
                        <span className="truncate">{char.name}</span>
                      </div>
                    </td>
                    {votingHistory.map((h, hIdx) => {
                      if ((h as { isFtc?: boolean }).isFtc) {
                        const isFinalist = remaining.some(
                          (f) => f.id === char.id
                        );
                        const juryPick = h.votesByVoter[char.id];
                        let finalistColor = "#D49B2A";
                        if (isFinalist && winner && char.id !== winner.id) {
                          const countFor = (name: string) =>
                            Object.values(h.votesByVoter).filter(
                              (v) => v === name
                            ).length;
                          const others = remaining
                            .filter((f) => f.id !== winner.id)
                            .sort(
                              (a, b) => countFor(b.name) - countFor(a.name)
                            );
                          const isTie =
                            others.length >= 2 &&
                            countFor(others[0].name) ===
                              countFor(others[1].name);
                          const idx = others.findIndex((o) => o.id === char.id);
                          finalistColor =
                            isTie || idx === 0 ? "#C0C0C0" : "#CD7F32";
                        }
                        return (
                          <td
                            key={`ftc-${h.round}`}
                            className="py-1.5 px-2 text-center"
                            style={
                              isFinalist
                                ? {
                                    backgroundColor: `${finalistColor}22`,
                                    color: finalistColor,
                                  }
                                : juryPick
                                  ? {
                                      backgroundColor: "#D49B2A14",
                                      color: "#f2efe9",
                                    }
                                  : undefined
                            }
                          >
                            {isFinalist ? (
                              <span className="font-bold">
                                {(() => {
                                  if (!winner) return "Finalist";
                                  if (char.id === winner.id)
                                    return "Sole Survivor";
                                  const countFor = (name: string) =>
                                    Object.values(h.votesByVoter).filter(
                                      (v) => v === name
                                    ).length;
                                  const others = remaining
                                    .filter((f) => f.id !== winner.id)
                                    .sort(
                                      (a, b) =>
                                        countFor(b.name) - countFor(a.name)
                                    );
                                  if (
                                    others.length >= 2 &&
                                    countFor(others[0].name) ===
                                      countFor(others[1].name)
                                  ) {
                                    return "Co-Runner-Up";
                                  }
                                  const idx = others.findIndex(
                                    (f) => f.id === char.id
                                  );
                                  return idx === 0 ? "Runner-Up" : "3rd Place";
                                })()}
                              </span>
                            ) : juryPick ? (
                              <span className="font-medium">
                                {juryPick.split(" ")[0]}
                              </span>
                            ) : (
                              <span className="text-[#7c8e7b]">—</span>
                            )}
                          </td>
                        );
                      }
                      if (h.round > elimRound && !h.votesByVoter[char.id]) {
                        return (
                          <td
                            key={h.round}
                            className="py-1.5 px-2 text-center bg-black/25 text-[#4B724D]/40"
                          />
                        );
                      }
                      const votedFor = h.votesByVoter[char.id];
                      const revoteMap = (
                        h as { revoteByVoter?: Record<string, string> }
                      ).revoteByVoter;
                      const revotedFor = revoteMap?.[char.id];
                      const canceledName = (
                        h as { idolCanceledName?: string | null }
                      ).idolCanceledName;
                      const isNullified =
                        Boolean(canceledName) && votedFor === canceledName;
                      return (
                        <td
                          key={h.round}
                          className="py-1.5 px-2 text-center"
                          style={
                            votedFor
                              ? {
                                  background: h.tribeName?.includes(" & ")
                                    ? (() => {
                                        const parts = h.tribeName.split(" & ");
                                        const c1 =
                                          tribes.find(
                                            (t) => t.name === parts[0]
                                          )?.color ||
                                          setup?.tribes.find(
                                            (t) => t.name === parts[0]
                                          )?.color ||
                                          tribeColorMap[parts[0]] ||
                                          h.tribeColor;
                                        const c2 =
                                          tribes.find(
                                            (t) => t.name === parts[1]
                                          )?.color ||
                                          setup?.tribes.find(
                                            (t) => t.name === parts[1]
                                          )?.color ||
                                          tribeColorMap[parts[1]] ||
                                          h.tribeColor;
                                        return `linear-gradient(90deg, ${c1}26, ${c2}26)`;
                                      })()
                                    : `${h.tribeColor}22`,
                                  color: "#f2efe9",
                                }
                              : undefined
                          }
                        >
                          {votedFor ? (
                            <span
                              className={`font-medium ${
                                isNullified
                                  ? "line-through text-red-400/75"
                                  : ""
                              }`}
                              title={
                                isNullified
                                  ? "Nullified by Hidden Immunity Idol"
                                  : undefined
                              }
                            >
                              {(() => {
                                const parts = votedFor
                                  .split(" / ")
                                  .map((p) => p.split(" ")[0]);
                                return parts.length === 2 &&
                                  parts[0] === parts[1]
                                  ? `${parts[0]} (x2)`
                                  : parts.join(" / ");
                              })()}
                              {revoteMap && (
                                <span className="text-[#a7b5a6] font-normal">
                                  {" "}
                                  /{" "}
                                  {revotedFor
                                    ? revotedFor.split(" ")[0]
                                    : "—"}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-[#7c8e7b]">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedLikelyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSelectedLikelyTarget(null)}
        >
          <div
            className="torch-glass w-full max-w-xl rounded-2xl border border-[#4B724D]/40 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D49B2A]">
                Likely Target Breakdown
              </p>
              <button
                type="button"
                onClick={() => setSelectedLikelyTarget(null)}
                className="rounded-lg border border-white/15 px-2 py-0.5 text-xs text-[#a7b5a6] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-white/20 flex items-center justify-center text-sm font-bold shrink-0">
                  {selectedLikelyTarget.voter.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedLikelyTarget.voter.image_url}
                      alt={selectedLikelyTarget.voter.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedLikelyTarget.voter.name[0]?.toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Voter
                  </p>
                  <p className="text-xs font-semibold text-[#f2efe9] truncate">
                    {selectedLikelyTarget.voter.name}
                  </p>
                </div>
              </div>

              <span className="text-[#D49B2A] font-bold text-sm shrink-0">
                &rarr;
              </span>

              <div className="flex items-center gap-2 min-w-0">
                <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-[#C84B22]/70 flex items-center justify-center text-sm font-bold shrink-0">
                  {selectedLikelyTarget.target.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedLikelyTarget.target.image_url}
                      alt={selectedLikelyTarget.target.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedLikelyTarget.target.name[0]?.toUpperCase()
                  )}
                </div>
                <div className="min-w-0 text-right">
                  <p className="text-[10px] uppercase tracking-wider text-[#C84B22]">
                    Target
                  </p>
                  <p className="text-xs font-semibold text-[#f2efe9] truncate">
                    {selectedLikelyTarget.target.name}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">PHY</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.physical}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">SOC</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.social}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">STR</p>
                <p className="font-mono text-xs font-bold text-[#f2efe9]">
                  {selectedLikelyTarget.target.strategy}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/25 p-2">
                <p className="text-[9px] uppercase text-[#a7b5a6]">Resume</p>
                <p className="font-mono text-xs font-bold text-[#D49B2A]">
                  +{(resumeScores[selectedLikelyTarget.target.id] || 0).toFixed(1)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Threat Score
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#D49B2A]">
                  {selectedLikelyTarget.targetThreat.toFixed(1)}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Relationship
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#f2efe9] truncate">
                  {selectedLikelyTarget.relLabel}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Shared Alliance
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#f2efe9]">
                  {selectedLikelyTarget.sharedAlliance ? "Yes" : "No"}
                </p>
              </div>
            </div>

            {(() => {
              const t = selectedLikelyTarget.target;
              const tResume = resumeScores[t.id] || 0;
              const tAdvs = advantages[t.id] || [];
              const reasons: string[] = [];
              if (selectedLikelyTarget.targetThreat >= 7) {
                reasons.push(`High overall threat score (${selectedLikelyTarget.targetThreat.toFixed(1)}) makes them a dangerous endgame contender.`);
              }
              if (t.physical >= 7) {
                reasons.push(`Strong physical competitor (PHY ${t.physical}/10) likely to win immunity challenges.`);
              }
              if (t.strategy >= 7) {
                reasons.push(`Calculated strategist (STR ${t.strategy}/10) capable of orchestrating blindsides.`);
              }
              if (t.social >= 7) {
                reasons.push(`High social game (SOC ${t.social}/10) makes them a major jury threat.`);
              }
              if (tResume >= 1) {
                reasons.push(`Strong jury resume (+${tResume.toFixed(1)}) increases their odds of winning at Final Tribal Council.`);
              }
              if (!selectedLikelyTarget.sharedAlliance) {
                reasons.push(`Outside ${selectedLikelyTarget.voter.name.split(" ")[0]}'s alliance, making them a safe consensus target.`);
              } else {
                reasons.push(`Shares an alliance — targeting them would be a strategic blindside.`);
              }
              if (selectedLikelyTarget.relLabel && selectedLikelyTarget.relLabel !== "Neutral") {
                reasons.push(`Relationship status: ${selectedLikelyTarget.relLabel}.`);
              }
              if (tAdvs.length > 0) {
                reasons.push(`Known advantage holder (${tAdvs.join(", ")}), creating urgency to flush or eliminate.`);
              }
              return (
                <div className="rounded-xl border border-[#D49B2A]/25 bg-black/30 p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#D49B2A]">
                    Reasons to Target {t.name.split(" ")[0]}
                  </p>
                  <ul className="space-y-1 text-[11px] text-[#e7e1d5] list-disc list-inside leading-relaxed">
                    {reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              );
            })()}

            <div className="rounded-xl border border-[#D49B2A]/25 bg-[#D49B2A]/10 p-3 text-[11px] text-[#e7e1d5] leading-relaxed">
              <span className="font-semibold text-[#D49B2A]">Why target: </span>
              {[
                selectedLikelyTarget.targetThreat >= 7 &&
                  `High threat (${selectedLikelyTarget.targetThreat.toFixed(1)})`,
                !selectedLikelyTarget.sharedAlliance && "Outside alliance",
                [
                  "Rival",
                  "Bitter Rival",
                  "Target",
                  "Distrust",
                  "Betrayed",
                  "Annoyed By",
                  "Blood Feud",
                  "Nemesis",
                  "Arch-Nemesis",
                ].includes(selectedLikelyTarget.relLabel) &&
                  `Negative bond (${selectedLikelyTarget.relLabel})`,
                (resumeScores[selectedLikelyTarget.target.id] || 0) >= 2 &&
                  "Strong jury resume",
              ]
                .filter(Boolean)
                .join(" · ") || "Highest strategic threat among available targets."}
            </div>
          </div>
        </div>
      )}

      {/* Round Logs & Boot Order */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 torch-glass rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-[#f2efe9]">
              Simulation Event Log
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "challenges", label: "Challenges" },
                  { id: "alliances", label: "Alliances" },
                  { id: "tribal", label: "Tribal Council" },
                  { id: "idols", label: "Idols" },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setLogFilter(pill.id)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition border ${
                    logFilter === pill.id
                      ? "bg-[#E25E28]/25 border-[#E25E28]/60 text-[#f2efe9]"
                      : "bg-[#142214]/60 border-[#4B724D]/30 text-[#a7b5a6] hover:text-[#f2efe9]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
          {logs.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              Click &ldquo;Play Next Round&rdquo; to begin Day 3.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1 text-xs text-[#c4cfc3]">
              {(() => {
                const filteredLogs = logs.filter((entry) => {
                  if (logFilter === "all") return true;
                  if (logFilter === "challenges")
                    return /challenge|immunity|reward|won\b/i.test(entry);
                  if (logFilter === "alliances")
                    return /alliance|aligned|bond|pact|turned on|betray/i.test(
                      entry
                    );
                  if (logFilter === "tribal")
                    return /tribal|voted out|eliminated|blindside|tie|revote|fire-making|jury/i.test(
                      entry
                    );
                  if (logFilter === "idols")
                    return /idol|advantage|nullifier|extra vote|steal a vote|shot in the dark/i.test(
                      entry
                    );
                  return true;
                });

                if (filteredLogs.length === 0) {
                  return (
                    <p className="text-xs text-[#a7b5a6] py-2">
                      No events match this filter yet.
                    </p>
                  );
                }

                const groups: Array<{
                  key: string;
                  label: string;
                  entries: string[];
                }> = [];
                const groupMap = new Map<
                  string,
                  { key: string; label: string; entries: string[] }
                >();

                for (const entry of filteredLogs) {
                  const dayMatch = entry.match(/\bDay\s+(\d+)\b/i);
                  const dayNum = dayMatch ? parseInt(dayMatch[1], 10) : -1;
                  const key = dayMatch ? `day-${dayNum}` : "general";
                  const label = dayMatch ? `Day ${dayNum}` : "Season Events";
                  let group = groupMap.get(key);
                  if (!group) {
                    group = { key, label, entries: [], dayNum } as {
                      key: string;
                      label: string;
                      entries: string[];
                      dayNum?: number;
                    };
                    groupMap.set(key, group);
                    groups.push(group);
                  }
                  group.entries.push(entry);
                }

                groups.sort(
                  (a, b) =>
                    ((b as { dayNum?: number }).dayNum ?? -1) -
                    ((a as { dayNum?: number }).dayNum ?? -1)
                );

                return groups.map((group, gIdx) => (
                  <details
                    key={group.key}
                    open={gIdx === 0}
                    className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 overflow-hidden"
                  >
                    <summary className="cursor-pointer select-none px-3 py-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#f2efe9] hover:bg-[#223A21]/50 transition">
                      <span>{group.label}</span>
                      <span className="text-[10px] font-normal text-[#a7b5a6]">
                        {group.entries.length}{" "}
                        {group.entries.length === 1 ? "event" : "events"}
                      </span>
                    </summary>
                    <ul className="space-y-1.5 px-3 pb-2.5 pt-1 border-t border-[#4B724D]/20">
                      {group.entries.map((entry, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg bg-[#0d170e]/60 px-2.5 py-1.5 border border-[#4B724D]/20"
                        >
                          {entry}
                        </li>
                      ))}
                    </ul>
                  </details>
                ));
              })()}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-sm font-bold text-[#f2efe9]">
            Boot Order ({eliminated.length})
          </p>
          {eliminated.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">No castaways voted out yet.</p>
          ) : (
            <ul className="space-y-2 max-h-96 overflow-y-auto pr-1 text-xs">
              {(() => {
                if (!winner) return null;
                const ftcEntry = votingHistory.find(
                  (h) => (h as { isFtc?: boolean }).isFtc
                );
                const juryVoteCounts = new Map<string, number>();
                if (ftcEntry?.votesByVoter) {
                  for (const target of Object.values(ftcEntry.votesByVoter)) {
                    juryVoteCounts.set(
                      target,
                      (juryVoteCounts.get(target) ?? 0) + 1
                    );
                  }
                }
                const remainingMembers = tribes.flatMap((t) => t.members);
                const others = remainingMembers
                  .filter((m) => m.id !== winner.id)
                  .sort(
                    (a, b) =>
                      (juryVoteCounts.get(b.name) ?? 0) -
                      (juryVoteCounts.get(a.name) ?? 0)
                  );
                const isTie =
                  others.length >= 2 &&
                  (juryVoteCounts.get(others[0].name) ?? 0) ===
                    (juryVoteCounts.get(others[1].name) ?? 0);

                const finalists = [
                  {
                    member: winner,
                    placeLabel: "1st",
                    medalColor: "#D49B2A",
                    badge: "Sole Survivor",
                  },
                  ...others.map((m, i) => {
                    const isSecondOrTied = i === 0 || (i === 1 && isTie);
                    return {
                      member: m,
                      placeLabel: isSecondOrTied ? "2nd" : `${i + 2}rd`,
                      medalColor: isSecondOrTied ? "#C0C0C0" : "#CD7F32",
                      badge: "Finalist",
                    };
                  }),
                ];

                return finalists.map((f) => (
                  <li
                    key={`finalist-${f.member.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 border"
                    style={{
                      borderColor: `${f.medalColor}66`,
                      background: `${f.medalColor}16`,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="text-[11px] font-extrabold w-8 shrink-0"
                        style={{ color: f.medalColor }}
                      >
                        {f.placeLabel}
                      </span>
                      <div
                        className="h-8 w-8 rounded-full overflow-hidden bg-[#142214] border-2 flex items-center justify-center text-[10px] font-bold text-[#f2efe9] shrink-0"
                        style={{ borderColor: f.medalColor }}
                      >
                        {f.member.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={f.member.image_url}
                            alt={f.member.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          f.member.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#f2efe9] truncate">
                        {f.member.name}
                      </p>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0"
                      style={{
                        borderColor: `${f.medalColor}66`,
                        backgroundColor: `${f.medalColor}22`,
                        color: f.medalColor,
                      }}
                    >
                      <Trophy className="h-3 w-3" />
                      {f.badge}
                    </span>
                  </li>
                ));
              })()}
              {eliminated.map((e, idx) => {
                const tribeParts = e.tribeName.split(" & ");
                const findColor = (name: string) =>
                  name === "Jury Elimination" || name === "Final Tribal Council"
                    ? tribes.find((t) => t.id === 99)?.color ||
                      setup?.mergeColor ||
                      "#D49B2A"
                    : tribes.find(
                        (t) =>
                          t.name.trim().toLowerCase() ===
                          name.trim().toLowerCase()
                      )?.color ||
                      setup?.tribes.find(
                        (t) =>
                          t.name.trim().toLowerCase() ===
                          name.trim().toLowerCase()
                      )?.color ||
                      "#4B724D";
                const tribeColor = findColor(tribeParts[0]);
                const secondTribeColor =
                  tribeParts.length > 1 ? findColor(tribeParts[1]) : null;
                const totalPlayers =
                  tribes.reduce((sum, t) => sum + t.members.length, 0) +
                  eliminated.length;
                const placementNum = totalPlayers - (eliminated.length - 1 - idx);
                const mod100 = placementNum % 100;
                const mod10 = placementNum % 10;
                const ordinalSuffix =
                  mod100 >= 11 && mod100 <= 13
                    ? "th"
                    : mod10 === 1
                      ? "st"
                      : mod10 === 2
                        ? "nd"
                        : mod10 === 3
                          ? "rd"
                          : "th";
                const placementLabel = `${placementNum}${ordinalSuffix}`;
                const matchingLog = logs.find(
                  (l) =>
                    l.includes(e.char.name) &&
                    /voted out|eliminated|blindside/i.test(l)
                );
                const voteMatch = matchingLog?.match(/\b(\d+\s*-\s*\d+)\b/);
                const voteCount =
                  e.voteCount || (voteMatch ? voteMatch[1].replace(/\s+/g, "") : undefined);
                const reasonTag =
                  e.reasonTag ||
                  (matchingLog && /blindside/i.test(matchingLog)
                    ? "Blindside"
                    : (e.char.strategy ?? 5) + (e.char.physical ?? 5) >= 14
                      ? "Biggest threat left"
                      : "Tribal vote");
                return (
                  <li
                    key={e.char.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 border"
                    style={{
                      borderColor: `${tribeColor}55`,
                      background: secondTribeColor
                        ? `linear-gradient(90deg, ${tribeColor}26, ${secondTribeColor}26)`
                        : `${tribeColor}18`,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[11px] font-bold text-[#D49B2A] w-8 shrink-0">
                        {placementLabel}
                      </span>
                      <div
                        className="h-8 w-8 rounded-full overflow-hidden bg-[#142214] border-2 flex items-center justify-center text-[10px] font-bold text-[#f2efe9] shrink-0"
                        style={{ borderColor: `${tribeColor}aa` }}
                      >
                        {e.char.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={e.char.image_url}
                            alt={e.char.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          e.char.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#f2efe9] truncate">
                          {e.char.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#a7b5a6]">
                          <span>Day {e.day}</span>
                          {voteCount && (
                            <span className="rounded bg-white/10 px-1.5 py-0.2 font-mono text-[#f2efe9]">
                              {voteCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span
                      className="rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0"
                      style={{
                        borderColor: `${tribeColor}66`,
                        backgroundColor: `${tribeColor}22`,
                        color: "#f2efe9",
                      }}
                    >
                      {votingHistory.some(
                        (h) =>
                          h.eliminatedId === e.char.id &&
                          (h as { isFireMaking?: boolean }).isFireMaking
                      )
                        ? "Fire Making"
                        : e.tribeName}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      <ConfirmModal
        open={confirmRestart}
        title="Restart Season"
        message="Restart the entire season from Day 1 with the same tribes? Current progress and boot order will be cleared."
        confirmLabel="Restart Season"
        danger={false}
        onCancel={() => setConfirmRestart(false)}
        onConfirm={handleRestartSeason}
      />
      <ConfirmModal
        open={confirmTribeSwap}
        title="Confirm New Tribes"
        message="Are you sure you want to lock in these new tribes? This will add a tribe flag for every active castaway."
        confirmLabel="Confirm Tribes"
        danger={false}
        onCancel={() => setConfirmTribeSwap(false)}
        onConfirm={() => {
          setTribeHistory((prev) => {
            const updated = { ...prev };
            tribes.forEach((t) => {
              t.members.forEach((m) => {
                const hist = updated[m.id] || [];
                updated[m.id] = [...hist, t.color];
              });
            });
            return updated;
          });
          setConfirmTribeSwap(false);
          setShowDirectorTools(false);
        }}
      />
      <ConfirmModal
        open={Boolean(pendingDirectorConfirm)}
        title={pendingDirectorConfirm?.title || ""}
        message={pendingDirectorConfirm?.message || ""}
        confirmLabel={pendingDirectorConfirm?.confirmLabel || "Confirm"}
        danger={false}
        onCancel={() => setPendingDirectorConfirm(null)}
        onConfirm={() => {
          pendingDirectorConfirm?.onConfirm();
          setPendingDirectorConfirm(null);
        }}
      />
      {consensusModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setConsensusModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D49B2A]/40 bg-[#0d170e] p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  {consensusModal.allianceName}
                </p>
                <h3 className="text-sm font-bold text-red-300">
                  ðŸŽ¯ Consensus Target: {consensusModal.targetName}
                </h3>
              </div>
              <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#f2ca68]">
                {consensusModal.likelihoodPct}% ({consensusModal.likelihoodLabel})
              </span>
            </div>
            <p className="text-xs text-[#c4cfc3]">
              <strong>Why:</strong> {consensusModal.targetName} is outside the
              alliance and carries the highest combined challenge &amp; strategic
              threat (P:{consensusModal.targetPhysical} · ST:
              {consensusModal.targetStrategy}).
            </p>
            <p className="text-xs text-[#c4cfc3]">
              <strong>Outlook:</strong> With {consensusModal.coreCount} core
              member{consensusModal.coreCount === 1 ? "" : "s"} out of{" "}
              {consensusModal.totalMembers}, the alliance has a{" "}
              <strong>{consensusModal.likelihoodLabel.toLowerCase()}</strong>{" "}
              chance of sticking together on this vote.
            </p>
            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                Relationships with {consensusModal.targetName}
              </p>
              <div className="space-y-1">
                {consensusModal.memberRelations.map((mr) => (
                  <div
                    key={mr.memberName}
                    className="flex items-center justify-between rounded-lg bg-[#142214]/70 px-2.5 py-1 text-xs"
                  >
                    <span className="text-[#f2efe9]">{mr.memberName}</span>
                    <span className="text-[11px] font-semibold text-[#D49B2A]">
                      {mr.relation}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setConsensusModal(null)}
                className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <Toast message={toastMsg} />
      {showBackConfirm && (
        <div
          onClick={() => setShowBackConfirm(false)}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="torch-glass w-full max-w-sm rounded-2xl border border-[#4B724D]/45 p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-[#f2efe9]">
              Return to Simulations?
            </h3>
            <p className="text-xs text-[#a7b5a6] leading-relaxed">
              Make sure you&apos;ve saved your season if you want to resume it later.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#4B724D]/30">
              <button
                type="button"
                onClick={() => setShowBackConfirm(false)}
                className="rounded-xl border border-[#4B724D]/45 bg-[#142214]/70 px-4 py-2 text-xs font-semibold text-[#a7b5a6] hover:text-[#f2efe9] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBackConfirm(false);
                  onBack?.();
                }}
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold text-white transition"
              >
                Confirm &amp; Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
