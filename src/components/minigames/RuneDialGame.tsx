"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, RotateCw, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function RuneDialGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  // Higher Avg STR starts more tiles already aligned
  const preAligned = avgStr >= 7 ? 3 : avgStr >= 5 ? 2 : 1;

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [rotations, setRotations] = useState<number[]>(() => {
    const arr = Array.from({ length: 9 }, () => (Math.floor(Math.random() * 3) + 1) * 90);
    for (let i = 0; i < preAligned; i++) arr[i] = 0;
    return arr.sort(() => Math.random() - 0.5);
  });
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    tribes.forEach((t) => (init[t.id] = 0));
    return init;
  });

  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const finishPuzzle = (finalProg: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalProg[b.id] ?? 0) - (finalProg[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const handleTileClick = (idx: number) => {
    if (phase !== "playing" || !playerTribe) return;
    setRotations((prev) => {
      const next = [...prev];
      next[idx] = (next[idx] + 90) % 360;
      const alignedCount = next.filter((r) => r === 0).length;
      const pct = Math.round((alignedCount / 9) * 100);
      setProgress((p) => {
        const updated = { ...p, [playerTribe.id]: pct };
        if (alignedCount === 9) {
          window.setTimeout(() => finishPuzzle(updated), 250);
        }
        return updated;
      });
      return next;
    });
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const step = (0.7 + t.avgStr * 0.14) * (0.7 + Math.random() * 0.6);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishPuzzle(updated), 100);
        return updated;
      });
    }, 150);
    return () => window.clearInterval(interval);
  }, [phase, tribes, playerTribe]);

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
            Rune Dial — Align All 9 Stones Upright
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Bonus: {preAligned} Pre-Aligned (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
          {rotations.map((deg, idx) => {
            const isAligned = deg === 0;
            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== "playing"}
                onClick={() => handleTileClick(idx)}
                className={`flex flex-col items-center justify-center rounded-xl border py-4 transition-all ${
                  isAligned
                    ? "border-[#8fb891] bg-[#4B724D]/30 shadow-[0_0_12px_rgba(143,184,145,0.3)]"
                    : "border-[#4B724D]/40 bg-[#0c120d]/80 hover:border-[#D49B2A]/60"
                } disabled:cursor-default`}
              >
                <div
                  className="transition-transform duration-200"
                  style={{ transform: `rotate(${deg}deg)` }}
                >
                  <Flame
                    className={`h-7 w-7 ${
                      isAligned ? "text-[#D49B2A]" : "text-[#a7b5a6]"
                    }`}
                  />
                </div>
                <RotateCw className="h-3 w-3 mt-1 text-[#a7b5a6]/60" />
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-1.5">
        {tribes.map((t) => (
          <div key={t.id} className="flex items-center gap-2 text-[11px]">
            <span className="w-24 truncate text-[#a7b5a6]">{t.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0c120d]">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.round(progress[t.id] ?? 0)}%`,
                  backgroundColor: t.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {phase === "ready" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Puzzle
          </button>
        </div>
      )}
    </div>
  );
}
