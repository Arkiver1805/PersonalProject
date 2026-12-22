"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function RaftPaddleGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const strokeBoost = Number((4.0 + avgPhy * 0.4).toFixed(2));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [expectedOar, setExpectedOar] = useState<"left" | "right">("left");
  const [ringPos, setRingPos] = useState(50);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<"clean" | "drag" | null>(null);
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

  const handleStroke = (oar: "left" | "right") => {
    if (phase !== "playing" || !playerTribe) return;
    const inSync = Math.abs(ringPos - 50) <= 24 && oar === expectedOar;
    if (inSync) {
      setExpectedOar(oar === "left" ? "right" : "left");
      setStreak((s) => s + 1);
      setFeedback("clean");
      timersRef.current.push(window.setTimeout(() => setFeedback(null), 180));
      setProgress((prev) => {
        const nextVal = Math.min(100, (prev[playerTribe.id] ?? 0) + strokeBoost);
        const updated = { ...prev, [playerTribe.id]: nextVal };
        if (nextVal >= 100) window.setTimeout(() => finishRace(updated), 60);
        return updated;
      });
    } else {
      setStreak(0);
      setFeedback("drag");
      timersRef.current.push(window.setTimeout(() => setFeedback(null), 220));
    }
  };

  useEffect(() => {
    if (phase !== "playing") return;
    let t = 0;
    const pulse = window.setInterval(() => {
      t += 0.16;
      setRingPos(50 + Math.sin(t) * 42);
    }, 45);

    const rivals = window.setInterval(() => {
      setProgress((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const tr of tribes) {
          if (tr.id === playerTribe?.id) continue;
          const step = (0.85 + tr.avgPhy * 0.14) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[tr.id] ?? 0) + step);
          updated[tr.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishRace(updated), 60);
        return updated;
      });
    }, 100);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        handleStroke("left");
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        handleStroke("right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(pulse);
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
            Raft Paddle — Sync Rhythm
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Bonus: +{strokeBoost}% Stroke (Avg PHY {avgPhy.toFixed(1)})
        </span>
      </div>

      <div className="relative h-7 w-full overflow-hidden rounded-xl border border-[#4B724D]/40 bg-[#0c120d]">
        <div
          className="absolute top-0 bottom-0 bg-[#4B724D]/35 border-x border-[#8fb891]/60"
          style={{ left: "26%", width: "48%" }}
        />
        <div
          className={`absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full transition-colors ${
            feedback === "drag"
              ? "bg-[#C84B22]"
              : Math.abs(ringPos - 50) <= 24
                ? "bg-[#D49B2A] shadow-[0_0_10px_rgba(212,155,42,0.8)]"
                : "bg-[#a7b5a6]"
          }`}
          style={{ left: `${ringPos}%` }}
        />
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
          {streak > 1 ? `Sync Streak: ${streak}x` : "Stroke in the green zone"}
        </span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Launch Raft
          </button>
        ) : phase === "playing" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStroke("left")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition active:scale-95 ${
                expectedOar === "left"
                  ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                  : "border-[#4B724D]/40 bg-[#0c120d] text-[#a7b5a6]"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Left Oar
            </button>
            <button
              type="button"
              onClick={() => handleStroke("right")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition active:scale-95 ${
                expectedOar === "right"
                  ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                  : "border-[#4B724D]/40 bg-[#0c120d] text-[#a7b5a6]"
              }`}
            >
              Right Oar <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
