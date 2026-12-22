"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, HeartHandshake, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const PAIRS = [
  { a: "Ally A", b: "Ally B", type: "ally" as const },
  { a: "Rival X", b: "Rival Y", type: "rival" as const },
  { a: "Close Duo 1", b: "Close Duo 2", type: "ally" as const },
];

export default function TrustFallGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgSoc = playerTribe?.avgSoc ?? 5;
  const mismatchPenalty = avgSoc >= 6.5 ? 1 : 2;

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [roundIdx, setRoundIdx] = useState(0);
  const [morale, setMorale] = useState(5);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const decide = (action: "pair" | "separate") => {
    if (phase !== "playing") return;
    const cur = PAIRS[roundIdx];
    const good =
      (cur.type === "ally" && action === "pair") ||
      (cur.type === "rival" && action === "separate");
    const nextMorale = morale + (good ? 3 : -mismatchPenalty);
    setMorale(nextMorale);

    if (roundIdx + 1 >= PAIRS.length) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextMorale
                  : 5 + Math.floor(t.avgSoc * 0.6) + Math.random() * 3,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 250)
      );
    } else {
      setRoundIdx((i) => i + 1);
    }
  };

  const startCountdown = () => {
    clearTimers();
    finishedRef.current = false;
    setPhase("countdown");
    setCountdown(3);
    timersRef.current.push(
      window.setTimeout(() => setCountdown(2), 650),
      window.setTimeout(() => setCountdown(1), 1300),
      window.setTimeout(() => setPhase("playing"), 1950)
    );
  };

  const cur = PAIRS[roundIdx];

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Trust Fall — Pair {roundIdx + 1}/3 (Morale: {morale})
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          Mismatch Penalty: -{mismatchPenalty} (Avg SOC {avgSoc.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : phase === "playing" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-3 rounded-xl border border-[#4B724D]/30 bg-[#0c120d] py-3 text-xs font-bold text-[#f2efe9]">
            <span>{cur.a}</span>
            <HeartHandshake className="h-4 w-4 text-[#D49B2A]" />
            <span>{cur.b}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => decide("pair")}
              className="rounded-xl border border-[#4B724D]/50 bg-[#142214] py-2.5 text-xs font-bold text-[#8fb891] hover:border-[#D49B2A]"
            >
              Pair Together
            </button>
            <button
              type="button"
              onClick={() => decide("separate")}
              className="rounded-xl border border-[#C84B22]/40 bg-[#142214] py-2.5 text-xs font-bold text-[#f29b7e] hover:border-[#D49B2A]"
            >
              Keep Separate
            </button>
          </div>
        </div>
      ) : null}

      {phase === "ready" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Trust Fall
          </button>
        </div>
      )}
    </div>
  );
}
