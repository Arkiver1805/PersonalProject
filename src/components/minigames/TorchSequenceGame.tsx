"use client";

import React, { useEffect, useRef, useState } from "react";
import { Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

const TORCH_COUNT = 6;
const MAX_ROUNDS = 5;

export default function TorchSequenceGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe =
    tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const flashMs = Math.round(420 + avgStr * 35);
  const gapMs = Math.round(180 + avgStr * 15);

  const [phase, setPhase] = useState<"ready" | "countdown" | "showing" | "input">("ready");
  const [countdown, setCountdown] = useState(3);
  const [currentRound, setCurrentRound] = useState(1);
  const [clearedRounds, setClearedRounds] = useState(0);
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [litTorch, setLitTorch] = useState<number | null>(null);
  const [failedTorch, setFailedTorch] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);
  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const finishWithScore = (cleared: number) => {
    const playerScore = cleared + Math.random() * 0.15;
    const ranked = [...tribes]
      .map((t) => ({
        id: t.id,
        score:
          t.id === playerTribe?.id
            ? playerScore
            : Math.max(
                0.5,
                Math.min(
                  4.9,
                  ((t.avgStr * 0.5 + t.avgSoc * 0.5) / 10) * 4.2 +
                    (Math.random() * 1.1 - 0.35)
                )
              ),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);
    onFinish(ranked);
  };

  const playSequence = (seq: number[]) => {
    clearTimers();
    setPhase("showing");
    setPlayerIndex(0);
    setLitTorch(null);
    setFailedTorch(null);

    let elapsed = 300;
    seq.forEach((torchIdx) => {
      const onTimer = window.setTimeout(() => setLitTorch(torchIdx), elapsed);
      const offTimer = window.setTimeout(
        () => setLitTorch(null),
        elapsed + flashMs
      );
      timersRef.current.push(onTimer, offTimer);
      elapsed += flashMs + gapMs;
    });

    const doneTimer = window.setTimeout(() => {
      setLitTorch(null);
      setPhase("input");
    }, elapsed + 80);
    timersRef.current.push(doneTimer);
  };

  const startRound = (roundNum: number) => {
    const seqLen = roundNum + 1;
    const nextSeq = Array.from({ length: seqLen }, () =>
      Math.floor(Math.random() * TORCH_COUNT)
    );
    setCurrentRound(roundNum);
    setSequence(nextSeq);
    playSequence(nextSeq);
  };

  const startWithCountdown = () => {
    clearTimers();
    setPhase("countdown");
    setCountdown(3);
    timersRef.current.push(
      window.setTimeout(() => setCountdown(2), 700),
      window.setTimeout(() => setCountdown(1), 1400),
      window.setTimeout(() => startRound(1), 2100)
    );
  };

  const handleTorchClick = (idx: number) => {
    if (phase !== "input") return;
    setLitTorch(idx);
    timersRef.current.push(window.setTimeout(() => setLitTorch(null), 200));

    if (idx === sequence[playerIndex]) {
      const nextIdx = playerIndex + 1;
      if (nextIdx >= sequence.length) {
        const newCleared = currentRound;
        setClearedRounds(newCleared);
        if (currentRound >= MAX_ROUNDS) {
          timersRef.current.push(
            window.setTimeout(() => finishWithScore(newCleared), 350)
          );
        } else {
          timersRef.current.push(
            window.setTimeout(() => startRound(currentRound + 1), 550)
          );
        }
      } else {
        setPlayerIndex(nextIdx);
      }
    } else {
      setFailedTorch(idx);
      timersRef.current.push(
        window.setTimeout(() => finishWithScore(clearedRounds), 650)
      );
    }
  };

  return (
    <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/55 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D49B2A]" />
          <span className="font-bold text-[#f2efe9]">
            Torch Sequence — Round {currentRound}/{MAX_ROUNDS}
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          Avg STR {avgStr.toFixed(1)} · +{Math.round(avgStr * 35)}ms playback
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-12">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: TORCH_COUNT }).map((_, idx) => {
            const isLit = litTorch === idx;
            const isFailed = failedTorch === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== "input"}
                onClick={() => handleTorchClick(idx)}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-8 transition-all ${
                  isFailed
                    ? "border-[#C84B22] bg-[#C84B22]/35 scale-95"
                    : isLit
                      ? "border-[#D49B2A] bg-[#D49B2A]/30 shadow-[0_0_20px_rgba(212,155,42,0.45)] scale-[1.03]"
                      : "border-[#4B724D]/35 bg-[#0c120d]/70 hover:border-[#8fb891]/60"
                } disabled:cursor-default`}
              >
                <Flame
                  className={`h-10 w-10 transition-colors ${
                    isFailed
                      ? "text-[#f29b7e]"
                      : isLit
                        ? "text-[#D49B2A]"
                        : "text-[#4B724D]"
                  }`}
                />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
                  Torch {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] text-[#8fb891]">
          {phase === "ready" && "Memorize & repeat the torch order"}
          {phase === "showing" && "Watch closely..."}
          {phase === "input" && `Your turn (${playerIndex}/${sequence.length})`}
        </span>
        {phase === "ready" && (
          <button
            type="button"
            onClick={startWithCountdown}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition"
          >
            <Flame className="h-3.5 w-3.5" />
            Light the Torches
          </button>
        )}
      </div>
    </div>
  );
}
