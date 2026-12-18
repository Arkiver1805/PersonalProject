"use client";

import React from "react";
import { Search, Trophy, Flame } from "lucide-react";

export default function PredictionsView({ username }: { username: string }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
          Predictions &amp; Leaderboard
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
          Pick winners before each season run, predict Tribal Council outcomes,
          and earn points.
        </p>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { title: "0 pts", label: "Your Points", sub: "Unranked" },
          { title: "0%", label: "Prediction Accuracy", sub: "0 of 0 correct" },
          { title: "None", label: "Active Prediction Pool", sub: "Start a season" },
          { title: "Streak: 0", label: "Correct Streak", sub: "0 consecutive", flame: true },
        ].map((card) => (
          <div key={card.label} className="torch-glass rounded-2xl p-4">
            <p className="text-xl font-bold text-[#D49B2A] flex items-center gap-1.5">
              {card.flame && <Flame className="h-5 w-5 text-[#C84B22]" />}
              {card.title}
            </p>
            <p className="text-xs font-semibold text-[#f2efe9] mt-1">
              {card.label}
            </p>
            <p className="text-[11px] text-[#a7b5a6]">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#D49B2A] border-b-2 border-[#C84B22] pb-1">
              Global Rankings
            </span>
            <div className="relative w-44">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
              <input
                type="text"
                placeholder="Search players..."
                className="torch-input w-full rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#f2efe9]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-[#4B724D]/40 py-12 text-center text-xs text-[#a7b5a6]">
            No leaderboard entries yet for {username}.
          </div>
        </div>

        <div className="xl:col-span-5 torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#D49B2A]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#f2efe9]">
              Active Prediction Center
            </h2>
          </div>
          <div className="rounded-xl border border-dashed border-[#4B724D]/40 py-12 text-center text-xs text-[#a7b5a6]">
            No active simulation pool. Start a simulation to make predictions.
          </div>
        </div>
      </div>
    </div>
  );
}
