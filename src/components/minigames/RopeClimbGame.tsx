"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function RopeClimbGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const climbStep = Number((3.2 + avgPhy * 0.32).toFixed(2));
  const bonusPct = Math.round(avgPhy * 3.2);

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [nextHand, setNextHand] = useState<"left" | "right">("left");
  const [streak, setStreak] = useState(0);
  const [shake, setShake] = useState(false);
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

  const finishRace = (finalProg: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalProg[b.id] ?? 0) - (finalProg[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const handleClimb = (hand: "left" | "right") => {
    if (phase !== "playing" || !playerTribe) return;
    if (hand !== nextHand) {
      setStreak(0);
      setShake(true);
      timersRef.current.push(window.setTimeout(() => setShake(false), 220));
      return;
    }
    setNextHand(hand === "left" ? "right" : "left");
    setStreak((s) => s + 1);
    setProgress((prev) => {
      const nextVal = Math.min(100, (prev[playerTribe.id] ?? 0) + climbStep);
      const updated = { ...prev, [playerTribe.id]: nextVal };
      if (nextVal >= 100) {
        window.setTimeout(() => finishRace(updated), 60);
      }
      return updated;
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
          const step = (0.9 + t.avgPhy * 0.14) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishRace(updated), 60);
        return updated;
      });
    }, 90);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyA" || e.code === "ArrowLeft") {
        e.preventDefault();
        handleClimb("left");
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        e.preventDefault();
        handleClimb("right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(interval);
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
    <div
      className={`rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4 transition-transform ${
        shake ? "translate-x-1" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Rope Climb — Alternate A / D
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Bonus: +{bonusPct}% Climb Power (Avg PHY {avgPhy.toFixed(1)})
        </span>
      </div>

      <div className="space-y-2.5">
        {tribes.map((t) => {
          const prog = Math.round(progress[t.id] ?? 0);
          const isPlayer = t.id === playerTribe?.id;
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
                  style={{ width: `${prog}%`, backgroundColor: t.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {phase === "countdown" && (
        <div className="flex items-center justify-center py-4">
          <span className="text-3xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#8fb891]">
          {streak > 2 ? `Streak: ${streak}x!` : "Alternate Left & Right hands"}
        </span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Climb
          </button>
        ) : phase === "playing" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleClimb("left")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition active:scale-95 ${
                nextHand === "left"
                  ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                  : "border-[#4B724D]/40 bg-[#0c120d] text-[#a7b5a6]"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Left (A)
            </button>
            <button
              type="button"
              onClick={() => handleClimb("right")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition active:scale-95 ${
                nextHand === "right"
                  ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                  : "border-[#4B724D]/40 bg-[#0c120d] text-[#a7b5a6]"
              }`}
            >
              Right (D) <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
