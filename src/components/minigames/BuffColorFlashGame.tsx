"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const BUFF_COLORS = [
  { id: "olive", name: "Olive", hex: "#4B724D" },
  { id: "gold", name: "Gold", hex: "#D49B2A" },
  { id: "terra", name: "Terracotta", hex: "#C84B22" },
  { id: "sky", name: "Lagoon", hex: "#2E86AB" },
  { id: "plum", name: "Orchid", hex: "#8E44AD" },
];

export default function BuffColorFlashGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const previewMs = avgStr >= 6 ? 2500 : 2000;

  const [targetOrder] = useState(() =>
    [...BUFF_COLORS].sort(() => Math.random() - 0.5)
  );
  const [phase, setPhase] = useState<"ready" | "countdown" | "peek" | "input">("ready");
  const [countdown, setCountdown] = useState(3);
  const [picks, setPicks] = useState<string[]>([]);

  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const pickColor = (id: string) => {
    if (phase !== "input" || picks.includes(id)) return;
    const next = [...picks, id];
    setPicks(next);
    if (next.length >= targetOrder.length) {
      const matches = next.filter((c, i) => c === targetOrder[i].id).length;
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? matches + Math.random() * 0.2
                  : (t.avgStr / 10) * 4.5 + Math.random() * 1.2,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 300)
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
      window.setTimeout(() => {
        setPhase("peek");
        timersRef.current.push(
          window.setTimeout(() => setPhase("input"), previewMs)
        );
      }, 1950)
    );
  };

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Buff Color Flash — {picks.length}/5 Selected
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {(previewMs / 1000).toFixed(1)}s Preview (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-2">
            {targetOrder.map((b, idx) => {
              const show = phase === "peek";
              const pickedId = picks[idx];
              const pickedColor = BUFF_COLORS.find((c) => c.id === pickedId)?.hex;
              return (
                <div
                  key={b.id}
                  className="h-12 rounded-xl border border-[#4B724D]/40 transition-colors flex items-center justify-center text-[10px] font-bold text-white"
                  style={{
                    backgroundColor: show
                      ? b.hex
                      : pickedColor ?? "#1f2920",
                  }}
                >
                  {show ? b.name : idx + 1}
                </div>
              );
            })}
          </div>
          {phase === "input" && (
            <div className="flex flex-wrap justify-center gap-2">
              {BUFF_COLORS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={picks.includes(b.id)}
                  onClick={() => pickColor(b.id)}
                  className="rounded-xl border border-[#4B724D]/40 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-35"
                  style={{ backgroundColor: b.hex }}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}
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
            Flash Buffs
          </button>
        </div>
      )}
    </div>
  );
}
