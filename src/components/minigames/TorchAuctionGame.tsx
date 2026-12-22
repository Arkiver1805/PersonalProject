"use client";

import React, { useEffect, useRef, useState } from "react";
import { Coins, Flame, Sparkles } from "lucide-react";
import type { MinigameProps } from "./types";

export default function TorchAuctionGame({
  tribes,
  playerTribeId,
  onFinish,
}: MinigameProps) {
  const playerTribe = tribes.find((t) => t.id === playerTribeId) ?? tribes[0];
  const avgStr = playerTribe?.avgStr ?? 5;
  const tightRange = avgStr >= 6.5;

  const [crates] = useState(() =>
    [0, 1, 2].map(() => (tightRange ? 15 : 10) + Math.floor(Math.random() * 15))
  );
  const [phase, setPhase] = useState<"ready" | "countdown" | "playing">("ready");
  const [countdown, setCountdown] = useState(3);
  const [crateIdx, setCrateIdx] = useState(0);
  const [coins, setCoins] = useState(60);
  const [bid, setBid] = useState(20);
  const [totalProg, setTotalProg] = useState(0);
  const timersRef = useRef<number[]>([]);
  const finishedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const placeBid = () => {
    if (phase !== "playing") return;
    const actualBid = Math.min(coins, Math.max(0, bid));
    const rivalBid = 12 + Math.floor(Math.random() * 16);
    const wonCrate = actualBid >= rivalBid;
    const nextProg = totalProg + (wonCrate ? crates[crateIdx] : 0);
    setCoins((c) => c - actualBid);
    setTotalProg(nextProg);

    if (crateIdx + 1 >= 3) {
      timersRef.current.push(
        window.setTimeout(() => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          const ranked = [...tribes]
            .map((t) => ({
              id: t.id,
              score:
                t.id === playerTribe?.id
                  ? nextProg
                  : 15 + Math.floor(t.avgStr * 2) + Math.random() * 15,
            }))
            .sort((a, b) => b.score - a.score)
            .map((x) => x.id);
          onFinish(ranked);
        }, 300)
      );
    } else {
      setCrateIdx((i) => i + 1);
      setBid(Math.min(20, coins - actualBid));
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
            Torch Auction — Crate {crateIdx + 1}/3 ({coins} Coins Left)
          </span>
        </div>
        <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
          Value Range: {tightRange ? "15–30" : "10–25"} (Avg STR {avgStr.toFixed(1)})
        </span>
      </div>

      {phase === "countdown" ? (
        <div className="flex items-center justify-center py-8">
          <span className="text-4xl font-extrabold text-[#D49B2A] animate-pulse">
            {countdown}
          </span>
        </div>
      ) : phase === "playing" ? (
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={coins}
            value={bid}
            onChange={(e) => setBid(Number(e.target.value))}
            className="flex-1 accent-[#D49B2A]"
          />
          <span className="text-xs font-bold text-[#D49B2A] w-16 text-right">
            {bid} Coins
          </span>
          <button
            type="button"
            onClick={placeBid}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D49B2A] hover:bg-[#e0a835] px-4 py-2 text-xs font-bold text-[#0c120d]"
          >
            <Coins className="h-3.5 w-3.5" />
            Bid
          </button>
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
            Open Auction
          </button>
        </div>
      )}
    </div>
  );
}
