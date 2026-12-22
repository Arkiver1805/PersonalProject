"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Shield, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function ShellShuffleGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const swapMs = Math.round(320 + avgStr * 25);

  const [phase, setPhase] = useState<"ready" | "countdown" | "shuffling" | "pick">("ready");
  const [countdown, setCountdown] = useState(3);
  const [roundIdx, setRoundIdx] = useState(1);
  const [idolShell, setIdolShell] = useState(1);
  const [correct, setCorrect] = useState(0);

  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const runShuffle = (nextRound: number) => {
    setRoundIdx(nextRound);
    setPhase("shuffling");
    let swaps = 0;
    const maxSwaps = 4 + nextRound * 2;
    const interval = window.setInterval(() => {
      setIdolShell(Math.floor(Math.random() * 3));
      swaps += 1;
      if (swaps >= maxSwaps) {
        window.clearInterval(interval);
        setPhase("pick");
      }
    }, swapMs);
  };

  const pickShell = (idx: number) => {
    if (phase !== "pick") return;
    const nextCorrect = correct + (idx === idolShell ? 1 : 0);
    setCorrect(nextCorrect);
    if (roundIdx >= 3) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextCorrect * 1.6 + Math.random() * 0.2
                  : (t.avgStr / 10) * 4.5 + Math.random() * 1.2,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 250)
      );
    } else {
      runShuffle(roundIdx + 1);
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
      window.setTimeout(() => runShuffle(1), 1950)
    );
  };

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Shell Shuffle — Round {roundIdx}/3
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {swapMs}ms Shuffle Speed (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              disabled={phase !== "pick"}
              onClick={() => pickShell(idx)}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-6 transition-all ${
                phase === "shuffling" && idx === idolShell
                  ? "border-[#D49B2A] bg-[#D49B2A]/25"
                  : "border-[#4B724D]/40 bg-[#0c120d]/80 hover:border-[#D49B2A]"
              }`}
            >
              <Shield className="h-7 w-7 text-[#D49B2A]" />
              <span className="text-[11px] font-bold text-[#f2efe9]">
                Shell {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      {phase === "ready" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Shuffle Shells
          </button>
        </div>
      )}
    </div>
  );
}
