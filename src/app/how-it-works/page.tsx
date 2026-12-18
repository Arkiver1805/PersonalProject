"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Flame, Users, Sliders, Sparkles, Trophy } from "lucide-react";

const STEPS = [
  {
    icon: Users,
    title: "1. Build Your Cast",
    desc: "Create custom castaways with Physical, Social, and Strategic ratings, or pull from the Public Library. Organize them into 1, 2, or 3 tribes.",
  },
  {
    icon: Sliders,
    title: "2. Tune the 3-Phase Engine",
    desc: "Customize Pre-Merge, Merge, and Final Tribal Council formula weights. Pre-Merge values tribe strength, while Merge targets immunity threats.",
  },
  {
    icon: Flame,
    title: "3. Threat vs. Goat & Dynamic Resume",
    desc: "Winning Individual Immunity (+1.5), playing Idols (+2.0), and voting in the majority (+0.2) build each player's Resume Score and Threat Status.",
  },
  {
    icon: Sparkles,
    title: "4. Director Tools & Tribal Council",
    desc: "Step round-by-round, grant Hidden Immunity Idols, form alliances, direct votes, or let the simulation engine read the urn vote-by-vote.",
  },
  {
    icon: Trophy,
    title: "5. Crown Sole Survivor & Share",
    desc: "At Final Tribal Council, the jury weighs each finalist's game. Share completed seasons globally to Explore Simulations and climb the Leaderboards.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#0c140c] text-[#f2efe9] px-4 sm:px-8 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#a7b5a6] hover:text-[#D49B2A] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            How Simvivor Works
          </h1>
          <p className="text-xs sm:text-sm text-[#b7c4b6]">
            Everything you need to know about running custom Survivor
            simulations.
          </p>
        </div>

        <div className="space-y-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="torch-glass rounded-2xl p-5 flex items-start gap-4"
              >
                <div className="h-10 w-10 rounded-xl bg-[#C84B22]/20 border border-[#C84B22]/40 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5 text-[#D49B2A]" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    {step.title}
                  </h2>
                  <p className="text-xs text-[#c4cfc3] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
