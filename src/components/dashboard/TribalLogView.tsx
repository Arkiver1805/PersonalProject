"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ScrollText, Search, Flame, ShieldAlert } from "lucide-react";
import { listSavedSimulations } from "@/lib/activeSimulations";

interface TribalEntry {
  id: string;
  seasonName: string;
  day: number;
  bootedName: string;
  summary: string;
  isIdolPlay?: boolean;
  isBlindside?: boolean;
}

export default function TribalLogView() {
  const [entries, setEntries] = useState<TribalEntry[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "idol" | "blindside">("all");

  useEffect(() => {
    const collected: TribalEntry[] = [];
    try {
      const histRaw = localStorage.getItem("simvivor_season_history");
      if (histRaw) {
        const parsed = JSON.parse(histRaw);
        if (Array.isArray(parsed)) {
          for (const s of parsed) {
            const sName = s.seasonName || "Untitled Season";
            const elim = Array.isArray(s.eliminated) ? s.eliminated : [];
            elim.forEach((e: { id?: string; name?: string; day?: number; note?: string; idolPlayed?: boolean; blindside?: boolean }, idx: number) => {
              collected.push({
                id: `${s.id || sName}-hist-${idx}`,
                seasonName: sName,
                day: e.day || idx + 1,
                bootedName: e.name || "Unknown Castaway",
                summary: e.note || `${e.name || "Castaway"} was voted out at Tribal Council.`,
                isIdolPlay: Boolean(e.idolPlayed),
                isBlindside: Boolean(e.blindside),
              });
            });
          }
        }
      }

      const active = listSavedSimulations();
      for (const sim of active) {
        const sName = sim.setup?.seasonName || "Active Season";
        const state = sim as unknown as { eliminated?: Array<{ name?: string; day?: number; note?: string }> };
        if (Array.isArray(state.eliminated)) {
          state.eliminated.forEach((e, idx) => {
            collected.push({
              id: `${sim.id}-act-${idx}`,
              seasonName: sName,
              day: e.day || idx + 1,
              bootedName: e.name || "Unknown Castaway",
              summary: e.note || `${e.name || "Castaway"} was voted out at Tribal Council.`,
            });
          });
        }
      }
    } catch {
      // ignore
    }
    setEntries(collected);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (filter === "idol" && !e.isIdolPlay) return false;
      if (filter === "blindside" && !e.isBlindside) return false;
      if (!q) return true;
      return (
        e.bootedName.toLowerCase().includes(q) ||
        e.seasonName.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [entries, query, filter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f2efe9]">
          Tribal Council Log
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Searchable voting history, eliminations, and idol plays across your simulated seasons.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#a7b5a6]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search castaway, season, or vote..."
            className="torch-input rounded-xl pl-9 pr-3 py-2 text-xs text-[#f2efe9] w-full"
          />
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              { id: "all", label: "All" },
              { id: "idol", label: "Idol Plays" },
              { id: "blindside", label: "Blindsides" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-[#C84B22] text-white"
                  : "border border-[#4B724D]/40 bg-[#142214]/60 text-[#a7b5a6] hover:text-[#f2efe9]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="torch-glass rounded-2xl p-8 text-center space-y-2">
          <ScrollText className="h-6 w-6 text-[#D49B2A] mx-auto" />
          <p className="text-sm font-semibold text-[#f2efe9]">
            No Tribal Council entries found
          </p>
          <p className="text-xs text-[#a7b5a6]">
            Simulate Tribal Councils in a season to build your voting history log.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="torch-glass rounded-2xl p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-[#142214] border border-[#4B724D]/40 flex items-center justify-center shrink-0">
                  {entry.isIdolPlay ? (
                    <ShieldAlert className="h-4 w-4 text-[#D49B2A]" />
                  ) : (
                    <Flame className="h-4 w-4 text-[#C84B22]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#f2efe9] truncate">
                    {entry.bootedName}{" "}
                    <span className="font-normal text-[#a7b5a6]">
                      Â· {entry.seasonName}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#a7b5a6] truncate">
                    {entry.summary}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] text-[#D49B2A] shrink-0">
                Day {entry.day}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
