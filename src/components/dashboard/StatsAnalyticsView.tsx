"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BarChart3, Trophy, Users, Flame, Shield } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";

interface SeasonRecord {
  id?: string;
  seasonName?: string;
  day?: number;
  winner?: { id?: string; name?: string; tags?: string } | null;
}

export default function StatsAnalyticsView() {
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [seasons, setSeasons] = useState<SeasonRecord[]>([]);
  const [allianceCount, setAllianceCount] = useState(0);

  useEffect(() => {
    try {
      const histRaw = localStorage.getItem("simvivor_season_history");
      if (histRaw) {
        const parsed = JSON.parse(histRaw);
        if (Array.isArray(parsed)) setSeasons(parsed);
      }
      const allRaw = localStorage.getItem("simvivor_alliances");
      if (allRaw) {
        const parsed = JSON.parse(allRaw);
        if (Array.isArray(parsed)) setAllianceCount(parsed.length);
      }
    } catch {
      // ignore
    }

    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          setCharacters(data.characters);
        }
      })
      .catch(() => {});
  }, []);

  const completedSeasons = useMemo(
    () => seasons.filter((s) => Boolean(s.winner?.name)),
    [seasons]
  );

  const avgDays = useMemo(() => {
    if (seasons.length === 0) return 0;
    const total = seasons.reduce((sum, s) => sum + (s.day || 1), 0);
    return +(total / seasons.length).toFixed(1);
  }, [seasons]);

  const archetypeWins = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of completedSeasons) {
      const rawTag = s.winner?.tags || "Custom Castaway";
      const arch = rawTag.split(",")[0].trim() || "Custom Castaway";
      counts[arch] = (counts[arch] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [completedSeasons]);

  const topWinners = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of completedSeasons) {
      const name = s.winner?.name;
      if (name) counts[name] = (counts[name] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [completedSeasons]);

  const rosterAverages = useMemo(() => {
    if (characters.length === 0) return { phy: 0, soc: 0, str: 0 };
    return {
      phy: +(
        characters.reduce((s, c) => s + c.physical, 0) / characters.length
      ).toFixed(1),
      soc: +(
        characters.reduce((s, c) => s + c.social, 0) / characters.length
      ).toFixed(1),
      str: +(
        characters.reduce((s, c) => s + c.strategy, 0) / characters.length
      ).toFixed(1),
    };
  }, [characters]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f2efe9]">
          Stats &amp; Analytics
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Cross-season breakdowns of winners, archetype performance, and roster trends.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="torch-glass rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#a7b5a6] text-xs">
            <span>Seasons Simulated</span>
            <Flame className="h-4 w-4 text-[#C84B22]" />
          </div>
          <p className="text-2xl font-extrabold text-[#f2efe9]">{seasons.length}</p>
          <p className="text-[11px] text-[#a7b5a6]">
            {completedSeasons.length} completed
          </p>
        </div>

        <div className="torch-glass rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#a7b5a6] text-xs">
            <span>Avg Season Length</span>
            <BarChart3 className="h-4 w-4 text-[#D49B2A]" />
          </div>
          <p className="text-2xl font-extrabold text-[#f2efe9]">
            {avgDays} <span className="text-sm font-normal text-[#a7b5a6]">days</span>
          </p>
          <p className="text-[11px] text-[#a7b5a6]">Across recorded runs</p>
        </div>

        <div className="torch-glass rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#a7b5a6] text-xs">
            <span>Total Castaways</span>
            <Users className="h-4 w-4 text-[#4B724D]" />
          </div>
          <p className="text-2xl font-extrabold text-[#f2efe9]">
            {characters.length}
          </p>
          <p className="text-[11px] text-[#a7b5a6]">In your roster</p>
        </div>

        <div className="torch-glass rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-[#a7b5a6] text-xs">
            <span>Alliances Formed</span>
            <Shield className="h-4 w-4 text-[#D49B2A]" />
          </div>
          <p className="text-2xl font-extrabold text-[#f2efe9]">{allianceCount}</p>
          <p className="text-[11px] text-[#a7b5a6]">Active deals</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2">
            <Trophy className="h-3.5 w-3.5 text-[#D49B2A]" />
            Win Rates by Archetype
          </p>
          {archetypeWins.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              Complete at least one season to see archetype win rates.
            </p>
          ) : (
            <div className="space-y-2.5">
              {archetypeWins.map(([arch, wins]) => {
                const pct = Math.round((wins / completedSeasons.length) * 100);
                return (
                  <div key={arch} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#f2efe9] font-medium">{arch}</span>
                      <span className="font-mono text-[#D49B2A]">
                        {wins} win{wins > 1 ? "s" : ""} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#142214] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D49B2A]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="torch-glass rounded-2xl p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
            Roster Stat Averages &amp; Top Winners
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-3 text-center">
              <p className="text-[10px] text-[#a7b5a6]">AVG PHY</p>
              <p className="text-lg font-bold text-[#f2efe9]">{rosterAverages.phy}</p>
            </div>
            <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-3 text-center">
              <p className="text-[10px] text-[#a7b5a6]">AVG SOC</p>
              <p className="text-lg font-bold text-[#f2efe9]">{rosterAverages.soc}</p>
            </div>
            <div className="rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 p-3 text-center">
              <p className="text-[10px] text-[#a7b5a6]">AVG STR</p>
              <p className="text-lg font-bold text-[#f2efe9]">{rosterAverages.str}</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-[#a7b5a6]">Most Frequent Winners</p>
            {topWinners.length === 0 ? (
              <p className="text-xs text-[#a7b5a6]">No winners recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {topWinners.map(([name, wins]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-xl border border-[#4B724D]/30 bg-[#142214]/60 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#f2efe9]">{name}</span>
                    <span className="font-mono text-[#D49B2A]">
                      {wins}x Sole Survivor
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
