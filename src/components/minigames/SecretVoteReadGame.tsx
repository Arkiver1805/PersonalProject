"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, MessageSquare, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const QUOTES = [
  {
    text: "They're way too comfortable running the camp strategy.",
    clue: "strategy",
    options: ["Mastermind", "Under-the-Radar", "Goat"],
    answer: "Mastermind",
  },
  {
    text: "If we don't cut that physical threat now, they'll sweep immunity.",
    clue: "physical",
    options: ["Challenge Beast", "Social Butterfly", "Floater"],
    answer: "Challenge Beast",
  },
  {
    text: "Everyone likes them too much—nobody beats them at Final Tribal.",
    clue: "likes",
    options: ["Social Threat", "Villain", "Loner"],
    answer: "Social Threat",
  },
];

export default function SecretVoteReadGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgSoc = playerTribe?.avgSoc ?? 5;
  const highlightClue = avgSoc >= 6;

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [qIdx, setQIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const pickOption = (opt: string) => {
    if (phase !== "playing") return;
    const isCorrect = opt === QUOTES[qIdx].answer;
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    setCorrectCount(nextCorrect);

    if (qIdx + 1 >= QUOTES.length) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const playerScore = nextCorrect * 2 + Math.random() * 0.2;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? playerScore
                  : (t.avgSoc / 10) * 5 + Math.random() * 1.5,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 250)
      );
    } else {
      setQIdx((i) => i + 1);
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

  const q = QUOTES[qIdx];

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Secret Vote Read — Quote {qIdx + 1}/3
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {highlightClue ? "Clue Word Highlighted" : "Standard Read"} (Avg SOC {avgSoc.toFixed(1)})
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
          <div className="flex items-start gap-2.5 rounded-xl border border-[#4B724D]/30 bg-[#0c120d] p-3 text-xs text-[#f2efe9]">
            <MessageSquare className="h-4 w-4 text-[#D49B2A] shrink-0 mt-0.5" />
            <p>
              &ldquo;
              {highlightClue
                ? q.text.split(q.clue).map((part, i, arr) => (
                    <React.Fragment key={i}>
                      {part}
                      {i < arr.length - 1 && (
                        <span className="font-bold text-[#D49B2A] underline">
                          {q.clue}
                        </span>
                      )}
                    </React.Fragment>
                  ))
                : q.text}
              &rdquo;
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pickOption(opt)}
                className="rounded-xl border border-[#4B724D]/40 bg-[#0c120d]/80 py-2.5 px-2 text-xs font-semibold text-[#f2efe9] hover:border-[#D49B2A] transition"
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
            Read the Room
          </button>
        </div>
      )}
    </div>
  );
}
