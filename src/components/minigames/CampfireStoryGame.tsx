"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const STORIES = [
  {
    prompt: "___ quietly found an idol clue by the water well.",
    options: ["Sneaky Strategist", "Loud Competitor", "Camp Provider", "Loner"],
    answer: "Sneaky Strategist",
  },
  {
    prompt: "___ rallied the whole tribe to share food before the storm.",
    options: ["Social Glue", "Schemer", "Hothead", "Floater"],
    answer: "Social Glue",
  },
];

export default function CampfireStoryGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgSoc = playerTribe?.avgSoc ?? 5;
  const removeDecoy = avgSoc >= 6;

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [sIdx, setSIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const pick = (opt: string) => {
    if (phase !== "playing") return;
    const nextCorrect = correct + (opt === STORIES[sIdx].answer ? 1 : 0);
    setCorrect(nextCorrect);
    if (sIdx + 1 >= STORIES.length) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextCorrect * 2.5 + Math.random() * 0.2
                  : (t.avgSoc / 10) * 4.5 + Math.random() * 1.2,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 250)
      );
    } else {
      setSIdx((i) => i + 1);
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

  const cur = STORIES[sIdx];
  const visibleOptions = removeDecoy ? cur.options.slice(0, 3) : cur.options;

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Campfire Story — Anecdote {sIdx + 1}/{STORIES.length}
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {removeDecoy ? "1 Decoy Removed" : "4 Options"} (Avg SOC {avgSoc.toFixed(1)})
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
          <p className="rounded-xl border border-[#4B724D]/30 bg-[#0c120d] p-3 text-xs text-[#f2efe9]">
            {cur.prompt}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {visibleOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pick(opt)}
                className="rounded-xl border border-[#4B724D]/40 bg-[#0c120d]/80 py-2.5 px-3 text-xs font-semibold text-[#f2efe9] hover:border-[#D49B2A] transition"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {phase === "ready" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Tell Story
          </button>
        </div>
      )}
    </div>
  );
}
