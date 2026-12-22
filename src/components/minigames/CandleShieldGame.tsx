"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

type GustDir = "left" | "up" | "right";

export default function CandleShieldGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgSoc = playerTribe?.avgSoc ?? 5;
  const gustDrain = Math.max(0.45, Number((0.95 - avgSoc * 0.04).toFixed(2)));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [gust, setGust] = useState<GustDir>("left");
  const [shield, setShield] = useState<GustDir>("left");
  const [flameHp, setFlameHp] = useState(100);
  const [timeLeft, setTimeLeft] = useState(20);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    tribes.forEach((t) => (init[t.id] = 0));
    return init;
  });

  const shieldRef = useRef<GustDir>("left");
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
                  ((t.avgSoc * 0.7 + t.avgPhy * 0.3) / 10) * 4.2 +
                    (Math.random() * 1.1 - 0.35)
                )
              ),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);
    onFinish(ranked);
  };

  const setShieldDir = (dir: GustDir) => {
    shieldRef.current = dir;
    setShield(dir);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    survivedMsRef.current = 0;
    const dirs: GustDir[] = ["left", "up", "right"];
    let currentGust: GustDir = "left";

    const gustTimer = window.setInterval(() => {
      currentGust = dirs[Math.floor(Math.random() * dirs.length)];
      setGust(currentGust);
    }, 1800);

    const tick = window.setInterval(() => {
      survivedMsRef.current += 80;
      setTimeLeft(
        Math.max(0, Number(((20000 - survivedMsRef.current) / 1000).toFixed(1)))
      );

      setFlameHp((hp) => {
        const protectedNow = shieldRef.current === currentGust;
        const next = protectedNow
          ? Math.min(100, hp + 0.35)
          : Math.max(0, hp - gustDrain);
        if (next <= 0) finishGame(survivedMsRef.current);
        return next;
      });

      const pct = Math.min(100, (survivedMsRef.current / 20000) * 100);
      setProgress((prev) => {
        const next = { ...prev, [playerTribe?.id ?? ""]: pct };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const pace = (0.32 + t.avgSoc * 0.025) * (0.8 + Math.random() * 0.4);
          next[t.id] = Math.min(100, (next[t.id] ?? 0) + pace);
        }
        return next;
      });

      if (survivedMsRef.current >= 20000) {
        finishGame(20000);
      }
    }, 80);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        setShieldDir("left");
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        setShieldDir("up");
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        setShieldDir("right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(gustTimer);
      window.clearInterval(tick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, gustDrain]);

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
            Candle Shield — {timeLeft.toFixed(1)}s left
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Gust Drain: {gustDrain}/tick (Avg SOC {avgSoc.toFixed(1)})
        </span>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#4B724D]/30 bg-[#0c120d] px-4 py-3 text-xs">
        <div>
          <span className="text-[#a7b5a6]">Wind Gust: </span>
          <span className="font-bold uppercase text-[#C84B22]">{gust}</span>
        </div>
        <div>
          <span className="text-[#a7b5a6]">Flame: </span>
          <span className="font-bold text-[#D49B2A]">{Math.round(flameHp)}%</span>
        </div>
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
          Match wind direction (A/W/D or ←/↑/→)
        </span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Shield Flame
          </button>
        ) : phase === "playing" ? (
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: "left", icon: ArrowLeft, label: "Left" },
                { id: "up", icon: ArrowUp, label: "Up" },
                { id: "right", icon: ArrowRight, label: "Right" },
              ] as const
            ).map((b) => {
              const Icon = b.icon;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setShieldDir(b.id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    shield === b.id
                      ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                      : "border-[#4B724D]/40 bg-[#0c120d] text-[#a7b5a6]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {b.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
