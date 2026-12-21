"use client";

import React, { useEffect, useMemo, useState } from "react";
import { listSavedSimulations } from "@/lib/activeSimulations";
import { Edit3, Share2, Award, Shield, Users, Camera, Check } from "lucide-react";
import type { CharacterRecord } from "./CharactersView";
import ImageCropModal from "./ImageCropModal";

export default function ProfileView({ username }: { username: string }) {
  const displayName = username || "Strategist";
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [allianceCount, setAllianceCount] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [rawAvatarUrl, setRawAvatarUrl] = useState<string | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [customDisplayName, setCustomDisplayName] = useState(() => {
    if (typeof window === "undefined") return username || "Strategist";
    return localStorage.getItem("simvivor_profile_display_name") || username || "Strategist";
  });
  const [tagline, setTagline] = useState(() => {
    if (typeof window === "undefined") return "Local Strategist";
    return localStorage.getItem("simvivor_profile_tagline") || "Local Strategist";
  });
  const [customUsername, setCustomUsername] = useState(() => {
    if (typeof window === "undefined") return username || "strategist";
    return localStorage.getItem("simvivor_profile_username") || username || "strategist";
  });
  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("simvivor_profile_email") || "";
  });
  const [editNameInput, setEditNameInput] = useState(customDisplayName);
  const [editTaglineInput, setEditTaglineInput] = useState(tagline);
  const [editUsernameInput, setEditUsernameInput] = useState(customUsername);
  const [editEmailInput, setEditEmailInput] = useState(email);
  const [editPasswordInput, setEditPasswordInput] = useState("");
  const seasonsCount = (() => {
    if (typeof window === "undefined") return 0;
    try {
      const histRaw = localStorage.getItem("simvivor_season_history");
      const histCount = histRaw ? (JSON.parse(histRaw) as unknown[]).length : 0;
      const activeCount = listSavedSimulations().length;
      return Math.max(histCount, activeCount);
    } catch {
      return 0;
    }
  })();

  useEffect(() => {
    try {
      const savedAvatar = localStorage.getItem(
        `simvivor_profile_avatar_${displayName}`
      );
      if (savedAvatar) setAvatarUrl(savedAvatar);
      const savedFavs = localStorage.getItem("simvivor_favorite_chars");
      if (savedFavs) setFavoriteIds(JSON.parse(savedFavs));
      const savedAlliances = localStorage.getItem("simvivor_alliances");
      if (savedAlliances) {
        const parsed = JSON.parse(savedAlliances);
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

  const archetype = useMemo(() => {
    if (characters.length === 0) return "Newcomer";
    const avgPhy =
      characters.reduce((s, c) => s + c.physical, 0) / characters.length;
    const avgSoc =
      characters.reduce((s, c) => s + c.social, 0) / characters.length;
    const avgStr =
      characters.reduce((s, c) => s + c.strategy, 0) / characters.length;

    if (avgStr >= avgPhy && avgStr >= avgSoc) return "Strategic Mastermind";
    if (avgSoc >= avgPhy && avgSoc >= avgStr) return "Social Architect";
    return "Challenge Beast";
  }, [characters]);

  const showcaseCast = useMemo(() => {
    const favs = characters.filter((c) => favoriteIds.includes(c.id));
    function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (favs.length > 0 ? favs : characters).slice(0, 3);
  }, [characters, favoriteIds]);

  const achievements = [
    {
      icon: Award,
      title: "First Torch Lit",
      sub: "Created 1st custom castaway",
      unlocked: characters.length >= 1,
    },
    {
      icon: Users,
      title: "Tribe Builder",
      sub: "Created 5+ custom castaways",
      unlocked: characters.length >= 5,
    },
    {
      icon: Shield,
      title: "Alliance Architect",
      sub: "Formed 1st alliance",
      unlocked: allianceCount >= 1,
    },
  ];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
        Profile
      </h1>

      {/* Profile Banner */}
      <div className="torch-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <label className="group relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-2xl bg-[#C84B22] border-2 border-[#D49B2A] overflow-hidden text-2xl font-bold text-white">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              displayName.charAt(0).toUpperCase()
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition">
              <Camera className="h-5 w-5 text-white" />
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </label>
          <div>
            <h2 className="text-xl font-bold text-[#f2efe9]">{customDisplayName}</h2>
            <p className="text-xs text-[#a7b5a6] mt-0.5">
              @{customUsername.toLowerCase()} · {tagline}
            </p>
          </div>
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditNameInput(customDisplayName);
              setEditTaglineInput(tagline);
              setEditUsernameInput(customUsername);
              setEditEmailInput(email);
              setEditPasswordInput("");
              setShowEditModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => {
              const summary = `🔥 ${displayName} (@${username}) — ${archetype} | ${seasonsCount} Seasons Simulated | ${characters.length} Custom Characters | ${allianceCount} Alliances Formed`;
              navigator.clipboard?.writeText(summary).catch(() => {});
              setCopiedCard(true);
              setTimeout(() => setCopiedCard(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 hover:bg-[#1b2e1b] px-3.5 py-2 text-xs font-medium text-[#f2efe9] transition"
          >
            {copiedCard ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Share2 className="h-3.5 w-3.5 text-[#D49B2A]" />
            )}
            {copiedCard ? "Copied Card!" : "Share Strategist Card"}
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            val: String(seasonsCount),
            label: "Seasons Simulated",
            sub: seasonsCount > 0 ? "Completed & active" : "No seasons yet",
          },
          {
            val: String(characters.length),
            label: "Custom Characters",
            sub:
              characters.length > 0
                ? characters
                    .slice(0, 3)
                    .map((c) => c.name)
                    .join(", ")
                : "No characters yet",
          },
          { val: String(allianceCount), label: "Alliances Formed", sub: "Active deals" },
          {
            val: archetype,
            label: "Strategist Archetype",
            sub: "Based on creations",
          },
        ].map((c) => (
          <div key={c.label} className="torch-glass rounded-2xl p-4">
            <p className="text-lg font-bold text-[#D49B2A]">{c.val}</p>
            <p className="text-xs font-semibold text-[#f2efe9] mt-1">
              {c.label}
            </p>
            <p className="text-[11px] text-[#a7b5a6] truncate">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
            Favorite / Showcase Castaways ({showcaseCast.length} / 3)
          </p>
          {showcaseCast.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              Favorite castaways from the Characters tab to showcase them here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {showcaseCast.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#223A21] border border-[#D49B2A]/40 overflow-hidden text-xs font-bold text-[#D49B2A]">
                      {c.image_url ? (
                        <img
                          src={c.image_url}
                          alt={c.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        c.name[0]?.toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-[#f2efe9] truncate">
                        {c.name}
                      </p>
                      <p className="text-[11px] text-[#a7b5a6] truncate">
                        {c.tags || c.short_desc || "Custom Castaway"}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#D49B2A] shrink-0 ml-2">
                    PHY {c.physical} · SOC {c.social} · STR {c.strategy}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-6 torch-glass rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f2efe9]">
            Achievements &amp; Milestones ({unlockedCount} /{" "}
            {achievements.length} Unlocked)
          </p>
          <div className="space-y-2.5 text-xs">
            {achievements.map((a) => {
              const Icon = a.icon;
              function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
                <div
                  key={a.title}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${
                    a.unlocked
                      ? "border-[#D49B2A]/45 bg-[#1c261b]/75"
                      : "border-[#4B724D]/25 bg-[#142214]/40 opacity-55"
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#D49B2A] shrink-0" />
                  <div>
                    <p className="font-semibold text-[#f2efe9]">{a.title}</p>
                    <p className="text-[11px] text-[#a7b5a6]">{a.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {rawAvatarUrl && (
        <ImageCropModal
          imageSrc={rawAvatarUrl}
          onCancel={() => setRawAvatarUrl(null)}
          onConfirm={(cropped) => {
            setAvatarUrl(cropped);
            setRawAvatarUrl(null);
            try {
              localStorage.setItem(
                `simvivor_profile_avatar_${displayName}`,
                cropped
              );
            } catch {
              // ignore
            }
          }}
        />
      )}
      {showEditModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#4B724D]/40 bg-[#0d170e] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#f2efe9]">Edit Profile</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editNameInput}
                  onChange={(e) => setEditNameInput(e.target.value)}
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Title / Tagline
                </label>
                <input
                  type="text"
                  value={editTaglineInput}
                  onChange={(e) => setEditTaglineInput(e.target.value)}
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={editUsernameInput}
                  onChange={(e) => setEditUsernameInput(e.target.value)}
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editEmailInput}
                  onChange={(e) => setEditEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                  New Password (Optional)
                </label>
                <input
                  type="password"
                  value={editPasswordInput}
                  onChange={(e) => setEditPasswordInput(e.target.value)}
                  placeholder="Leave blank to keep current"
                  className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#a7b5a6] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextName = editNameInput.trim() || username || "Strategist";
                  const nextTagline = editTaglineInput.trim() || "Local Strategist";
                  const nextUsername = editUsernameInput.trim() || username || "strategist";
                  const nextEmail = editEmailInput.trim();
                  setCustomDisplayName(nextName);
                  setTagline(nextTagline);
                  setCustomUsername(nextUsername);
                  setEmail(nextEmail);
                  try {
                    localStorage.setItem("simvivor_profile_display_name", nextName);
                    localStorage.setItem("simvivor_profile_tagline", nextTagline);
                    localStorage.setItem("simvivor_profile_username", nextUsername);
                    localStorage.setItem("simvivor_profile_email", nextEmail);
                    if (editPasswordInput.trim()) {
                      localStorage.setItem(
                        "simvivor_profile_password_updated_at",
                        new Date().toISOString()
                      );
                    }
                  } catch {
                    // Ignore storage errors
                  }
                  setEditPasswordInput("");
                  setShowEditModal(false);
                }}
                className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
