"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function WallSitFreezeGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const creepRate = Math.max(0.18, Number((0.42 - avgPhy * 0.02).toFixed(3)));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [wallInset, setWallInset] = useState(8);
  const [cursorX, setCursorX] = useState(50);
  const [timeLeft, setTimeLeft] = useState(20);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    tribes.forEach((t) => (init[t.id] = 0));
    return init;
  });

  const survivedMsRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const finishGame = (survivedMs: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const playerScore = (survivedMs / 20000) * 5 + Math.random() * 0.15;
    const ranked = [...tribes]
      .map((t) => ({
        id: t.id,
        score:
          t.id === playerTribe?.id
            ? playerScore
            : Math.max(
                0.5,
                Math.min(
                  4.9,
                  ((t.avgPhy * 0.7 + t.avgSoc * 0.3) / 10) * 4.2 +
                    (Math.random() * 1.1 - 0.35)
                )
              ),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);
    onFinish(ranked);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    survivedMsRef.current = 0;
    let inset = 8;

    const tick = window.setInterval(() => {
      survivedMsRef.current += 80;
      inset = Math.min(44, inset + creepRate);
      setWallInset(inset);
      setTimeLeft(
        Math.max(0, Number(((20000 - survivedMsRef.current) / 1000).toFixed(1)))
      );

      const pct = Math.min(100, (survivedMsRef.current / 20000) * 100);
      setProgress((prev) => {
        const next = { ...prev, [playerTribe?.id ?? ""]: pct };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const pace = (0.32 + t.avgPhy * 0.025) * (0.8 + Math.random() * 0.4);
          next[t.id] = Math.min(100, (next[t.id] ?? 0) + pace);
        }
        return next;
      });

      if (cursorX <= inset || cursorX >= 100 - inset || survivedMsRef.current >= 20000) {
        finishGame(survivedMsRef.current);
      }
    }, 80);

    return () => window.clearInterval(tick);
  }, [phase, creepRate, cursorX]);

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
            Wall Sit Freeze — {timeLeft.toFixed(1)}s left
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Wall Creep: {creepRate}/tick (Avg PHY {avgPhy.toFixed(1)})
        </span>
      </div>

      <div
        className="relative h-12 w-full overflow-hidden rounded-xl border border-[#4B724D]/40 bg-[#0c120d] cursor-crosshair"
        onMouseMove={(e) => {
          if (phase !== "playing") return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          setCursorX(Math.max(0, Math.min(100, x)));
        }}
      >
        <div
          className="absolute top-0 bottom-0 left-0 bg-[#C84B22]/45 border-r-2 border-[#C84B22]"
          style={{ width: `${wallInset}%` }}
        />
        <div
          className="absolute top-0 bottom-0 right-0 bg-[#C84B22]/45 border-l-2 border-[#C84B22]"
          style={{ width: `${wallInset}%` }}
        />
        <div
          className="absolute top-2 bottom-2 w-3 -ml-1.5 rounded-full bg-[#D49B2A] shadow-[0_0_12px_rgba(212,155,42,0.85)]"
          style={{ left: `${cursorX}%` }}
        />
      </div>

      <div className="space-y-2">
        {tribes.map((t) => (
          <div key={t.id} className="flex items-center gap-2 text-[11px]">
            <span className="w-24 truncate text-[#a7b5a6]">{t.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0c120d]">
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
          Keep cursor inside the shrinking center band
        </span>
        {phase === "ready" && (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Hold Freeze
          </button>
        )}
      </div>
    </div>
  );
}
