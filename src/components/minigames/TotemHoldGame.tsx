"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function TotemHoldGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const avgSoc = playerTribe?.avgSoc ?? 5;
  const safeHalf = Math.min(28, Number((12 + ((avgPhy + avgSoc) / 2) * 1.1).toFixed(1)));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [pos, setPos] = useState(50);
  const [timeLeft, setTimeLeft] = useState(20);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    tribes.forEach((t) => (init[t.id] = 0));
    return init;
  });

  const inputRef = useRef<-1 | 0 | 1>(0);
  const outMsRef = useRef(0);
  const survivedMsRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const finishHold = (survivedMs: number) => {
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
    outMsRef.current = 0;
    survivedMsRef.current = 0;
    let curPos = 50;
    let wobble = (Math.random() > 0.5 ? 1 : -1) * 1.1;

    const wobbleTimer = window.setInterval(() => {
      wobble = (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 0.9);
    }, 1500);

    const tick = window.setInterval(() => {
      survivedMsRef.current += 50;
      const pct = Math.min(100, (survivedMsRef.current / 20000) * 100);
      setTimeLeft(Math.max(0, Number(((20000 - survivedMsRef.current) / 1000).toFixed(1))));

      curPos = Math.max(2, Math.min(98, curPos + wobble * 0.65 + inputRef.current * 1.5));
      setPos(curPos);

      if (Math.abs(curPos - 50) > safeHalf) {
        outMsRef.current += 50;
      } else {
        outMsRef.current = Math.max(0, outMsRef.current - 25);
      }

      setProgress((prev) => {
        const next = { ...prev, [playerTribe?.id ?? ""]: pct };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const pace = (0.2 + (t.avgPhy + t.avgSoc) * 0.015) * (0.8 + Math.random() * 0.4);
          next[t.id] = Math.min(100, (next[t.id] ?? 0) + pace);
        }
        return next;
      });

      if (outMsRef.current >= 1200 || survivedMsRef.current >= 20000) {
        finishHold(survivedMsRef.current);
      }
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") inputRef.current = -1;
      else if (e.code === "ArrowRight" || e.code === "KeyD") inputRef.current = 1;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.code === "ArrowLeft" ||
        e.code === "KeyA" ||
        e.code === "ArrowRight" ||
        e.code === "KeyD"
      ) {
        inputRef.current = 0;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.clearInterval(wobbleTimer);
      window.clearInterval(tick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      inputRef.current = 0;
    };
  }, [phase, safeHalf]);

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
            Totem Hold — {timeLeft.toFixed(1)}s left
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Safe Zone: ±{safeHalf}% (Avg PHY+SOC)
        </span>
      </div>

      <div className="relative h-9 w-full overflow-hidden rounded-xl border border-[#4B724D]/40 bg-[#0c120d]">
        <div
          className="absolute top-0 bottom-0 bg-[#4B724D]/35 border-x border-[#8fb891]/60"
          style={{ left: `${50 - safeHalf}%`, width: `${safeHalf * 2}%` }}
        />
        <div
          className={`absolute top-1 bottom-1 w-3 -ml-1.5 rounded-full transition-colors ${
            Math.abs(pos - 50) <= safeHalf
              ? "bg-[#D49B2A] shadow-[0_0_12px_rgba(212,155,42,0.8)]"
              : "bg-[#C84B22] shadow-[0_0_12px_rgba(200,75,34,0.8)]"
          }`}
          style={{ left: `${pos}%` }}
        />
      </div>

      <div className="space-y-2">
        {tribes.map((t) => {
          const prog = Math.round(progress[t.id] ?? 0);
          return (
            <div key={t.id} className="flex items-center gap-2 text-[11px]">
              <span className="w-24 truncate text-[#a7b5a6]">{t.name}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0c120d]">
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
        <div className="flex items-center justify-center py-2">
          <span className="text-3xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#8fb891]">Hold A/D or ←/→ keys</span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Hold Totem
          </button>
        ) : phase === "playing" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onMouseDown={() => (inputRef.current = -1)}
              onMouseUp={() => (inputRef.current = 0)}
              onMouseLeave={() => (inputRef.current = 0)}
              onTouchStart={() => (inputRef.current = -1)}
              onTouchEnd={() => (inputRef.current = 0)}
              className="rounded-xl border border-[#4B724D]/50 bg-[#142214] px-4 py-2 text-xs font-bold text-[#f2efe9] active:bg-[#4B724D]/40"
            >
              ← Tilt Left
            </button>
            <button
              type="button"
              onMouseDown={() => (inputRef.current = 1)}
              onMouseUp={() => (inputRef.current = 0)}
              onMouseLeave={() => (inputRef.current = 0)}
              onTouchStart={() => (inputRef.current = 1)}
              onTouchEnd={() => (inputRef.current = 0)}
              className="rounded-xl border border-[#4B724D]/50 bg-[#142214] px-4 py-2 text-xs font-bold text-[#f2efe9] active:bg-[#4B724D]/40"
            >
              Tilt Right →
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
