"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Package, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const ITEMS = [
  { id: "tarp", name: "Tarp", base: 4 },
  { id: "flint", name: "Flint", base: 5 },
  { id: "machete", name: "Machete", base: 6 },
  { id: "rice", name: "Rice", base: 3 },
  { id: "net", name: "Fishing Net", base: 5 },
];

export default function ShelterDraftGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const revealFirst = avgStr >= 6;

  const [values] = useState<Record<string, number>>(() => {
    const v: Record<string, number> = {};
    ITEMS.forEach((it) => {
      v[it.id] = it.base + Math.floor(Math.random() * 4);
    });
    return v;
  });

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [picks, setPicks] = useState<string[]>([]);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const pickItem = (id: string) => {
    if (phase !== "playing" || picks.includes(id) || picks.length >= 2) return;
    const nextPicks = [...picks, id];
    setPicks(nextPicks);

    if (nextPicks.length >= 2) {
      const playerScore = nextPicks.reduce((s, k) => s + (values[k] ?? 0), 0);
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? playerScore
                  : 6 + Math.floor(t.avgStr * 0.7) + Math.random() * 3,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 400)
      );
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
            Shelter Draft — Pick 2 Supplies ({picks.length}/2)
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {revealFirst ? "1st Supply Value Revealed" : "Hidden Values"} (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {ITEMS.map((it, idx) => {
            const picked = picks.includes(it.id);
            const showVal = (revealFirst && idx === 0) || picked;
            return (
              <button
                key={it.id}
                type="button"
                disabled={phase !== "playing" || picked}
                onClick={() => pickItem(it.id)}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-4 px-2 transition-all ${
                  picked
                    ? "border-[#D49B2A] bg-[#D49B2A]/25 text-[#f2efe9]"
                    : "border-[#4B724D]/40 bg-[#0c120d]/80 hover:border-[#8fb891]"
                }`}
              >
                <Package className="h-5 w-5 text-[#D49B2A]" />
                <span className="text-[11px] font-bold text-[#f2efe9] text-center">
                  {it.name}
                </span>
                <span className="text-[10px] text-[#8fb891]">
                  {showVal ? `+${values[it.id]} pts` : "?? pts"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {phase === "ready" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Start Draft
          </button>
        </div>
      )}
    </div>
  );
}
