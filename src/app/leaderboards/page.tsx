"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Trophy, Users, Sparkles } from "lucide-react";

interface LeaderboardData {
  topWinners: { name: string; wins: number }[];
  topCreators: { username: string; seasons: number }[];
  topCastaways: {
    name: string;
    physical: number;
    social: number;
    strategy: number;
    total: number;
  }[];
}

export default function LeaderboardsPage() {
  const [data, setData] = useState<LeaderboardData>({
    topWinners: [],
    topCreators: [],
    topCastaways: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/explore")
      .then((r) => r.json())
      .then((res) => {
        if (res.leaderboards) setData(res.leaderboards);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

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
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#a7b5a6] hover:text-[#D49B2A] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-[#D49B2A]" />
            Global Leaderboards
          </h1>
          <p className="text-xs sm:text-sm text-[#b7c4b6]">
            Top Sole Survivors, most active season creators, and highest-rated
            castaways.
          </p>
        </div>

        {loading ? (
          <div className="torch-glass rounded-2xl p-10 text-center text-xs text-[#a7b5a6]">
            Loading leaderboards...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Top Sole Survivors */}
            <div className="torch-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#f2efe9] flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#D49B2A]" />
                Top Sole Survivors
              </h2>
              {data.topWinners.length === 0 ? (
                <p className="text-xs text-[#a7b5a6]">
                  No shared season winners yet.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.topWinners.map((w, idx) => (
                    <div
                      key={w.name}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#142214]/60 px-3 py-2"
                    >
                      <span>
                        <span className="font-mono text-[#D49B2A] mr-2">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-[#f2efe9]">
                          {w.name}
                        </span>
                      </span>
                      <span className="font-mono text-[#8fb891]">
                        {w.wins} {w.wins === 1 ? "win" : "wins"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Creators */}
            <div className="torch-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#f2efe9] flex items-center gap-2">
                <Users className="h-4 w-4 text-[#8fb891]" />
                Top Season Creators
              </h2>
              {data.topCreators.length === 0 ? (
                <p className="text-xs text-[#a7b5a6]">
                  No shared seasons yet.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.topCreators.map((c, idx) => (
                    <div
                      key={c.username}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#142214]/60 px-3 py-2"
                    >
                      <span>
                        <span className="font-mono text-[#D49B2A] mr-2">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-[#f2efe9]">
                          @{c.username}
                        </span>
                      </span>
                      <span className="font-mono text-[#c4cfc3]">
                        {c.seasons} {c.seasons === 1 ? "season" : "seasons"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Highest-Rated Castaways */}
            <div className="torch-glass rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#f2efe9] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#C84B22]" />
                Highest-Rated Castaways
              </h2>
              {data.topCastaways.length === 0 ? (
                <p className="text-xs text-[#a7b5a6]">
                  No approved castaways yet.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.topCastaways.map((c, idx) => (
                    <div
                      key={`${c.name}-${idx}`}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#142214]/60 px-3 py-2"
                    >
                      <span>
                        <span className="font-mono text-[#D49B2A] mr-2">
                          #{idx + 1}
                        </span>
                        <span className="font-semibold text-[#f2efe9]">
                          {c.name}
                        </span>
                      </span>
                      <span className="font-mono text-[#f2ca68]">
                        {c.total} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
