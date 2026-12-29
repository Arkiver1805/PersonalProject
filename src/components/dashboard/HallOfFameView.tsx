"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Crown, Star, Trophy } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";

interface SeasonWinnerRecord {
  id?: string;
  seasonName?: string;
  day?: number;
  winner?: { id?: string; name?: string; tags?: string; image_url?: string; avatar_url?: string } | null;
}

export default function HallOfFameView() {
  const [seasons, setSeasons] = useState<SeasonWinnerRecord[]>([]);
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const histRaw = localStorage.getItem("simvivor_season_history");
      if (histRaw) {
        const parsed = JSON.parse(histRaw);
        if (Array.isArray(parsed)) setSeasons(parsed);
      }
      const favRaw = localStorage.getItem("simvivor_favorite_chars");
      if (favRaw) {
        const parsed = JSON.parse(favRaw);
        if (Array.isArray(parsed)) setFavoriteIds(parsed);
      }
    } catch {
      // ignore
    }

    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) setCharacters(data.characters);
      })
      .catch(() => {});
  }, []);

  const winners = useMemo(
    () => seasons.filter((s) => Boolean(s.winner?.name)),
    [seasons]
  );

  const fanFavorites = useMemo(
    () => characters.filter((c) => favoriteIds.includes(c.id)),
    [characters, favoriteIds]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f2efe9]">
          Hall of Fame
        </h1>
        <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
          Celebrating Sole Survivors, fan favorites, and legends across your save history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2">
            <Crown className="h-3.5 w-3.5 text-[#D49B2A]" />
            Sole Survivors ({winners.length})
          </p>
          {winners.length === 0 ? (
            <div className="py-6 text-center space-y-1.5">
              <Trophy className="h-6 w-6 text-[#D49B2A]/70 mx-auto" />
              <p className="text-xs text-[#a7b5a6]">
                No Sole Survivors crowned yet. Complete a season to induct your first winner.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {winners.map((s, idx) => (
                <div
                  key={s.id || idx}
                  className="flex items-center justify-between rounded-xl border border-[#D49B2A]/40 bg-[#142214]/75 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#f2efe9]">{s.winner?.name}</p>
                    <p className="text-[11px] text-[#a7b5a6]">
                      {s.seasonName || `Season ${idx + 1}`} Â· {s.winner?.tags || "Sole Survivor"}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#D49B2A]">
                    Day {s.day || 39}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9] flex items-center gap-2">
            <Star className="h-3.5 w-3.5 text-[#D49B2A]" />
            Fan Favorites ({fanFavorites.length})
          </p>
          {fanFavorites.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              Star castaways in Characters or Showcase to feature them here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {fanFavorites.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-[#4B724D]/35 bg-[#142214]/70 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-[#223A21] border border-[#4B724D]/50 overflow-hidden flex items-center justify-center shrink-0 font-bold text-[#f2efe9]">
                      {(c as { image_url?: string; avatar_url?: string }).image_url || c.avatar_url ? (
                        <img
                          src={(c as { image_url?: string; avatar_url?: string }).image_url || c.avatar_url}
                          alt={c.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        c.name.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#f2efe9] truncate">{c.name}</p>
                      <p className="text-[11px] text-[#a7b5a6] truncate">
                        {c.tags || c.short_desc || "Fan Favorite"}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#D49B2A] shrink-0 ml-2">
                    PHY {c.physical} Â· SOC {c.social} Â· STR {c.strategy}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
