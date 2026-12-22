"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function BridgeTollsGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const previewTrap = avgStr >= 6;

  const [routes] = useState(() =>
    [0, 1, 2].map(() => [
      { label: "Ridge", delta: Math.floor(Math.random() * 5) - 1 },
      { label: "River", delta: Math.floor(Math.random() * 6) - 2 },
    ])
  );

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [rowIdx, setRowIdx] = useState(0);
  const [score, setScore] = useState(10);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const chooseRoute = (delta: number) => {
    if (phase !== "playing") return;
    const nextScore = score + delta;
    setScore(nextScore);
    if (rowIdx + 1 >= 3) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextScore
                  : 9 + Math.floor(t.avgStr * 0.5) + Math.random() * 4,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 300)
      );
    } else {
      setRowIdx((r) => r + 1);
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

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Bridge Tolls — Step {rowIdx + 1}/3 (Stamina: {score})
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {previewTrap ? "Trap Preview Active" : "Blind Crossing"} (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : phase === "playing" ? (
        <div className="grid grid-cols-2 gap-3">
          {routes[rowIdx].map((rt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => chooseRoute(rt.delta)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#4B724D]/40 bg-[#0c120d]/80 py-5 hover:border-[#D49B2A] transition"
            >
              <span className="text-sm font-bold text-[#f2efe9]">{rt.label}</span>
              <span className="text-xs text-[#8fb891]">
                {previewTrap && idx === 0
                  ? `${rt.delta >= 0 ? "+" : ""}${rt.delta} Stamina`
                  : "Unknown Toll"}
              </span>
            </button>
          ))}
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
            Cross Bridges
          </button>
        </div>
      )}
    </div>
  );
}
