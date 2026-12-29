"use client";

import React from "react";
import { ArrowRight, AlertTriangle } from "lucide-react";

export default function HowItWorksView({
  onStartSim,
}: {
  onStartSim: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
            How It Works &amp; Simulation Guide
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            Understand the rule-based mechanics, ratings, and tribal logic
            powering Simvivor
          </p>
        </div>
        <button
          type="button"
          onClick={onStartSim}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2.5 text-xs font-semibold text-white transition"
        >
          Start a Simulation
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Core Castaway Ratings */}
      <div className="torch-glass rounded-2xl p-5 space-y-4">
        <p className="text-sm font-bold text-[#f2efe9]">
          Core Castaway Ratings (1â€“10 Scale)
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-1.5">
            <p className="font-bold text-[#D49B2A]">
              Physical Â· Endurance &amp; Immunity
            </p>
            <p className="text-[#a7b5a6] leading-relaxed">
              Governs physical challenges and tribal endurance. High physical
              ratings win individual immunity necklaces post-merge.
            </p>
          </div>
          <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-1.5">
            <p className="font-bold text-[#8fb891]">
              Social Â· Safety &amp; Jury Votes
            </p>
            <p className="text-[#a7b5a6] leading-relaxed">
              Reduces threat profile and lowers target priority. Crucial for
              securing jury votes at the Final Tribal Council.
            </p>
          </div>
          <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-1.5">
            <p className="font-bold text-[#C84B22]">
              Strategy Â· Puzzles &amp; Blindsides
            </p>
            <p className="text-[#a7b5a6] leading-relaxed">
              Powers puzzle-solving in challenges, idol hunting, and
              orchestrating blindsides against major threats.
            </p>
          </div>
        </div>
      </div>

      {/* 4 Mechanics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="torch-glass rounded-2xl p-5 space-y-2">
          <p className="text-sm font-bold text-[#f2efe9]">
            1. Challenges &amp; Tribe Immunity
          </p>
          <p className="text-[#a7b5a6] leading-relaxed">
            Tribes compete before the merge; losers attend Tribal Council. The
            selected Challenge Style (Endurance, Puzzle, Balanced, or Luck)
            determines which rating matters most each round.
          </p>
        </div>

        <div className="torch-glass rounded-2xl p-5 space-y-2">
          <p className="text-sm font-bold text-[#f2efe9]">
            3. Randomness &amp; Chaos Factor
          </p>
          <p className="text-[#a7b5a6] leading-relaxed">
            No two simulations play out the same. Even with identical castaways,
            unexpected idol plays, split votes, and tribal ties create dynamic
            alternate outcomes.
          </p>
        </div>

        <div className="torch-glass rounded-2xl p-5 space-y-2">
          <p className="text-sm font-bold text-[#f2efe9]">
            2. Tribal Council &amp; Votes
          </p>
          <p className="text-[#a7b5a6] leading-relaxed">
            Allies vote together and shield high-priority targets, rivals vote
            against each other, and strong physical/strategic players are
            targeted as endgame threats.
          </p>
        </div>

        <div className="torch-glass rounded-2xl p-5 space-y-2">
          <p className="text-sm font-bold text-[#f2efe9]">
            4. The Finale &amp; Jury Vote
          </p>
          <p className="text-[#a7b5a6] leading-relaxed">
            The Finalists face the Jury of voted-out players. Jurors favor
            contestants with strong social ties, resume-building blindsides, and
            a majority of jury votes.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#D49B2A]/35 bg-[#D49B2A]/10 px-4 py-3 flex items-center gap-2.5 text-xs text-[#f2efe9]">
        <AlertTriangle className="h-4 w-4 text-[#D49B2A] shrink-0" />
        <span>
          <strong>Note:</strong> Simvivor uses a rule-based mathematical model
          inspired by the show&apos;s mechanics, not a real-world behavioral
          prediction.
        </span>
      </div>
    </div>
  );
}
