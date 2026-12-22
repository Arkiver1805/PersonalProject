"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Footprints, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

function generateSafePath(): number[] {
  // 4x4 grid (0..15), 1 safe stone per row from top (row 0) to bottom (row 3)
  return [
    Math.floor(Math.random() * 4),
    4 + Math.floor(Math.random() * 4),
    8 + Math.floor(Math.random() * 4),
    12 + Math.floor(Math.random() * 4),
  ];
}

export default function PathfinderGridGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const peekMs = Math.round(1600 + avgStr * 140);

  const [phase, setPhase] = useState<"ready" | "countdown" | "peek" | "input">("ready");
  const [countdown, setCountdown] = useState(3);
  const [safePath] = useState<number[]>(() => generateSafePath());
  const [stepIdx, setStepIdx] = useState(0);
  const [failedTile, setFailedTile] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const finishPath = (clearedSteps: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const playerScore = clearedSteps + Math.random() * 0.2;
    const ranked = [...tribes]
      .map((t) => ({
        id: t.id,
        score:
          t.id === playerTribe?.id
            ? playerScore
            : Math.max(
                0.5,
                Math.min(
                  3.9,
                  ((t.avgStr * 0.6 + t.avgSoc * 0.4) / 10) * 3.5 +
                    (Math.random() * 0.9 - 0.3)
                )
              ),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);
    onFinish(ranked);
  };

  const startCountdown = () => {
    clearTimers();
    finishedRef.current = false;
    setPhase("countdown");
    setCountdown(3);
    timersRef.current.push(
      window.setTimeout(() => setCountdown(2), 650),
      window.setTimeout(() => setCountdown(1), 1300),
      window.setTimeout(() => {
        setPhase("peek");
        timersRef.current.push(
          window.setTimeout(() => setPhase("input"), peekMs)
        );
      }, 1950)
    );
  };

  const handleTileClick = (idx: number) => {
    if (phase !== "input") return;
    if (idx === safePath[stepIdx]) {
      const next = stepIdx + 1;
      setStepIdx(next);
      if (next >= safePath.length) {
        timersRef.current.push(window.setTimeout(() => finishPath(4), 300));
      }
    } else {
      setFailedTile(idx);
      timersRef.current.push(window.setTimeout(() => finishPath(stepIdx), 600));
    }
  };

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Pathfinder Grid — Step {Math.min(stepIdx + 1, 4)}/4
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          Avg STR {avgStr.toFixed(1)} · {(peekMs / 1000).toFixed(1)}s Peek
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
          {Array.from({ length: 16 }).map((_, idx) => {
            const isSafe = safePath.includes(idx);
            const isCleared = safePath.slice(0, stepIdx).includes(idx);
            const isLit = (phase === "peek" && isSafe) || isCleared;
            const isFailed = failedTile === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== "input"}
                onClick={() => handleTileClick(idx)}
                className={`flex items-center justify-center rounded-xl border py-4 transition-all ${
                  isFailed
                    ? "border-[#C84B22] bg-[#C84B22]/35"
                    : isLit
                      ? "border-[#D49B2A] bg-[#D49B2A]/30 shadow-[0_0_12px_rgba(212,155,42,0.45)]"
                      : "border-[#4B724D]/35 bg-[#0c120d]/75 hover:border-[#8fb891]/60"
                } disabled:cursor-default`}
              >
                <Footprints
                  className={`h-5 w-5 ${
                    isFailed
                      ? "text-[#f29b7e]"
                      : isLit
                        ? "text-[#D49B2A]"
                        : "text-[#4B724D]"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#8fb891]">
          {phase === "ready" && "Memorize the glowing stones, then step in order"}
          {phase === "peek" && "Memorize the path..."}
          {phase === "input" && "Click the safe stones from top to bottom!"}
        </span>
        {phase === "ready" && (
          <button
            type="button"
            onClick={startCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Reveal Path
          </button>
        )}
      </div>
    </div>
  );
}
