"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Trophy, X, Sparkles, CheckCircle2, RotateCcw } from "lucide-react";
import {
  IMPLEMENTED_MINIGAME_IDS,
  MINIGAME_NAMES,
  resolveChallengeQueue,
  type MinigameId,
} from "@/components/minigames/challengeRouter";
import type { TribeSummary } from "@/components/minigames/types";
import RopeClimbGame from "@/components/minigames/RopeClimbGame";
import TotemHoldGame from "@/components/minigames/TotemHoldGame";
import RuneDialGame from "@/components/minigames/RuneDialGame";
import PathfinderGridGame from "@/components/minigames/PathfinderGridGame";
import TorchSequenceGame from "@/components/minigames/TorchSequenceGame";
import RaftPaddleGame from "@/components/minigames/RaftPaddleGame";
import CoconutTossGame from "@/components/minigames/CoconutTossGame";
import SandbagRelayGame from "@/components/minigames/SandbagRelayGame";
import WallSitFreezeGame from "@/components/minigames/WallSitFreezeGame";
import HangingRopeGame from "@/components/minigames/HangingRopeGame";
import CandleShieldGame from "@/components/minigames/CandleShieldGame";
import IdolTangramGame from "@/components/minigames/IdolTangramGame";
import TribeCipherGame from "@/components/minigames/TribeCipherGame";
import LockpickComboGame from "@/components/minigames/LockpickComboGame";
import ShelterDraftGame from "@/components/minigames/ShelterDraftGame";
import BridgeTollsGame from "@/components/minigames/BridgeTollsGame";
import TorchAuctionGame from "@/components/minigames/TorchAuctionGame";
import SecretVoteReadGame from "@/components/minigames/SecretVoteReadGame";
import TrustFallGame from "@/components/minigames/TrustFallGame";
import CampfireStoryGame from "@/components/minigames/CampfireStoryGame";
import BuffColorFlashGame from "@/components/minigames/BuffColorFlashGame";
import ShellShuffleGame from "@/components/minigames/ShellShuffleGame";
import MapLandmarksGame from "@/components/minigames/MapLandmarksGame";

export interface MinigameTribe {
  id: string | number;
  name: string;
  color: string;
  members: Array<{
    id: string;
    name: string;
    image_url?: string | null;
    physical: number;
    strategy: number;
    social: number;
  }>;
}

interface ChallengeMinigameModalProps {
  isOpen: boolean;
  onClose: () => void;
  day: number;
  roundChallenge: string;
  roundMode: "immunity" | "reward" | "camp-only";
  tribes: MinigameTribe[];
  threeTribeImmunityMode: "two-win" | "one-win-separate" | "one-win-joint";
  isMerged?: boolean;
  onConfirmResult: (overrideValue: string, summaryLog?: string) => void;
}

interface RankedTribe {
  tribe: MinigameTribe;
  score: number;
  isPlayer: boolean;
}

const TORCH_COUNT = 6;
const MAX_ROUNDS = 5;

function avgStat(tribe: MinigameTribe, key: "physical" | "strategy" | "social") {
  if (tribe.members.length === 0) return 5;
  return (
    tribe.members.reduce((sum, m) => sum + (m[key] ?? 5), 0) /
    tribe.members.length
  );
}

function simulateTribeScore(tribe: MinigameTribe, roundChallenge: string): number {
  const phy = avgStat(tribe, "physical");
  const str = avgStat(tribe, "strategy");
  const soc = avgStat(tribe, "social");

  let base = phy * 0.5 + str * 0.5;
  if (roundChallenge.includes("Physical") || roundChallenge.includes("Endurance")) {
    base = phy * 0.8 + str * 0.2;
  } else if (roundChallenge.includes("Puzzle") || roundChallenge.includes("Strategy")) {
    base = str * 0.8 + phy * 0.2;
  } else if (roundChallenge.includes("Social") || roundChallenge.includes("Memory")) {
    base = str * 0.5 + soc * 0.5;
  }
  // Normalize roughly to 0..5 scale with small random variance
  return Math.max(0.5, Math.min(4.9, (base / 10) * 4.2 + (Math.random() * 1.1 - 0.35)));
}

export default function ChallengeMinigameModal({
  isOpen,
  onClose,
  day,
  roundChallenge,
  roundMode,
  tribes,
  threeTribeImmunityMode,
  isMerged = false,
  onConfirmResult,
}: ChallengeMinigameModalProps) {
  const activeTribes = useMemo(
    () => tribes.filter((t) => t.members.length > 0),
    [tribes]
  );

  const [stageQueue, setStageQueue] = useState<MinigameId[]>(["torch-sequence"]);
  const [stageIndex, setStageIndex] = useState(0);
  const [revealedLabel, setRevealedLabel] = useState<string | undefined>(undefined);
  const [stagePoints, setStagePoints] = useState<Record<string | number, number>>({});

  const currentMinigame: MinigameId = stageQueue[stageIndex] ?? "torch-sequence";
  const isMemoryChallenge = currentMinigame === "torch-sequence";
  const isPhysicalChallenge = currentMinigame === "tug-of-war";
  const isEnduranceChallenge = currentMinigame === "balance-beam";
  const hasPlayableMinigame = IMPLEMENTED_MINIGAME_IDS.has(currentMinigame);

  const minigameTribes: TribeSummary[] = useMemo(
    () =>
      activeTribes.map((t) => ({
        id: String(t.id),
        name: t.name,
        color: t.color,
        avgPhy: avgStat(t, "physical"),
        avgSoc: avgStat(t, "social"),
        avgStr: avgStat(t, "strategy"),
      })),
    [activeTribes]
  );

  const [selectedTribeId, setSelectedTribeId] = useState<string | number>(() =>
    activeTribes[0]?.id ?? 0
  );

  // Minigame state
  const [phase, setPhase] = useState<"ready" | "showing" | "input" | "results">("ready");
  const [currentRound, setCurrentRound] = useState(1);
  const [clearedRounds, setClearedRounds] = useState(0);
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [litTorch, setLitTorch] = useState<number | null>(null);
  const [failedTorch, setFailedTorch] = useState<number | null>(null);
  const [rankings, setRankings] = useState<RankedTribe[]>([]);

  // Physical (Tug-of-War) state
  const [tugProgress, setTugProgress] = useState<Record<string | number, number>>({});
  const [tugActive, setTugActive] = useState(false);

  // Endurance (Balance Beam) state
  const [beamPos, setBeamPos] = useState(50);
  const [beamTimeLeft, setBeamTimeLeft] = useState(20);
  const [beamActive, setBeamActive] = useState(false);
  const [beamWind, setBeamWind] = useState(0);
  const beamInputRef = useRef<-1 | 0 | 1>(0);
  const beamOutOfZoneMsRef = useRef(0);
  const beamSurvivedMsRef = useRef(0);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    const defaultId = activeTribes[0]?.id ?? 0;
    setSelectedTribeId(defaultId);
    setCurrentRound(1);
    setClearedRounds(0);
    setSequence([]);
    setPlayerIndex(0);
    setLitTorch(null);
    setFailedTorch(null);

    const { queue, revealedLabel: label } = resolveChallengeQueue(roundChallenge);
    setStageQueue(queue);
    setStageIndex(0);
    setRevealedLabel(label);
    const initPoints: Record<string | number, number> = {};
    activeTribes.forEach((t) => {
      initPoints[t.id] = 0;
    });
    setStagePoints(initPoints);

    setRankings([]);
    setPhase("ready");
    setTugActive(false);
    setBeamActive(false);
    setBeamPos(50);
    setBeamTimeLeft(20);
    setBeamWind(0);
    const initProg: Record<string | number, number> = {};
    activeTribes.forEach((t) => {
      initProg[t.id] = 0;
    });
    setTugProgress(initProg);

    return () => clearTimers();
  }, [isOpen, roundChallenge, activeTribes]);

  const selectedTribe =
    activeTribes.find((t) => t.id === selectedTribeId) ?? activeTribes[0];

  const selectedAvgStr = selectedTribe ? avgStat(selectedTribe, "strategy") : 5;
  const selectedAvgPhy = selectedTribe ? avgStat(selectedTribe, "physical") : 5;
  const selectedAvgSoc = selectedTribe ? avgStat(selectedTribe, "social") : 5;

  // Higher Avg STR slows down flash playback slightly for easier memorization
  const flashMs = Math.round(420 + selectedAvgStr * 35);
  const gapMs = Math.round(180 + selectedAvgStr * 15);

  // Physical: Higher Avg PHY increases progress per click/tap
  const tugPullAmount = Number((2.8 + selectedAvgPhy * 0.28).toFixed(2));

  // Endurance: Higher Avg PHY + Avg SOC widens the safe zone
  const beamSafeHalf = Math.min(
    28,
    Number((12 + ((selectedAvgPhy + selectedAvgSoc) / 2) * 1.1).toFixed(1))
  );

  const handleRankedIdsFinish = (rankedTribeIds: string[]) => {
    const computed: RankedTribe[] = rankedTribeIds
      .map((id, idx) => {
        const tribe = activeTribes.find((t) => String(t.id) === id);
        if (!tribe) return null;
        return {
          tribe,
          score: activeTribes.length - idx,
          isPlayer: tribe.id === selectedTribe?.id,
        };
      })
      .filter((x): x is RankedTribe => Boolean(x));
    handleStageComplete(computed);
  };

  const handleStageComplete = (stageRankings: RankedTribe[]) => {
    const nextPoints = { ...stagePoints };
    stageRankings.forEach((entry, idx) => {
      nextPoints[entry.tribe.id] =
        (nextPoints[entry.tribe.id] ?? 0) + (activeTribes.length - idx);
    });
    setStagePoints(nextPoints);

    if (stageIndex + 1 < stageQueue.length) {
      setStageIndex((i) => i + 1);
      setPhase("ready");
      setCurrentRound(1);
      setClearedRounds(0);
      setTugActive(false);
      setBeamActive(false);
      setBeamPos(50);
      setBeamTimeLeft(20);
      const resetProg: Record<string | number, number> = {};
      activeTribes.forEach((t) => {
        resetProg[t.id] = 0;
      });
      setTugProgress(resetProg);
    } else {
      const finalRankings: RankedTribe[] = activeTribes
        .map((t) => ({
          tribe: t,
          score: nextPoints[t.id] ?? 0,
          isPlayer: t.id === selectedTribe?.id,
        }))
        .sort((a, b) => b.score - a.score);
      setRankings(finalRankings);
      setPhase("results");
    }
  };

  const finalizeRankings = (playerScoreValue: number) => {
    const playerScore = playerScoreValue + Math.random() * 0.15;
    const computed: RankedTribe[] = activeTribes
      .map((t) => ({
        tribe: t,
        score:
          t.id === selectedTribe?.id
            ? playerScore
            : simulateTribeScore(t, currentMinigame),
        isPlayer: t.id === selectedTribe?.id,
      }))
      .sort((a, b) => b.score - a.score);
    handleStageComplete(computed);
  };

  const finishTugRace = (finalProgress: Record<string | number, number>) => {
    setTugActive(false);
    const computed: RankedTribe[] = activeTribes
      .map((t) => ({
        tribe: t,
        score: finalProgress[t.id] ?? 0,
        isPlayer: t.id === selectedTribe?.id,
      }))
      .sort((a, b) => b.score - a.score);
    handleStageComplete(computed);
  };

  const handleTugPull = () => {
    if (!tugActive || !selectedTribe) return;
    setTugProgress((prev) => {
      const nextVal = Math.min(100, (prev[selectedTribe.id] ?? 0) + tugPullAmount);
      const updated = { ...prev, [selectedTribe.id]: nextVal };
      if (nextVal >= 100) {
        window.setTimeout(() => finishTugRace(updated), 50);
      }
      return updated;
    });
  };

  // Physical (Tug-of-War) rival loop + Spacebar listener
  useEffect(() => {
    if (!tugActive) return;
    const interval = window.setInterval(() => {
      setTugProgress((prev) => {
        let someoneWon = false;
        const updated = { ...prev };
        for (const t of activeTribes) {
          if (t.id === selectedTribe?.id) continue;
          const phy = avgStat(t, "physical");
          const step = (0.85 + phy * 0.13) * (0.7 + Math.random() * 0.6);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) someoneWon = true;
        }
        if (someoneWon) {
          window.setTimeout(() => finishTugRace(updated), 50);
        }
        return updated;
      });
    }, 90);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleTugPull();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [tugActive, activeTribes, selectedTribe, tugPullAmount]);

  // Endurance (Balance Beam) loop + keyboard listener
  useEffect(() => {
    if (!beamActive) return;
    beamOutOfZoneMsRef.current = 0;
    beamSurvivedMsRef.current = 0;
    let currentPos = 50;
    let currentWind = (Math.random() > 0.5 ? 1 : -1) * 1.1;
    setBeamWind(currentWind);

    const windInterval = window.setInterval(() => {
      currentWind = (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 0.9);
      setBeamWind(currentWind);
    }, 1600);

    const tickInterval = window.setInterval(() => {
      beamSurvivedMsRef.current += 50;
      const remainingSec = Math.max(
        0,
        Number(((20000 - beamSurvivedMsRef.current) / 1000).toFixed(1))
      );
      setBeamTimeLeft(remainingSec);

      currentPos = Math.max(
        2,
        Math.min(98, currentPos + currentWind * 0.6 + beamInputRef.current * 1.45)
      );
      setBeamPos(currentPos);

      if (Math.abs(currentPos - 50) > beamSafeHalf) {
        beamOutOfZoneMsRef.current += 50;
      } else {
        beamOutOfZoneMsRef.current = Math.max(0, beamOutOfZoneMsRef.current - 25);
      }

      if (
        beamOutOfZoneMsRef.current >= 1200 ||
        beamSurvivedMsRef.current >= 20000
      ) {
        setBeamActive(false);
        const score = (beamSurvivedMsRef.current / 20000) * 5;
        finalizeRankings(score);
      }
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        beamInputRef.current = -1;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        beamInputRef.current = 1;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.code === "ArrowLeft" ||
        e.code === "KeyA" ||
        e.code === "ArrowRight" ||
        e.code === "KeyD"
      ) {
        beamInputRef.current = 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.clearInterval(windInterval);
      window.clearInterval(tickInterval);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      beamInputRef.current = 0;
    };
  }, [beamActive, beamSafeHalf]);

  const playSequence = (seq: number[]) => {
    clearTimers();
    setPhase("showing");
    setPlayerIndex(0);
    setLitTorch(null);
    setFailedTorch(null);

    let elapsed = 300;
    seq.forEach((torchIdx) => {
      const onTimer = window.setTimeout(() => {
        setLitTorch(torchIdx);
      }, elapsed);
      const offTimer = window.setTimeout(() => {
        setLitTorch(null);
      }, elapsed + flashMs);
      timersRef.current.push(onTimer, offTimer);
      elapsed += flashMs + gapMs;
    });

    const doneTimer = window.setTimeout(() => {
      setLitTorch(null);
      setPhase("input");
    }, elapsed + 80);
    timersRef.current.push(doneTimer);
  };

  const startRound = (roundNum: number) => {
    const seqLen = roundNum + 1; // Round 1 = 2 torches, Round 5 = 6 torches
    const nextSeq = Array.from({ length: seqLen }, () =>
      Math.floor(Math.random() * TORCH_COUNT)
    );
    setCurrentRound(roundNum);
    setSequence(nextSeq);
    playSequence(nextSeq);
  };

  const handleTorchClick = (idx: number) => {
    if (phase !== "input") return;

    setLitTorch(idx);
    const offTimer = window.setTimeout(() => setLitTorch(null), 200);
    timersRef.current.push(offTimer);

    if (idx === sequence[playerIndex]) {
      const nextIdx = playerIndex + 1;
      if (nextIdx >= sequence.length) {
        const newCleared = currentRound;
        setClearedRounds(newCleared);
        if (currentRound >= MAX_ROUNDS) {
          const winTimer = window.setTimeout(() => {
            finalizeRankings(newCleared);
          }, 350);
          timersRef.current.push(winTimer);
        } else {
          const nextTimer = window.setTimeout(() => {
            startRound(currentRound + 1);
          }, 550);
          timersRef.current.push(nextTimer);
        }
      } else {
        setPlayerIndex(nextIdx);
      }
    } else {
      setFailedTorch(idx);
      const loseTimer = window.setTimeout(() => {
        finalizeRankings(clearedRounds);
      }, 650);
      timersRef.current.push(loseTimer);
    }
  };

  const handleConfirm = () => {
    if (rankings.length === 0) return;
    const first = rankings[0]?.tribe;
    const second = rankings[1]?.tribe;
    const third = rankings[2]?.tribe;

    let overrideValue = String(first.id);
    if (
      activeTribes.length === 3 &&
      roundMode === "immunity" &&
      threeTribeImmunityMode === "two-win" &&
      second
    ) {
      overrideValue = `${first.id}::${second.id}`;
    }

    const gameNames = stageQueue
      .map((id) => MINIGAME_NAMES[id] ?? id)
      .join(" + ");
    const summaryLog = `ðŸŽ® Day ${day} (${gameNames}): ${first.name} won ${gameNames}${
      second ? `, ${second.name} 2nd` : ""
    }${third ? `, ${third.name} 3rd` : ""}.`;

    onConfirmResult(overrideValue, summaryLog);
  };

  if (!isOpen) return null;

  const getRankBadge = (rankIndex: number) => {
    if (activeTribes.length === 3 && roundMode === "immunity") {
      if (threeTribeImmunityMode === "two-win") {
        return rankIndex < 2
          ? { text: "SAFE (Immunity)", cls: "bg-[#4B724D]/35 text-[#8fb891] border-[#4B724D]/50" }
          : { text: "TRIBAL COUNCIL", cls: "bg-[#C84B22]/25 text-[#f29b7e] border-[#C84B22]/50" };
      }
      if (threeTribeImmunityMode === "one-win-separate") {
        return rankIndex === 0
          ? { text: "SAFE (Immunity)", cls: "bg-[#4B724D]/35 text-[#8fb891] border-[#4B724D]/50" }
          : { text: "TRIBAL COUNCIL (2 Tribals)", cls: "bg-[#C84B22]/25 text-[#f29b7e] border-[#C84B22]/50" };
      }
      return rankIndex === 0
        ? { text: "SAFE (Immunity)", cls: "bg-[#4B724D]/35 text-[#8fb891] border-[#4B724D]/50" }
        : { text: "JOINT TRIBAL", cls: "bg-[#C84B22]/25 text-[#f29b7e] border-[#C84B22]/50" };
    }
    return rankIndex === 0
      ? { text: roundMode === "reward" ? "REWARD WINNER" : "IMMUNITY WINNER", cls: "bg-[#D49B2A]/25 text-[#D49B2A] border-[#D49B2A]/50" }
      : { text: roundMode === "reward" ? "RUNNER-UP" : "TRIBAL COUNCIL", cls: "bg-[#C84B22]/20 text-[#f29b7e] border-[#C84B22]/40" };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="torch-glass w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#4B724D]/45 bg-[#0c120d]/95 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#4B724D]/30 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#D49B2A]" />
              <h3 className="text-base font-bold text-[#f2efe9]">
                Challenge Minigame
              </h3>
              {stageQueue.length > 1 && phase !== "results" && (
                <span className="rounded-full border border-[#8fb891]/40 bg-[#4B724D]/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8fb891]">
                  Stage {stageIndex + 1} of {stageQueue.length}
                </span>
              )}
              {!hasPlayableMinigame && phase !== "results" && (
                <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D49B2A]">
                  Playable minigame coming soon
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#a7b5a6]">
              Day {day} Â· {revealedLabel ?? roundChallenge} Â·{" "}
              {roundMode === "reward" ? "Reward Challenge" : "Immunity Challenge"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#a7b5a6] hover:bg-[#4B724D]/20 hover:text-[#f2efe9] transition"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tribe Picker */}
        {phase !== "results" && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#a7b5a6] mb-2">
            {isMerged ? "Represent Castaway" : "Represent Tribe"}
          </p>
          <div className="flex flex-wrap gap-2">
            {activeTribes.map((t) => {
              const selected = t.id === selectedTribe?.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={
                    phase === "showing" || phase === "input" || tugActive || beamActive
                  }
                  onClick={() => setSelectedTribeId(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-[#D49B2A] bg-[#D49B2A]/15 text-[#f2efe9]"
                      : "border-[#4B724D]/35 bg-[#142214]/60 text-[#a7b5a6] hover:text-[#f2efe9]"
                  } disabled:opacity-60`}
                >
                  {isMerged ? (
                    <span className="h-8 w-8 rounded-full overflow-hidden bg-[#0c120d] border border-[#4B724D]/50 flex items-center justify-center text-xs font-bold text-[#f2efe9] shrink-0">
                      {t.members[0]?.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.members[0].image_url}
                          alt={t.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        t.name[0]?.toUpperCase()
                      )}
                    </span>
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: t.color }}
                    />
                  )}
                  <span>{t.name}</span>
                  <span className="text-[10px] text-[#8fb891]">
                    STR {avgStat(t, "strategy").toFixed(1)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        )}
        {/* Modular Minigame Components */}
        {phase !== "results" && currentMinigame === "rope-climb" && (
          <RopeClimbGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "totem-hold" && (
          <TotemHoldGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "rune-dial" && (
          <RuneDialGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "pathfinder-grid" && (
          <PathfinderGridGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "torch-sequence" && (
          <TorchSequenceGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "raft-paddle" && (
          <RaftPaddleGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "coconut-toss" && (
          <CoconutTossGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "sandbag-relay" && (
          <SandbagRelayGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "wall-sit-freeze" && (
          <WallSitFreezeGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "hanging-rope" && (
          <HangingRopeGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "candle-shield" && (
          <CandleShieldGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "idol-tangram" && (
          <IdolTangramGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "tribe-cipher" && (
          <TribeCipherGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "lockpick-combo" && (
          <LockpickComboGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "shelter-draft" && (
          <ShelterDraftGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "bridge-tolls" && (
          <BridgeTollsGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "torch-auction" && (
          <TorchAuctionGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "secret-vote-read" && (
          <SecretVoteReadGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "trust-fall" && (
          <TrustFallGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "campfire-story" && (
          <CampfireStoryGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "buff-color-flash" && (
          <BuffColorFlashGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "shell-shuffle" && (
          <ShellShuffleGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}
        {phase !== "results" && currentMinigame === "map-landmarks" && (
          <MapLandmarksGame
            tribes={minigameTribes}
            playerTribeId={String(selectedTribe?.id ?? "")}
            onFinish={handleRankedIdsFinish}
          />
        )}

        {false && isMemoryChallenge && phase !== "results" && (
          <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                <span className="font-bold text-[#f2efe9]">
                  Torch Sequence â€” Round {currentRound}/{MAX_ROUNDS}
                </span>
              </div>
              <span className="text-[11px] text-[#8fb891]">
                {phase === "ready" && "Memorize & repeat the torch order"}
                {phase === "showing" && "Watch closely..."}
                {phase === "input" &&
                  `Your turn (${playerIndex}/${sequence.length})`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: TORCH_COUNT }).map((_, idx) => {
                const isLit = litTorch === idx;
                const isFailed = failedTorch === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={phase !== "input"}
                    onClick={() => handleTorchClick(idx)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-8 transition-all ${
                      isFailed
                        ? "border-[#C84B22] bg-[#C84B22]/35 scale-95"
                        : isLit
                          ? "border-[#D49B2A] bg-[#D49B2A]/30 shadow-[0_0_20px_rgba(212,155,42,0.45)] scale-[1.03]"
                          : "border-[#4B724D]/35 bg-[#0c120d]/70 hover:border-[#8fb891]/60"
                    } disabled:cursor-default`}
                  >
                    <Flame
                      className={`h-10 w-10 transition-colors ${
                        isFailed
                          ? "text-[#f29b7e]"
                          : isLit
                            ? "text-[#D49B2A]"
                            : "text-[#4B724D]"
                      }`}
                    />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
                      Torch {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#a7b5a6]">
                Tribe Avg STR ({selectedAvgStr.toFixed(1)}) slows playback by{" "}
                <span className="text-[#D49B2A] font-semibold">
                  +{Math.round(selectedAvgStr * 35)}ms
                </span>
              </span>
              {phase === "ready" && (
                <button
                  type="button"
                  onClick={() => startRound(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Light the Torches
                </button>
              )}
            </div>
          </div>
        )}

        {/* Physical (Tug-of-War) Minigame */}
        {isPhysicalChallenge && phase !== "results" && (
          <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                <span className="font-bold text-[#f2efe9]">
                  Tug-of-War â€” Race to 100%
                </span>
              </div>
              <span className="text-[11px] text-[#8fb891]">
                {tugActive ? "Tap Spacebar or click PULL!" : "Ready to pull"}
              </span>
            </div>

            <div className="space-y-3">
              {activeTribes.map((t) => {
                const prog = Math.round(tugProgress[t.id] ?? 0);
                const isPlayer = t.id === selectedTribe?.id;
                return (
                  <div key={t.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#f2efe9]">
                        {t.name}{" "}
                        {isPlayer && (
                          <span className="text-[10px] text-[#D49B2A]">(YOU)</span>
                        )}
                      </span>
                      <span className="text-[11px] text-[#a7b5a6]">{prog}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[#0c120d] border border-[#4B724D]/30">
                      <div
                        className="h-full rounded-full transition-all duration-100"
                        style={{
                          width: `${prog}%`,
                          backgroundColor: t.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#a7b5a6]">
                Tribe Avg PHY ({selectedAvgPhy.toFixed(1)}) â†’{" "}
                <span className="text-[#D49B2A] font-semibold">
                  +{tugPullAmount}%
                </span>{" "}
                per pull
              </span>
              {!tugActive ? (
                <button
                  type="button"
                  onClick={() => setTugActive(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
                >
                  Start Tug-of-War
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleTugPull}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wider text-[#0c120d] shadow-lg active:scale-95 transition"
                >
                  PULL! (Space)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Endurance (Balance Beam) Minigame */}
        {isEnduranceChallenge && phase !== "results" && (
          <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                <span className="font-bold text-[#f2efe9]">
                  Balance Beam â€” Hold 20s
                </span>
              </div>
              <span className="text-xs font-bold text-[#D49B2A]">
                {beamTimeLeft.toFixed(1)}s left
              </span>
            </div>

            <div
              className={
                isMerged
                  ? "grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto pr-1"
                  : "space-y-2 max-h-[42vh] overflow-y-auto pr-1"
              }
            >
              <div className="relative h-8 w-full overflow-hidden rounded-xl border border-[#4B724D]/40 bg-[#0c120d]">
                {/* Safe Zone */}
                <div
                  className="absolute top-0 bottom-0 bg-[#4B724D]/35 border-x border-[#8fb891]/60"
                  style={{
                    left: `${50 - beamSafeHalf}%`,
                    width: `${beamSafeHalf * 2}%`,
                  }}
                />
                {/* Moving Marker */}
                <div
                  className={`absolute top-1 bottom-1 w-2.5 -ml-1.5 rounded-full transition-colors ${
                    Math.abs(beamPos - 50) <= beamSafeHalf
                      ? "bg-[#D49B2A] shadow-[0_0_12px_rgba(212,155,42,0.8)]"
                      : "bg-[#C84B22] shadow-[0_0_12px_rgba(200,75,34,0.8)]"
                  }`}
                  style={{ left: `${beamPos}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#a7b5a6]">
                <span>
                  Wind:{" "}
                  <span className="text-[#f2efe9] font-semibold">
                    {beamWind > 0.1
                      ? "Blowing Right â†’"
                      : beamWind < -0.1
                        ? "â† Blowing Left"
                        : "Calm"}
                  </span>
                </span>
                <span>Use A/D or â†/â†’ keys</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#a7b5a6]">
                Avg PHY+SOC ({((selectedAvgPhy + selectedAvgSoc) / 2).toFixed(1)}) â†’{" "}
                <span className="text-[#8fb891] font-semibold">
                  Â±{beamSafeHalf}%
                </span>{" "}
                safe zone
              </span>
              {!beamActive ? (
                <button
                  type="button"
                  onClick={() => setBeamActive(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
                >
                  Step Onto Beam
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onMouseDown={() => (beamInputRef.current = -1)}
                    onMouseUp={() => (beamInputRef.current = 0)}
                    onMouseLeave={() => (beamInputRef.current = 0)}
                    onTouchStart={() => (beamInputRef.current = -1)}
                    onTouchEnd={() => (beamInputRef.current = 0)}
                    className="rounded-xl border border-[#4B724D]/50 bg-[#142214] px-4 py-2 text-xs font-bold text-[#f2efe9] active:bg-[#4B724D]/40"
                  >
                    â† Lean Left
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => (beamInputRef.current = 1)}
                    onMouseUp={() => (beamInputRef.current = 0)}
                    onMouseLeave={() => (beamInputRef.current = 0)}
                    onTouchStart={() => (beamInputRef.current = 1)}
                    onTouchEnd={() => (beamInputRef.current = 0)}
                    className="rounded-xl border border-[#4B724D]/50 bg-[#142214] px-4 py-2 text-xs font-bold text-[#f2efe9] active:bg-[#4B724D]/40"
                  >
                    Lean Right â†’
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Fallback for unimplemented minigame stages */}
        {!hasPlayableMinigame && phase !== "results" && (
          <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
                <span className="font-bold uppercase tracking-wider text-[#f2efe9]">
                  {currentMinigame} Stage
                </span>
              </div>
              <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D49B2A]">
                Playable minigame coming soon
              </span>
            </div>
            <p className="text-xs text-[#a7b5a6]">
              This stage will be auto-simulated using each tribe&apos;s average stats.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const simulated: RankedTribe[] = activeTribes
                    .map((t) => ({
                      tribe: t,
                      score: simulateTribeScore(t, currentMinigame),
                      isPlayer: t.id === selectedTribe?.id,
                    }))
                    .sort((a, b) => b.score - a.score);
                  handleStageComplete(simulated);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
              >
                {stageIndex + 1 < stageQueue.length
                  ? "Simulate Stage & Continue"
                  : "Simulate Stage & View Standings"}
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        {phase === "results" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D49B2A]">
                <Trophy className="h-4 w-4" />
                <span>Final Standings</span>
              </div>
              {isMemoryChallenge && (
                <span className="text-xs text-[#8fb891]">
                  Cleared {clearedRounds}/{MAX_ROUNDS} rounds
                </span>
              )}
            </div>

            <div
              className={
                isMerged
                  ? "grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[55vh] overflow-y-auto pr-1"
                  : "space-y-2 max-h-[42vh] overflow-y-auto pr-1"
              }
            >
              {rankings.map((entry, idx) => {
                const badge = getRankBadge(idx);
                return (
                  <div
                    key={entry.tribe.id}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                      entry.isPlayer
                        ? "border-[#D49B2A]/60 bg-[#D49B2A]/10"
                        : "border-[#4B724D]/30 bg-[#142214]/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[#a7b5a6] w-6">
                        #{idx + 1}
                      </span>
                      {isMerged ? (
                        <span className="h-8 w-8 rounded-full overflow-hidden bg-[#0c120d] border border-[#4B724D]/50 flex items-center justify-center text-xs font-bold text-[#f2efe9] shrink-0">
                          {entry.tribe.members[0]?.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={entry.tribe.members[0].image_url}
                              alt={entry.tribe.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            entry.tribe.name[0]?.toUpperCase()
                          )}
                        </span>
                      ) : (
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: entry.tribe.color }}
                        />
                      )}
                      <span className="text-xs font-bold text-[#f2efe9]">
                        {entry.tribe.name}
                      </span>
                      {entry.isPlayer && (
                        <span className="rounded bg-[#D49B2A]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
                          YOU
                        </span>
                      )}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#4B724D]/30 pt-3">
          {hasPlayableMinigame && phase === "results" && (
            <button
              type="button"
              onClick={() => {
                setClearedRounds(0);
                setCurrentRound(1);
                setTugActive(false);
                setBeamActive(false);
                setBeamPos(50);
                setBeamTimeLeft(20);
                const resetProg: Record<string | number, number> = {};
                activeTribes.forEach((t) => {
                  resetProg[t.id] = 0;
                });
                setTugProgress(resetProg);
                setPhase("ready");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 px-3 py-2 text-xs font-semibold text-[#a7b5a6] hover:text-[#f2efe9] transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          )}
          {phase === "results" && (
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm Result &amp; Continue
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
