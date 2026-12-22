"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, RotateCw, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const SHARD_LABELS = ["Crown Shard", "Left Wing", "Right Wing", "Base Pedestal"];

export default function IdolTangramGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const snapTolerance = avgStr >= 7 ? 2 : 1; // 1 = exact 0deg, 2 = 0deg or 90deg

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [shards, setShards] = useState<Array<{ deg: number; placed: boolean }>>(() =>
    SHARD_LABELS.map(() => ({
      deg: (Math.floor(Math.random() * 3) + 1) * 90,
      placed: false,
    }))
  );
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

  const rotateShard = (idx: number) => {
    if (phase !== "playing" || !playerTribe) return;
    setShards((prev) => {
      const next = [...prev];
      const item = next[idx];
      if (item.placed) return prev;
      const newDeg = (item.deg + 90) % 360;
      const snapped = newDeg === 0 || (snapTolerance === 2 && newDeg === 270);
      next[idx] = { deg: snapped ? 0 : newDeg, placed: snapped };

      const placedCount = next.filter((s) => s.placed).length;
      const pct = Math.round((placedCount / SHARD_LABELS.length) * 100);
      setProgress((p) => {
        const updated = { ...p, [playerTribe.id]: pct };
        if (placedCount === SHARD_LABELS.length) {
          window.setTimeout(() => finishGame(updated), 250);
        }
        return updated;
      });
      return next;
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
          const step = (0.75 + t.avgStr * 0.14) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishGame(updated), 100);
        return updated;
      });
    }, 150);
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
            Idol Tangram — Align 4 Stone Shards
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {playerTribe?.name} Snap: {snapTolerance === 2 ? "Forgiving" : "Exact"} (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-10">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
          {shards.map((s, idx) => (
            <button
              key={idx}
              type="button"
              disabled={phase !== "playing" || s.placed}
              onClick={() => rotateShard(idx)}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-4 transition-all ${
                s.placed
                  ? "border-[#8fb891] bg-[#4B724D]/35 shadow-[0_0_12px_rgba(143,184,145,0.3)]"
                  : "border-[#4B724D]/40 bg-[#0c120d]/80 hover:border-[#D49B2A]/60"
              }`}
            >
              <div
                className="transition-transform duration-200"
                style={{ transform: `rotate(${s.deg}deg)` }}
              >
                <Flame
                  className={`h-7 w-7 ${
                    s.placed ? "text-[#D49B2A]" : "text-[#a7b5a6]"
                  }`}
                />
              </div>
              <span className="text-[10px] font-semibold text-[#f2efe9]">
                {SHARD_LABELS[idx]}
              </span>
              {!s.placed && <RotateCw className="h-3 w-3 text-[#a7b5a6]/60" />}
            </button>
          ))}
        </div>
      )}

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
            Assemble Idol
          </button>
        </div>
      )}
    </div>
  );
}
