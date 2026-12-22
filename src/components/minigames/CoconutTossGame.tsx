"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles, Target } from "lucide-react";
import type { MinigameProps } from "./types";

const TARGET_SHOTS = 5;

export default function CoconutTossGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgPhy = playerTribe?.avgPhy ?? 5;
  const hitHalfWidth = Math.min(20, Number((10 + avgPhy * 0.8).toFixed(1)));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [power, setPower] = useState(0);
  const [charging, setCharging] = useState(false);
  const [basketPos, setBasketPos] = useState(55);
  const [lastShot, setLastShot] = useState<"hit" | "miss" | null>(null);
  const [shots, setShots] = useState<Record<string, number>>(() => {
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

  const finishToss = (finalShots: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalShots[b.id] ?? 0) - (finalShots[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const releaseShot = () => {
    if (phase !== "playing" || !charging || !playerTribe) return;
    setCharging(false);
    const hit = Math.abs(power - basketPos) <= hitHalfWidth;
    setLastShot(hit ? "hit" : "miss");
    timersRef.current.push(window.setTimeout(() => setLastShot(null), 350));

    if (hit) {
      setShots((prev) => {
        const nextVal = Math.min(TARGET_SHOTS, (prev[playerTribe.id] ?? 0) + 1);
        const updated = { ...prev, [playerTribe.id]: nextVal };
        if (nextVal >= TARGET_SHOTS) {
          window.setTimeout(() => finishToss(updated), 150);
        }
        return updated;
      });
    }
    setPower(0);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    let t = 0;
    const moveBasket = window.setInterval(() => {
      t += 0.08;
      setBasketPos(50 + Math.sin(t) * 32);
    }, 50);

    const rivals = window.setInterval(() => {
      setShots((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const tr of tribes) {
          if (tr.id === playerTribe?.id) continue;
          if (Math.random() < 0.08 + tr.avgPhy * 0.012) {
            const nextVal = Math.min(TARGET_SHOTS, (updated[tr.id] ?? 0) + 1);
            updated[tr.id] = nextVal;
            if (nextVal >= TARGET_SHOTS) won = true;
          }
        }
        if (won) window.setTimeout(() => finishToss(updated), 150);
        return updated;
      });
    }, 450);

    return () => {
      window.clearInterval(moveBasket);
      window.clearInterval(rivals);
    };
  }, [phase, tribes, playerTribe]);

  useEffect(() => {
    if (!charging || phase !== "playing") return;
    const chargeTimer = window.setInterval(() => {
      setPower((p) => (p >= 100 ? 0 : p + 3.5));
    }, 30);
    return () => window.clearInterval(chargeTimer);
  }, [charging, phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        setCharging(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        releaseShot();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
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
            Coconut Toss — First to {TARGET_SHOTS} Shots
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Basket Width: ±{hitHalfWidth}% (Avg PHY {avgPhy.toFixed(1)})
        </span>
      </div>

      <div className="relative h-9 w-full overflow-hidden rounded-xl border border-[#4B724D]/40 bg-[#0c120d]">
        <div
          className="absolute top-0 bottom-0 bg-[#4B724D]/35 border-x border-[#8fb891]/60 flex items-center justify-center"
          style={{
            left: `${basketPos - hitHalfWidth}%`,
            width: `${hitHalfWidth * 2}%`,
          }}
        >
          <Target className="h-4 w-4 text-[#8fb891]" />
        </div>
        <div
          className="absolute top-1 bottom-1 w-2.5 -ml-1 rounded-full bg-[#D49B2A] shadow-[0_0_10px_rgba(212,155,42,0.8)]"
          style={{ left: `${power}%` }}
        />
      </div>

      <div className="space-y-2">
        {tribes.map((t) => {
          const s = shots[t.id] ?? 0;
          return (
            <div key={t.id} className="flex items-center gap-2 text-[11px]">
              <span className="w-24 truncate text-[#a7b5a6]">{t.name}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#0c120d]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${(s / TARGET_SHOTS) * 100}%`,
                    backgroundColor: t.color,
                  }}
                />
              </div>
              <span className="w-10 text-right text-[#f2efe9]">
                {s}/{TARGET_SHOTS}
              </span>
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
        <span className="text-[11px] text-[#8fb891]">
          {lastShot === "hit"
            ? "Sunk it!"
            : lastShot === "miss"
              ? "Missed!"
              : "Hold Space or button to charge, release to toss"}
        </span>
        {phase === "ready" ? (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Toss
          </button>
        ) : phase === "playing" ? (
          <button
            type="button"
            onMouseDown={() => setCharging(true)}
            onMouseUp={releaseShot}
            onMouseLeave={() => charging && releaseShot()}
            onTouchStart={() => setCharging(true)}
            onTouchEnd={releaseShot}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0c120d] active:scale-95 transition"
          >
            {charging ? "Release!" : "Hold to Charge (Space)"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
