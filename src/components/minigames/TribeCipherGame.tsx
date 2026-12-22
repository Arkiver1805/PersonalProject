"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Skull, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function TribeCipherGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const revealFirst = avgStr >= 6;

  const [legend] = useState(() => ({
    torch: Math.floor(Math.random() * 4) + 2,
    skull: Math.floor(Math.random() * 4) + 3,
    flame: Math.floor(Math.random() * 4) + 4,
  }));

  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [codeIdx, setCodeIdx] = useState(0);
  const [answer, setAnswer] = useState("");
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

  const puzzles = [
    { label: "Torch + Skull", target: legend.torch + legend.skull },
    { label: "Skull + Flame", target: legend.skull + legend.flame },
    { label: "Torch + Skull + Flame", target: legend.torch + legend.skull + legend.flame },
  ];

  const finishGame = (finalProg: Record<string, number>) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ranked = [...tribes]
      .sort((a, b) => (finalProg[b.id] ?? 0) - (finalProg[a.id] ?? 0))
      .map((t) => t.id);
    onFinish(ranked);
  };

  const submitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== "playing" || !playerTribe) return;
    if (Number(answer) === puzzles[codeIdx].target) {
      const nextIdx = codeIdx + 1;
      const pct = Math.round((nextIdx / puzzles.length) * 100);
      setAnswer("");
      setProgress((p) => {
        const updated = { ...p, [playerTribe.id]: pct };
        if (nextIdx >= puzzles.length) {
          window.setTimeout(() => finishGame(updated), 200);
        } else {
          setCodeIdx(nextIdx);
        }
        return updated;
      });
    }
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const rivals = window.setInterval(() => {
      setProgress((prev) => {
        let won = false;
        const updated = { ...prev };
        for (const t of tribes) {
          if (t.id === playerTribe?.id) continue;
          const step = (0.7 + t.avgStr * 0.14) * (0.75 + Math.random() * 0.5);
          const nextVal = Math.min(100, (updated[t.id] ?? 0) + step);
          updated[t.id] = nextVal;
          if (nextVal >= 100) won = true;
        }
        if (won) window.setTimeout(() => finishGame(updated), 100);
        return updated;
      });
    }, 160);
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
            Tribe Cipher — Code {codeIdx + 1}/3
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          {revealFirst ? "1st Symbol Revealed" : "Full Cipher"} (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/30 bg-[#0c120d] py-2">
          <Flame className="h-4 w-4 text-[#D49B2A]" />
          <span>Torch = {legend.torch}</span>
        </div>
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/30 bg-[#0c120d] py-2">
          <Skull className="h-4 w-4 text-[#a7b5a6]" />
          <span>Skull = {legend.skull}</span>
        </div>
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/30 bg-[#0c120d] py-2">
          <Sparkles className="h-4 w-4 text-[#C84B22]" />
          <span>Flame = {legend.flame}</span>
        </div>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-6">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : phase === "playing" ? (
        <form onSubmit={submitAnswer} className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#f2efe9] whitespace-nowrap">
            {puzzles[codeIdx].label} =
          </span>
          <input
            type="number"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="?"
            autoFocus
            className="torch-input w-24 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-4 py-1.5 text-xs font-bold text-[#0c120d]"
          >
            Unlock
          </button>
        </form>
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
            Decode Cipher
          </button>
        </div>
      )}
    </div>
  );
}
