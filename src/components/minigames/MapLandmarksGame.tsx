"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, MapPin, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const LANDMARKS = [
  { name: "Water Well", x: 25, y: 35 },
  { name: "Tree Mail", x: 72, y: 28 },
  { name: "Tribal Path", x: 52, y: 74 },
];

export default function MapLandmarksGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const hitRadius = avgStr >= 6 ? 18 : 13;

  const [phase, setPhase] = useState<"ready" | "countdown" | "peek" | "input">("ready");
  const [countdown, setCountdown] = useState(3);
  const [foundIdx, setFoundIdx] = useState(0);
  const [hits, setHits] = useState(0);

  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== "input") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const target = LANDMARKS[foundIdx];
    const dist = Math.hypot(x - target.x, y - target.y);
    const nextHits = hits + (dist <= hitRadius ? 1 : 0);
    setHits(nextHits);

    if (foundIdx + 1 >= LANDMARKS.length) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextHits * 1.6 + Math.random() * 0.2
                  : (t.avgStr / 10) * 4.5 + Math.random() * 1.2,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 250)
      );
    } else {
      setFoundIdx((i) => i + 1);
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
          window.setTimeout(() => setPhase("input"), 2000)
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
            Map Landmarks —{" "}
            {phase === "input"
              ? `Find: ${LANDMARKS[foundIdx]?.name}`
              : "Memorize Camp"}
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          Radius: {hitRadius}% (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div
          onClick={handleMapClick}
          className="relative h-44 w-full rounded-xl border border-[#4B724D]/40 bg-[#0c120d] overflow-hidden cursor-crosshair"
        >
          {phase === "peek" &&
            LANDMARKS.map((lm) => (
              <div
                key={lm.name}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
              >
                <MapPin className="h-5 w-5 text-[#D49B2A]" />
                <span className="text-[10px] font-bold text-[#f2efe9] bg-[#0c120d]/80 px-1.5 rounded">
                  {lm.name}
                </span>
              </div>
            ))}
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
            Reveal Map
          </button>
        </div>
      )}
    </div>
  );
}
