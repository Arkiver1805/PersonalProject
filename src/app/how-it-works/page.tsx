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
    <div className="relative min-h-screen overflow-hidden bg-[#0a120a] text-[#f2efe9] px-4 sm:px-8 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/night-beach-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070d0c]/65 via-[#0d1812]/45 to-[#0a120a]/75" />
      </div>
      <div className="relative z-10 max-w-4xl mx-auto space-y-6">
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
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="torch-glass rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start gap-4">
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
                {idx === 0 && (
                  <div className="ml-14 rounded-xl border border-[#4B724D]/30 bg-[#0d170e]/75 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="h-7 w-7 rounded-full bg-[#C84B22] flex items-center justify-center font-bold text-white">
                        L
                      </span>
                      <div>
                        <p className="font-bold text-[#f2efe9]">Logan Bell</p>
                        <p className="text-[10px] text-[#a7b5a6]">
                          PHY 9 · SOC 8 · STR 4
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="rounded-full bg-[#4B724D]/30 border border-[#4B724D]/50 px-2 py-0.5 text-[#a7f3d0]">
                        Green Team
                      </span>
                      <span className="rounded-full bg-[#C84B22]/25 border border-[#C84B22]/50 px-2 py-0.5 text-[#fca5a5]">
                        Red Team
                      </span>
                      <span className="rounded-full bg-[#2E6F95]/25 border border-[#2E6F95]/50 px-2 py-0.5 text-[#93c5fd]">
                        Blue Team
                      </span>
                    </div>
                  </div>
                )}
                {idx === 1 && (
                  <div className="ml-14 rounded-xl border border-[#4B724D]/30 bg-[#0d170e]/75 p-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-lg bg-[#142214] border border-[#4B724D]/40 px-2.5 py-1 text-[#a7f3d0] font-semibold">
                      1. Pre-Merge (Tribe Strength)
                    </span>
                    <span className="text-[#7c8e7b]">→</span>
                    <span className="rounded-lg bg-[#142214] border border-[#D49B2A]/40 px-2.5 py-1 text-[#f2ca68] font-semibold">
                      2. Merge (Immunity Threats)
                    </span>
                    <span className="text-[#7c8e7b]">→</span>
                    <span className="rounded-lg bg-[#142214] border border-[#C84B22]/40 px-2.5 py-1 text-[#fca5a5] font-semibold">
                      3. Final Tribal (Jury Vote)
                    </span>
                  </div>
                )}
                {idx === 2 && (
                  <div className="ml-14 rounded-xl border border-[#4B724D]/30 bg-[#0d170e]/75 p-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-md bg-[#D49B2A]/15 border border-[#D49B2A]/40 px-2 py-0.5 text-[#f2ca68] font-semibold">
                      🏆 Immunity +1.5
                    </span>
                    <span className="rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/40 px-2 py-0.5 text-[#7dd3fc] font-semibold">
                      ✨ Idol Play +2.0
                    </span>
                    <span className="rounded-md bg-[#4B724D]/25 border border-[#4B724D]/50 px-2 py-0.5 text-[#a7f3d0] font-semibold">
                      🗳️ Majority Vote +0.2
                    </span>
                  </div>
                )}
                {idx === 3 && (
                  <div className="ml-14 rounded-xl border border-[#4B724D]/30 bg-[#0d170e]/75 p-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded-md bg-[#D49B2A]/15 border border-[#D49B2A]/40 px-2 py-0.5 text-[#f2ca68] font-semibold">
                      Hidden Immunity Idol
                    </span>
                    <span className="rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/40 px-2 py-0.5 text-[#7dd3fc] font-semibold">
                      Extra Vote (Target: Amelie)
                    </span>
                    <span className="rounded-md bg-red-500/15 border border-red-400/40 px-2 py-0.5 text-red-300 font-semibold">
                      🎯 Consensus Target
                    </span>
                  </div>
                )}
                {idx === 4 && (
                  <div className="ml-14 rounded-xl border border-[#D49B2A]/40 bg-[#0d170e]/75 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#f2ca68]">
                      🏆 Sole Survivor: Spencer Lawrence
                    </span>
                    <span className="rounded-full bg-[#D49B2A]/20 border border-[#D49B2A]/40 px-2.5 py-0.5 text-[10px] font-bold text-[#f2ca68]">
                      Jury Vote: 7-2-1
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
