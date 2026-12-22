"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Package, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function SandbagRelayGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const maxCarry = Math.round(2 + avgPhy * 0.4);

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [fatigue, setFatigue] = useState(0);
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

  const finishRelay = (finalProg: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalProg[b.id] ?? 0) - (finalProg[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const haul = (weight: "light" | "heavy") => {
    if (phase !== "playing" || !playerTribe) return;
    const isHeavy = weight === "heavy";
    const fatigueCost = isHeavy ? 28 : 12;
    const exhausted = fatigue + fatigueCost > 100;
    const gain = exhausted
      ? 1.5
      : isHeavy
        ? 8.5 + avgPhy * 0.5
        : 4.5 + avgPhy * 0.25;

    setFatigue((f) => Math.min(100, f + fatigueCost));
    setProgress((prev) => {
      const nextVal = Math.min(100, (prev[playerTribe.id] ?? 0) + gain);
      const updated = { ...prev, [playerTribe.id]: nextVal };
      if (nextVal >= 100) window.setTimeout(() => finishRelay(updated), 80);
      return updated;
    });
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const recover = window.setInterval(() => {
      setFatigue((f) => Math.max(0, f - 4));
    }, 150);

    const rivals = window.setInterval(() => {
      setProgress((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const tr of tribes) {
          if (tr.id === playerTribe?.id) continue;
          const step = (0.9 + tr.avgPhy * 0.14) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[tr.id] ?? 0) + step);
          updated[tr.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishRelay(updated), 80);
        return updated;
      });
    }, 120);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyQ" || e.code === "ArrowLeft") {
        e.preventDefault();
        haul("light");
      } else if (e.code === "KeyE" || e.code === "ArrowRight") {
        e.preventDefault();
        haul("heavy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(recover);
      window.clearInterval(rivals);
      window.removeEventListener("keydown", onKeyDown);
    };
  });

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
            Sandbag Relay — Weight Transfer
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Capacity: {maxCarry} Bags (Avg PHY {avgPhy.toFixed(1)})
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#a7b5a6]">Fatigue Meter</span>
          <span className={fatigue > 80 ? "text-[#C84B22] font-bold" : "text-[#8fb891]"}>
            {fatigue}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0c120d] border border-[#4B724D]/30">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              fatigue > 80 ? "bg-[#C84B22]" : "bg-[#D49B2A]"
            }`}
            style={{ width: `${fatigue}%` }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {tribes.map((t) => (
          <div key={t.id} className="flex items-center gap-2 text-[11px]">
            <span className="w-24 truncate text-[#a7b5a6]">{t.name}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#0c120d]">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${Math.round(progress[t.id] ?? 0)}%`,
                  backgroundColor: t.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {phase === "countdown" && (
        <div className="flex items-center justify-center py-2">
          <span className="text-3xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#8fb891]">
          Q/← Light Trip · E/→ Heavy Haul
        </span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Relay
          </button>
        ) : phase === "playing" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => haul("light")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214] px-3.5 py-2 text-xs font-bold text-[#f2efe9] active:scale-95"
            >
              <Package className="h-3.5 w-3.5 text-[#8fb891]" />
              Light (Q)
            </button>
            <button
              type="button"
              onClick={() => haul("heavy")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-3.5 py-2 text-xs font-bold text-[#0c120d] active:scale-95"
            >
              <Package className="h-3.5 w-3.5" />
              Heavy (E)
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
