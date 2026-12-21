"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, Trophy, Users, Calendar, Search } from "lucide-react";

interface SharedSimulation {
  id: string;
  creator_username: string;
  season_name: string;
  winner_name: string;
  day_count: number;
  cast_count: number;
  summary: string;
  created_at: string;
}

export default function ExplorePage() {
  const [simulations, setSimulations] = useState<SharedSimulation[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/explore")
      .then((r) => r.json())
      .then((data) => setSimulations(data.simulations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = simulations.filter((s) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      s.season_name.toLowerCase().includes(q) ||
      s.winner_name.toLowerCase().includes(q) ||
      s.creator_username.toLowerCase().includes(q)
    );
  });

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
      <div className="relative z-10 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#a7b5a6] hover:text-[#D49B2A] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
              <Compass className="h-6 w-6 text-[#D49B2A]" />
              Explore Simulations
            </h1>
            <p className="text-xs sm:text-sm text-[#b7c4b6]">
              Browse globally shared Survivor seasons created by the community.
            </p>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#a7b5a6] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search season, winner, creator..."
              className="torch-input rounded-xl pl-9 pr-4 py-2 text-xs text-[#f2efe9] w-64"
            />
          </div>
        </div>

        {loading ? (
          <div className="torch-glass rounded-2xl p-10 text-center text-xs text-[#a7b5a6]">
            Loading shared simulations...
          </div>
        ) : filtered.length === 0 ? (
          <div className="torch-glass rounded-2xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#f2efe9]">
              No shared simulations yet
            </p>
            <p className="text-xs text-[#a7b5a6]">
              Finish or run a season and click &ldquo;Share Globally&rdquo; to
              publish a copy here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((sim) => (
              <div
                key={sim.id}
                className="torch-glass rounded-2xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-[#f2efe9]">
                      {sim.season_name}
                    </h2>
                    <span className="rounded-full border border-[#4B724D]/40 bg-[#142214]/70 px-2 py-0.5 text-[10px] text-[#a7b5a6]">
                      @{sim.creator_username}
                    </span>
                  </div>
                  {sim.winner_name && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-1 text-xs font-semibold text-[#f2ca68]">
                      <Trophy className="h-3.5 w-3.5" />
                      Sole Survivor: {sim.winner_name}
                    </p>
                  )}
                  {sim.summary && (
                    <p className="text-xs text-[#c4cfc3] line-clamp-3">
                      {sim.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-[11px] text-[#a7b5a6]">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {sim.cast_count} Castaways
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {sim.day_count} Days
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
