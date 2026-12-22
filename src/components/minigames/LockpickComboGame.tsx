"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Lock, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function LockpickComboGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const maxAttempts = avgStr >= 6.5 ? 6 : 5;

  const [secret] = useState<number[]>(() => [
    Math.floor(Math.random() * 5) + 1,
    Math.floor(Math.random() * 5) + 1,
    Math.floor(Math.random() * 5) + 1,
  ]);
  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [guess, setGuess] = useState<[number, number, number]>([1, 2, 3]);
  const [history, setHistory] = useState<
    Array<{ guess: number[]; statuses: Array<"exact" | "wrong-spot" | "miss"> }>
  >([]);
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

  const finishGame = (finalProg: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalProg[b.id] ?? 0) - (finalProg[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const submitGuess = () => {
    if (phase !== "playing" || !playerTribe) return;
    const statuses: Array<"exact" | "wrong-spot" | "miss"> = guess.map(
      (d, i) =>
        d === secret[i]
          ? "exact"
          : secret.includes(d)
            ? "wrong-spot"
            : "miss"
    );
    const nextHist = [...history, { guess: [...guess], statuses }];
    setHistory(nextHist);

    const exactCount = statuses.filter((s) => s === "exact").length;
    const pct = Math.round((exactCount / 3) * 100);
    setProgress((p) => {
      const updated = { ...p, [playerTribe.id]: pct };
      if (exactCount === 3 || nextHist.length >= maxAttempts) {
        window.setTimeout(() => finishGame(updated), 350);
      }
      return updated;
    });
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const rivals = window.setInterval(() => {
      setProgress((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const step = (0.65 + t.avgStr * 0.13) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishGame(updated), 100);
        return updated;
      });
    }, 180);
    return () => window.clearInterval(rivals);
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
            Lockpick Combo — {history.length}/{maxAttempts} Tries (Digits 1–5)
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {maxAttempts} Attempts (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : phase === "playing" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {guess.map((val, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setGuess((g) => {
                    const next = [...g] as [number, number, number];
                    next[idx] = (next[idx] % 5) + 1;
                    return next;
                  })
                }
                className="w-12 h-12 rounded-xl border border-[#4B724D]/50 bg-[#0c120d] text-base font-extrabold text-[#f2efe9] hover:border-[#D49B2A]"
              >
                {val}
              </button>
            ))}
            <button
              type="button"
              onClick={submitGuess}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-4 py-3 text-xs font-bold text-[#0c120d]"
            >
              <Lock className="h-3.5 w-3.5" />
              Try
            </button>
          </div>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {history.map((h, rIdx) => (
              <div key={rIdx} className="flex items-center gap-2 text-xs">
                {h.guess.map((d, cIdx) => (
                  <span
                    key={cIdx}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                      h.statuses[cIdx] === "exact"
                        ? "bg-[#4B724D] text-white"
                        : h.statuses[cIdx] === "wrong-spot"
                          ? "bg-[#D49B2A]/30 text-[#D49B2A] border border-[#D49B2A]/60"
                          : "bg-[#0c120d] text-[#a7b5a6]/50"
                    }`}
                  >
                    {d}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}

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
            Pick Lock
          </button>
        </div>
      )}
    </div>
  );
}
