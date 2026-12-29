"use client";

import React, { useEffect, useState } from "react";
import { ConfirmModal } from "../ui/ConfirmModal";
import { Search, Plus, Camera, Star, X, Edit3, Trash2, Globe } from "lucide-react";
import ImageCropModal from "./ImageCropModal";

export interface CharacterRecord {
  id: string;
  name: string;
  short_desc: string;
  personality: string;
  physical: number;
  social: number;
  strategy: number;
  tags: string;
  gender?: string;
  ethnicity?: string;
  nationality?: string;
  sexuality?: string;
  hometown?: string;
  age?: number | null;
  is_public?: number;
  image_url: string;
  relationships: string;
}

interface CharactersViewProps {
  isGuest?: boolean;
  onRequireLogin?: () => void;
}

function StarRating({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="grid grid-cols-[64px_auto_34px] items-center gap-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#D49B2A]">
        {label}
      </span>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${label} ${n} of 10`}
            className="p-0.5 transition hover:scale-110"
          >
            <Star
              className={`h-3 w-3 ${
                n <= value
                  ? "text-[#D49B2A] fill-[#D49B2A]"
                  : "text-[#4B724D]/40"
              }`}
            />
          </button>
        ))}
      </div>
      <span className="text-[11px] font-mono font-bold text-[#f2efe9] text-right">
        {value}/10
      </span>
    </div>
  );
}

const ARCHETYPE_DESCRIPTIONS: Record<string, string> = {
  "Physical Threat":
    "Dominates strength and endurance challenges; often targeted early post-merge.",
  "Social Mastermind":
    "Builds deep bonds across tribes and wins jury votes through likability.",
  "Strategic Threat":
    "Masterminds blindsides, splits votes, and orchestrates moves from the shadows.",
  "Challenge Beast":
    "Relies on immunity streaks to survive when their name is on the chopping block.",
  "All-Rounder":
    "Balanced across physical, social, and strategic play with few glaring weaknesses.",
  Underdog:
    "Frequently on the bottom, surviving through scrappiness, idols, and clutch wins.",
  Villain:
    "Embraces cutthroat gameplay, deception, and stirring up camp drama.",
  Hero:
    "Plays with loyalty and honor, earning respect from allies and the jury.",
  "Chaos Agent":
    "Unpredictable wildcard who flips votes and keeps every Tribal Council volatile.",
  Survivalist:
    "Thrives in camp lifeâ€”fire-making, shelter, and enduranceâ€”making them valuable pre-merge.",
};

export default function CharactersView({
  isGuest = false,
  onRequireLogin,
}: CharactersViewProps) {
  const [characters, setCharacters] = useState<CharacterRecord[]>([]);
  const [selected, setSelected] = useState<CharacterRecord | null>(null);
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [castFilter, setCastFilter] = useState("all");
  const [castGroups, setCastGroups] = useState<
    { id: string; name: string; memberIds: string[] }[]
  >([]);
  const [showCastModal, setShowCastModal] = useState(false);
  const [editingCastGroupId, setEditingCastGroupId] = useState<string | null>(
    null
  );
  const [castModalSearch, setCastModalSearch] = useState("");
  const [newCastName, setNewCastName] = useState("");
  const [newCastMemberIds, setNewCastMemberIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState("custom");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Create form state
  const [name, setName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [personality, setPersonality] = useState("");
  const [physical, setPhysical] = useState(5);
  const [social, setSocial] = useState(5);
  const [strategy, setStrategy] = useState(5);
  const [tags, setTags] = useState("");
  const [gender, setGender] = useState("");
  const [ethnicity, setEthnicity] = useState("");
  const [nationality, setNationality] = useState("");
  const [sexuality, setSexuality] = useState("");
  const [hometown, setHometown] = useState("");
  const [age, setAge] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [relMap, setRelMap] = useState<Record<string, string>>({});
  const [relSearch, setRelSearch] = useState("");
  const [relGroupFilter, setRelGroupFilter] = useState<string>("all");
  const [relMutualMap, setRelMutualMap] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (showCreateModal || rawImageUrl) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showCreateModal, rawImageUrl]);

  useEffect(() => {
    try {
      const savedFavs = localStorage.getItem("simvivor_favorite_chars");
      if (savedFavs) setFavoriteIds(JSON.parse(savedFavs));
      const savedCasts = localStorage.getItem("simvivor_cast_groups");
      if (savedCasts) setCastGroups(JSON.parse(savedCasts));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isGuest) return;
    fetch("/api/characters")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.characters)) {
          let list: CharacterRecord[] = data.characters;
          try {
            const savedOrder = localStorage.getItem("simvivor_char_order");
            if (savedOrder) {
              const order: string[] = JSON.parse(savedOrder);
              list = [...list].sort((a, b) => {
                const ia = order.indexOf(a.id);
                const ib = order.indexOf(b.id);
                if (ia === -1 && ib === -1) return 0;
                if (ia === -1) return 1;
                if (ib === -1) return -1;
                return ia - ib;
              });
            }
          } catch {
            // ignore
          }
          setCharacters(list);
          if (list.length > 0) {
            setSelected(list[0]);
          }
        }
      })
      .catch(() => {});
  }, [isGuest]);

  function toggleFavorite(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        localStorage.setItem("simvivor_favorite_chars", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  function handleDropCard(targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    setCharacters((prev) => {
      const fromIdx = prev.findIndex((c) => c.id === draggedId);
      const toIdx = prev.findIndex((c) => c.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      try {
        localStorage.setItem(
          "simvivor_char_order",
          JSON.stringify(next.map((c) => c.id))
        );
      } catch {
        // ignore
      }
      return next;
    });
    setDraggedId(null);
  }

  function handleCreateClick() {
    if (isGuest && onRequireLogin) {
      onRequireLogin();
      return;
    }
    setEditingId(null);
    setName("");
    setShortDesc("");
    setPersonality("");
    setPhysical(5);
    setSocial(5);
    setStrategy(5);
    setTags("");
    setGender("");
    setEthnicity("");
    setNationality("");
    setSexuality("");
    setHometown("");
    setAge("");
    setImageUrl("");
    setRelMap({});
    setRelSearch("");
    setFormError(null);
    setShowCreateModal(true);
  }

  function handleEditClick(c: CharacterRecord) {
    setEditingId(c.id);
    setName(c.name);
    setShortDesc(c.short_desc || "");
    setPersonality(c.personality || "");
    setPhysical(c.physical);
    setSocial(c.social);
    setStrategy(c.strategy);
    setTags(c.tags || "");
    setGender(c.gender || "");
    setEthnicity(c.ethnicity || "");
    setNationality(c.nationality || "");
    setSexuality(c.sexuality || "");
    setHometown(c.hometown || "");
    setAge(c.age ? String(c.age) : "");
    setImageUrl(c.image_url || "");
    setRelSearch("");
    try {
      setRelMap(JSON.parse(c.relationships || "{}"));
    } catch {
      setRelMap({});
    }
    setFormError(null);
    setShowCreateModal(true);
  }

  async function handleTogglePublish(c: CharacterRecord) {
    const nextPublic = !c.is_public;
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          characterId: c.id,
          isPublic: nextPublic,
        }),
      });
      if (!res.ok) return;
      const updated = { ...c, is_public: nextPublic ? 1 : 0 };
      setCharacters((prev) =>
        prev.map((item) => (item.id === c.id ? updated : item))
      );
      setSelected(updated);
    } catch {
      // ignore
    }
  }

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [publishModalChar, setPublishModalChar] = useState<CharacterRecord | null>(null);
  const [publishReason, setPublishReason] = useState("");
  const [pendingCharConfirm, setPendingCharConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);
  async function handleDeleteCharacter(id: string) {
    setConfirmDeleteId(id);
  }

  async function confirmDeleteCharacter() {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/characters/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      const remaining = characters.filter((c) => c.id !== id);
      setCharacters(remaining);
      setSelected(remaining[0] ?? null);
    } catch {
      // ignore
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function handleSaveCharacter(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!name.trim()) {
      setFormError("Please enter a character name.");
      return;
    }

    setSaving(true);
    try {
      const url = editingId
        ? `/api/characters/${editingId}`
        : "/api/characters";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          shortDesc,
          personality,
          physical,
          social,
          strategy,
          tags,
          gender,
          ethnicity,
          nationality,
          sexuality,
          hometown,
          age: age ? Number(age) : null,
          imageUrl,
          relationships: relMap,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to save character.");
        return;
      }

      if (editingId) {
        setCharacters((prev) =>
          prev.map((c) => (c.id === editingId ? data.character : c))
        );
      } else {
        setCharacters((prev) => [data.character, ...prev]);
      }

      if (data.character?.id) {
        const savedId = data.character.id as string;
        const mutualEntries = Object.entries(relMap).filter(
          ([otherId]) => relMutualMap[otherId] !== false
        );
        if (mutualEntries.length > 0) {
          setCharacters((prev) =>
            prev.map((c) => {
              if (relMutualMap[c.id] === false) return c;
              const mirrored = relMap[c.id];
              if (!mirrored) return c;
              const existing =
                typeof c.relationships === "string"
                  ? (() => {
                      try {
                        return JSON.parse(c.relationships) || {};
                      } catch {
                        return {};
                      }
                    })()
                  : c.relationships || {};
              return {
                ...c,
                relationships: { ...existing, [savedId]: mirrored },
              };
            })
          );
          void Promise.all(
            mutualEntries.map(async ([otherId, status]) => {
              const other = characters.find((c) => c.id === otherId);
              if (!other) return;
              const existing =
                typeof other.relationships === "string"
                  ? (() => {
                      try {
                        return JSON.parse(other.relationships) || {};
                      } catch {
                        return {};
                      }
                    })()
                  : other.relationships || {};
              await fetch(`/api/characters/${other.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  relationships: { ...existing, [savedId]: status },
                }),
              });
            })
          );
        }
      }
      setSelected(data.character);
      setShowCreateModal(false);
      setEditingId(null);
      setName("");
      setShortDesc("");
      setPersonality("");
      setPhysical(5);
      setSocial(5);
      setStrategy(5);
      setTags("");
      setImageUrl("");
      setRelMap({});
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleSaveCastGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newCastName.trim() || newCastMemberIds.length === 0) return;
    const next = editingCastGroupId
      ? castGroups.map((g) =>
          g.id === editingCastGroupId
            ? { ...g, name: newCastName.trim(), memberIds: newCastMemberIds }
            : g
        )
      : [
          ...castGroups,
          {
            id: crypto.randomUUID(),
            name: newCastName.trim(),
            memberIds: newCastMemberIds,
          },
        ];
    setCastGroups(next);
    try {
      localStorage.setItem("simvivor_cast_groups", JSON.stringify(next));
    } catch {
      // ignore
    }
    setEditingCastGroupId(null);
    setNewCastName("");
    setNewCastMemberIds([]);
    setShowCastModal(false);
  }

  const activeCastGroup = castGroups.find((g) => g.id === castFilter);

  const filtered = characters
    .filter((c) => {
      const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
      const matchesFav = !favoritesOnly || favoriteIds.includes(c.id);
      const matchesGender =
        genderFilter === "all" || (c.gender || "") === genderFilter;
      const matchesTag =
        tagFilter === "all" || (c.tags || "").includes(tagFilter);
      const matchesCast =
        !activeCastGroup || activeCastGroup.memberIds.includes(c.id);
      return (
        matchesSearch &&
        matchesFav &&
        matchesGender &&
        matchesTag &&
        matchesCast
      );
    })
    .sort((a, b) => {
      if (sortBy === "az") return a.name.localeCompare(b.name);
      if (sortBy === "za") return b.name.localeCompare(a.name);
      if (sortBy === "age-asc") return (a.age ?? 999) - (b.age ?? 999);
      if (sortBy === "age-desc") return (b.age ?? 0) - (a.age ?? 0);
      if (sortBy === "phy") return b.physical - a.physical;
      if (sortBy === "soc") return b.social - a.social;
      if (sortBy === "str") return b.strategy - a.strategy;
      return 0;
    });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
            Characters
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            Create custom castaways, tune ratings, and manage saved casts
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateClick}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2.5 text-xs font-semibold text-white transition"
        >
          <Plus className="h-4 w-4" />
          Create Character
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => setFavoritesOnly(false)}
            className={`rounded-xl border px-3.5 py-2 font-semibold transition ${
              !favoritesOnly
                ? "border-[#D49B2A]/40 bg-[#223A21]/70 text-[#f2efe9]"
                : "border-[#4B724D]/30 bg-[#142214]/50 text-[#a7b5a6]"
            }`}
          >
            My Roster ({characters.length})
          </button>
          <button
            type="button"
            onClick={() => setFavoritesOnly(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-semibold transition ${
              favoritesOnly
                ? "border-[#D49B2A]/60 bg-[#223A21]/80 text-[#D49B2A]"
                : "border-[#4B724D]/30 bg-[#142214]/50 text-[#a7b5a6]"
            }`}
          >
            <Star className="h-3.5 w-3.5 text-[#D49B2A] fill-[#D49B2A]" />
            Favorites ({favoriteIds.length})
          </button>
          {!isGuest && (
            <button
              type="button"
              onClick={() => {
                setEditingCastGroupId(null);
                setNewCastName("");
                setNewCastMemberIds([]);
                setShowCastModal(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#4B724D]/40 bg-[#142214]/60 px-3 py-2 font-medium text-[#D49B2A] hover:border-[#D49B2A] transition"
            >
              + New Cast Group
            </button>
          )}
          {activeCastGroup && (
            <button
              type="button"
              onClick={() => {
                setEditingCastGroupId(activeCastGroup.id);
                setNewCastName(activeCastGroup.name);
                setNewCastMemberIds([...activeCastGroup.memberIds]);
                setShowCastModal(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D49B2A]/40 bg-[#142214]/70 px-3 py-2 font-medium text-[#D49B2A] hover:border-[#D49B2A] transition"
            >
              Edit Group
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search characters..."
              className="torch-input rounded-xl pl-8 pr-3 py-2 text-xs text-[#f2efe9] w-44"
            />
          </div>

          <select
            value={castFilter}
            onChange={(e) => setCastFilter(e.target.value)}
            className="torch-input rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
          >
            <option value="all">All Casts</option>
            {castGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.memberIds.length})
              </option>
            ))}
          </select>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="torch-input rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
          >
            <option value="all">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Non-Binary">Non-Binary</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="torch-input rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
          >
            <option value="all">All Archetypes</option>
            <option value="Physical Threat">Physical Threat</option>
            <option value="Social Mastermind">Social Mastermind</option>
            <option value="Strategic Threat">Strategic Threat</option>
            <option value="Challenge Beast">Challenge Beast</option>
            <option value="All-Rounder">All-Rounder</option>
            <option value="Underdog">Underdog</option>
            <option value="Villain">Villain</option>
            <option value="Hero">Hero</option>
            <option value="Chaos Agent">Chaos Agent</option>
            <option value="Survivalist">Survivalist</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="torch-input rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
          >
            <option value="custom">Sort: Custom Order</option>
            <option value="az">Sort: Name (Aâ€“Z)</option>
            <option value="za">Sort: Name (Zâ€“A)</option>
            <option value="age-asc">Sort: Age (Youngest)</option>
            <option value="age-desc">Sort: Age (Oldest)</option>
            <option value="phy">Sort: Highest Physical</option>
            <option value="soc">Sort: Highest Social</option>
            <option value="str">Sort: Highest Strategy</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {filtered.length === 0 ? (
          <div className="xl:col-span-8 torch-glass rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#f2efe9]">
              No castaways in your roster yet
            </p>
            <p className="text-xs text-[#a7b5a6]">
              Click &ldquo;Create Character&rdquo; to design your first custom
              castaway.
            </p>
          </div>
        ) : (
          <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((c) => {
              const isSelected = selected?.id === c.id;
              const isFav = favoriteIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={() => setDraggedId(c.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropCard(c.id)}
                  onClick={() => setSelected(c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelected(c);
                  }}
                  className={`text-left torch-glass rounded-2xl p-3.5 space-y-3 transition duration-200 flex flex-col cursor-pointer hover:scale-[1.03] hover:-translate-y-1 hover:shadow-[0_0_28px_-4px_rgba(212,155,42,0.45)] ${
                    isSelected
                      ? "border-[#C84B22] ring-1 ring-[#C84B22]/60"
                      : "hover:border-[#D49B2A]/70"
                  }`}
                >
                  {/* Large Square Rounded Portrait */}
                  <div className="relative aspect-square w-full rounded-xl bg-[#142214] border border-[#D49B2A]/40 overflow-hidden flex items-center justify-center text-3xl font-bold text-[#D49B2A]">
                    {c.image_url ? (
                      <img
                        src={c.image_url}
                        alt={c.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      c.name[0]?.toUpperCase()
                    )}
                    <button
                      type="button"
                      onClick={(e) => toggleFavorite(c.id, e)}
                      aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                      className="absolute top-2 right-2 rounded-lg bg-[#0d170e]/80 backdrop-blur-sm p-1.5 border border-[#D49B2A]/30 hover:border-[#D49B2A] transition"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          isFav
                            ? "text-[#D49B2A] fill-[#D49B2A]"
                            : "text-[#a7b5a6]"
                        }`}
                      />
                    </button>
                    {c.tags && (
                      <span className="absolute bottom-2 left-2 rounded-lg bg-[#0d170e]/85 backdrop-blur-sm border border-[#D49B2A]/40 px-2 py-0.5 text-[10px] font-semibold text-[#D49B2A]">
                        {c.tags.split(",")[0].trim()}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#f2efe9] truncate">
                      {c.name}
                    </p>
                    {c.short_desc && (
                      <p className="text-[11px] text-[#a7b5a6] truncate mt-0.5">
                        {c.short_desc}
                      </p>
                    )}
                  </div>

                  {/* Mini Stat Bars */}
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono pt-1 mt-auto">
                    <div>
                      <div className="flex justify-between">
                        <span className="text-[#a7b5a6]">PHY</span>
                        <span className="text-[#D49B2A] font-bold">
                          {c.physical}
                        </span>
                      </div>
                      <div className="mt-1 h-1 rounded-full bg-[#0d170e] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#D49B2A]"
                          style={{ width: `${c.physical * 10}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span className="text-[#a7b5a6]">SOC</span>
                        <span className="text-[#8fb891] font-bold">
                          {c.social}
                        </span>
                      </div>
                      <div className="mt-1 h-1 rounded-full bg-[#0d170e] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#4B724D]"
                          style={{ width: `${c.social * 10}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span className="text-[#a7b5a6]">STR</span>
                        <span className="text-[#C84B22] font-bold">
                          {c.strategy}
                        </span>
                      </div>
                      <div className="mt-1 h-1 rounded-full bg-[#0d170e] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#C84B22]"
                          style={{ width: `${c.strategy * 10}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="xl:col-span-4 torch-glass rounded-2xl p-5 flex items-start justify-center h-fit sticky top-6">
          {selected ? (
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#223A21] border-2 border-[#D49B2A] overflow-hidden text-lg font-bold text-[#D49B2A]">
                    {selected.image_url ? (
                      <img
                        src={selected.image_url}
                        alt={selected.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      selected.name[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#f2efe9] truncate">
                      {selected.name}
                    </p>
                    <p className="text-[11px] text-[#a7b5a6] truncate">
                      {selected.short_desc || "Custom Castaway"}
                    </p>
                  </div>
                </div>

                {!isGuest && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (selected.is_public) {
                          setPendingCharConfirm({
                            title: "Unpublish Character",
                            message: `Remove "${selected.name}" from the Public Library?`,
                            confirmLabel: "Unpublish",
                            onConfirm: () => handleTogglePublish(selected),
                          });
                        } else {
                          setPublishReason("");
                          setPublishModalChar(selected);
                        }
                      }}
                      title={
                        selected.is_public
                          ? "Published in Library (click to unpublish)"
                          : "Publish to Community Library"
                      }
                      className={`rounded-lg border p-1.5 transition ${
                        selected.is_public
                          ? "border-[#4B724D] bg-[#223A21] text-[#8fb891]"
                          : "border-[#4B724D]/50 bg-[#142214]/80 text-[#a7b5a6] hover:text-[#D49B2A]"
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditClick(selected)}
                      title="Edit Character"
                      className="rounded-lg border border-[#4B724D]/50 bg-[#142214]/80 p-1.5 text-[#D49B2A] hover:border-[#D49B2A] transition"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingCharConfirm({
                          title: "Delete Character",
                          message: `Are you sure you want to permanently delete "${selected.name}"?`,
                          confirmLabel: "Delete",
                          danger: true,
                          onConfirm: () => handleDeleteCharacter(selected.id),
                        })
                      }
                      title="Delete Character"
                      className="rounded-lg border border-[#C84B22]/50 bg-[#C84B22]/15 p-1.5 text-[#C84B22] hover:bg-[#C84B22]/30 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Stats Bars */}
              <div className="space-y-2 rounded-xl border border-[#4B724D]/35 bg-[#142214]/65 p-3 text-[11px] font-mono">
                {[
                  { label: "Physical", val: selected.physical, color: "bg-[#D49B2A]" },
                  { label: "Social", val: selected.social, color: "bg-[#4B724D]" },
                  { label: "Strategy", val: selected.strategy, color: "bg-[#C84B22]" },
                ].map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#a7b5a6]">{s.label}</span>
                      <span className="text-[#f2efe9] font-bold">{s.val}/10</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0d170e] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.color}`}
                        style={{ width: `${s.val * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {(selected.gender ||
                selected.ethnicity ||
                selected.nationality ||
                selected.age) && (
                <p className="text-[11px] text-[#a7b5a6]">
                  {[
                    selected.age ? `Age ${selected.age}` : null,
                    selected.gender || null,
                    selected.ethnicity || null,
                    selected.nationality || null,
                    selected.sexuality || null,
                  ]
                    .filter(Boolean)
                    .join(" Â· ")}
                </p>
              )}

              {selected.personality && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#a7b5a6]">
                    Personality
                  </p>
                  <p className="text-xs text-[#a7b5a6] italic leading-relaxed">
                    &ldquo;{selected.personality}&rdquo;
                  </p>
                </div>
              )}

              {selected.tags && (
                <div className="flex flex-wrap gap-1.5">
                  {selected.tags.split(",").map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#4B724D]/50 bg-[#142214]/80 px-2.5 py-0.5 text-[10px] text-[#c4cfc3]"
                    >
                      {t.trim()}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#a7b5a6] self-center">
              Select a castaway to inspect their stats and bio.
            </p>
          )}
        </div>
      </div>

      {/* Create Character Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveCharacter}
            className="torch-glass w-full max-w-6xl rounded-2xl p-6 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#4B724D]/30 pb-3">
              <h2 className="text-lg font-bold text-[#f2efe9]">
                {editingId ? "Edit Character" : "Create Character"}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-[#a7b5a6] hover:text-[#f2efe9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="rounded-xl border border-[#C84B22]/60 bg-[#C84B22]/15 px-3.5 py-2 text-xs text-[#ffd5c8]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              {/* Left: Image Upload + Name + Short Desc + 1-10 Star Ratings */}
              <div className="lg:col-span-4 space-y-4">
                <div className="flex flex-col items-center gap-2">
                  <label className="group relative flex h-28 w-28 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-[#D49B2A]/60 bg-[#142214]/80 overflow-hidden hover:border-[#D49B2A] transition">
                    {imageUrl ? (
                      <>
                        <img
                          src={imageUrl}
                          alt="Preview"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 transition">
                          Change Photo
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[#D49B2A]">
                        <Camera className="h-6 w-6" />
                        <span className="text-[10px] font-medium">Upload</span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setRawImageUrl(imageUrl)}
                      className="rounded-lg border border-[#4B724D]/50 bg-[#142214]/80 px-2.5 py-1 text-[10px] font-medium text-[#D49B2A] hover:border-[#D49B2A] transition"
                    >
                      Adjust / Crop Photo
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Logan"
                    className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                    Occupation
                  </label>
                  <input
                    type="text"
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    placeholder="e.g., Firefighter, Attorney"
                    className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <StarRating
                    label="Physical"
                    value={physical}
                    onChange={setPhysical}
                  />
                  <StarRating
                    label="Social"
                    value={social}
                    onChange={setSocial}
                  />
                  <StarRating
                    label="Strategy"
                    value={strategy}
                    onChange={setStrategy}
                  />
                </div>
              </div>

              {/* Middle: Personality Description + Tags */}
              <div className="lg:col-span-4 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1.5">
                    Add a Short Personality Description
                  </label>
                  <textarea
                    rows={7}
                    value={personality}
                    onChange={(e) => setPersonality(e.target.value)}
                    placeholder="Describe how they play the game, their temperament, and strategy..."
                    className="torch-input w-full rounded-xl px-3 py-2.5 text-xs text-[#f2efe9] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1.5">
                    Archetype / Tag
                  </label>
                  <select
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
                  >
                    <option value="">Select a tag...</option>
                    <option value="Physical Threat">Physical Threat</option>
                    <option value="Social Mastermind">Social Mastermind</option>
                    <option value="Strategic Threat">Strategic Threat</option>
                    <option value="Challenge Beast">Challenge Beast</option>
                    <option value="All-Rounder">All-Rounder</option>
                    <option value="Underdog">Underdog</option>
                    <option value="Villain">Villain</option>
                    <option value="Hero">Hero</option>
                    <option value="Chaos Agent">Chaos Agent</option>
                    <option value="Survivalist">Survivalist</option>
                    <option value="Social Butterfly">Social Butterfly</option>
                    <option value="Silent Assassin">Silent Assassin</option>
                    <option value="Loyal Ally">Loyal Ally</option>
                    <option value="Mastermind">Mastermind</option>
                    <option value="Provider">Provider</option>
                    <option value="Wildcard">Wildcard</option>
                  </select>
                  {tags && ARCHETYPE_DESCRIPTIONS[tags] && (
                    <p className="mt-1.5 text-[11px] text-[#a7b5a6]">
                      {ARCHETYPE_DESCRIPTIONS[tags]}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Age
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="26"
                      className="torch-input w-full rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Gender
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="torch-input w-full rounded-xl px-2 py-2 text-xs text-[#f2efe9]"
                    >
                      <option value="">Select...</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-Binary">Non-Binary</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Ethnicity
                    </label>
                    <input
                      type="text"
                      value={ethnicity}
                      onChange={(e) => setEthnicity(e.target.value)}
                      placeholder="e.g., Asian"
                      className="torch-input w-full rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Nationality
                    </label>
                    <input
                      type="text"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder="e.g., Filipino"
                      className="torch-input w-full rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Sexuality
                    </label>
                    <select
                      value={sexuality}
                      onChange={(e) => setSexuality(e.target.value)}
                      className="torch-input w-full rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
                    >
                      <option value="">Not Specified</option>
                      <option value="Straight">Straight</option>
                      <option value="Gay">Gay</option>
                      <option value="Lesbian">Lesbian</option>
                      <option value="Bisexual">Bisexual</option>
                      <option value="Pansexual">Pansexual</option>
                      <option value="Asexual">Asexual</option>
                      <option value="Queer">Queer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#D49B2A] mb-1">
                      Hometown
                    </label>
                    <input
                      type="text"
                      value={hometown}
                      onChange={(e) => setHometown(e.target.value)}
                      placeholder="e.g., Manila, PH"
                      className="torch-input w-full rounded-xl px-2.5 py-2 text-xs text-[#f2efe9]"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Relationships (Friends, Neutral, Enemies) */}
              <div className="lg:col-span-4 rounded-xl border border-[#4B724D]/40 bg-[#142214]/65 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D49B2A]">
                    Relationships
                  </p>
                  {Object.keys(relMap).length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRelMap({});
                        setRelMutualMap({});
                      }}
                      className="rounded-md border border-[#C84B22]/40 bg-[#C84B22]/15 px-2 py-0.5 text-[10px] font-semibold text-[#f29b7e] hover:bg-[#C84B22]/30 transition"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                {characters.filter((o) => o.id !== editingId).length === 0 ? (
                  <p className="text-xs text-[#a7b5a6] py-8 text-center">
                    No existing characters yet. Once you create more castaways,
                    you can set their relationship statuses here.
                  </p>
                ) : (
                  <>
                    <div className="flex flex-col gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
                        <input
                          type="text"
                          value={relSearch}
                          onChange={(e) => setRelSearch(e.target.value)}
                          placeholder="Search castaways..."
                          className="torch-input w-full rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#f2efe9]"
                        />
                      </div>
                      {castGroups.length > 0 && (
                        <select
                          value={relGroupFilter}
                          onChange={(e) => setRelGroupFilter(e.target.value)}
                          className="torch-input w-full rounded-lg px-2.5 py-1.5 text-xs text-[#f2efe9]"
                        >
                          <option value="all">All Casts</option>
                          {castGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="space-y-2 max-h-56 overflow-y-auto overscroll-contain pr-1">
                      {characters
                        .filter((other) => {
                          if (other.id === editingId) return false;
                          if (
                            !other.name
                              .toLowerCase()
                              .includes(relSearch.toLowerCase())
                          ) {
                            return false;
                          }
                          if (relGroupFilter !== "all") {
                            const grp = castGroups.find(
                              (g) => g.id === relGroupFilter
                            );
                            if (grp && !grp.memberIds.includes(other.id)) {
                              return false;
                            }
                          }
                          return true;
                        })
                        .map((other) => (
                          <div
                            key={other.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#0d170e]/70 px-2.5 py-2 text-xs"
                          >
                            <span className="font-medium text-[#f2efe9] truncate">
                              {other.name}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {(relMap[other.id] ?? "neutral") !== "neutral" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRelMutualMap((prev) => ({
                                      ...prev,
                                      [other.id]: prev[other.id] === false,
                                    }))
                                  }
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                                    relMutualMap[other.id] !== false
                                      ? "border-[#8fb891]/60 bg-[#4B724D]/30 text-[#8fb891]"
                                      : "border-[#4B724D]/40 bg-[#0d170e] text-[#a7b5a6]"
                                  }`}
                                  title="Toggle Mutual vs One-Sided for this relationship"
                                >
                                  {relMutualMap[other.id] !== false
                                    ? "Mutual"
                                    : "1-Sided"}
                                </button>
                              )}
                              <select
                                value={relMap[other.id] ?? "neutral"}
                              onChange={(e) =>
                                setRelMap((prev) => ({
                                  ...prev,
                                  [other.id]: e.target.value,
                                }))
                              }
                              className="torch-input rounded-lg px-2 py-1 text-[11px] text-[#f2efe9]"
                            >
                              <option value="ride-or-die">Ride or Die</option>
                              <option value="secret-alliance">
                                Secret Alliance
                              </option>
                              <option value="close-ally">Close Ally</option>
                              <option value="voting-bloc">Voting Bloc</option>
                              <option value="friend">Friend</option>
                              <option value="friendly">Friendly</option>
                              <option value="trusts">Trusts</option>
                              <option value="working-together">
                                Working Together
                              </option>
                              <option value="showmance">Showmance</option>
                              <option value="mentor-protege">
                                Mentor / Protege
                              </option>
                              <option value="acquaintance">Acquaintance</option>
                              <option value="neutral">Neutral</option>
                              <option value="cautious">Cautious</option>
                              <option value="skeptical">Skeptical</option>
                              <option value="uneasy">Uneasy</option>
                              <option value="annoyed">Annoyed</option>
                              <option value="dislikes">Dislikes</option>
                              <option value="target">Target</option>
                              <option value="rival">Rival</option>
                              <option value="arch-nemesis">Arch-Nemesis</option>
                            </select>
                            </div>
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#4B724D]/30">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 px-4 py-2 text-xs font-medium text-[#c4cfc3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-5 py-2 text-xs font-semibold text-white transition disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Character"}
              </button>
            </div>
          </form>
        </div>
      )}

      {rawImageUrl && (
        <ImageCropModal
          imageSrc={rawImageUrl}
          onCancel={() => setRawImageUrl(null)}
          onConfirm={(cropped) => {
            setImageUrl(cropped);
            setRawImageUrl(null);
          }}
        />
      )}

      {showCastModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleSaveCastGroup}
            className="torch-glass w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f2efe9]">
                {editingCastGroupId ? "Edit Cast Group" : "Create Cast Group"}
              </h3>
              <button
                type="button"
                onClick={() => setShowCastModal(false)}
                className="text-[#a7b5a6] hover:text-[#f2efe9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={newCastName}
              onChange={(e) => setNewCastName(e.target.value)}
              placeholder="Cast name (e.g., Season 4 Cast)"
              className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
            />
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7c8e7b]" />
              <input
                type="text"
                value={castModalSearch}
                onChange={(e) => setCastModalSearch(e.target.value)}
                placeholder="Search characters..."
                className="torch-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#f2efe9]"
              />
            </div>
            <div className="max-h-64 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-2 pr-1">
              {characters
                .filter((c) =>
                  c.name.toLowerCase().includes(castModalSearch.toLowerCase())
                )
                .map((c) => {
                const checked = newCastMemberIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setNewCastMemberIds((prev) =>
                        checked
                          ? prev.filter((id) => id !== c.id)
                          : [...prev, c.id]
                      )
                    }
                    className={`rounded-xl border p-2 text-center space-y-1.5 transition ${
                      checked
                        ? "border-[#D49B2A] bg-[#D49B2A]/20"
                        : "border-[#4B724D]/35 bg-[#142214]/70 hover:border-[#D49B2A]/50"
                    }`}
                  >
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#223A21] border border-[#D49B2A]/40 overflow-hidden text-xs font-bold text-[#f2efe9]">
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
                    <p className="text-[11px] font-semibold text-[#f2efe9] truncate">
                      {c.name}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCastModal(false)}
                className="rounded-xl border border-[#4B724D]/50 px-4 py-2 text-xs text-[#c4cfc3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-semibold text-white"
              >
                Save Cast Group
              </button>
            </div>
          </form>
        </div>
      )}
      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        title="Delete Castaway"
        message="Delete this castaway? This cannot be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={confirmDeleteCharacter}
      />
      {publishModalChar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="torch-glass w-full max-w-md rounded-2xl border border-[#D49B2A]/40 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#f2efe9]">
                Publish to Global Library
              </h3>
              <p className="text-xs text-[#a7b5a6] mt-0.5">
                Submit &ldquo;{publishModalChar.name}&rdquo; to the Public Library for admin approval.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Reason / Note for Admins (Optional)
              </label>
              <textarea
                rows={3}
                value={publishReason}
                onChange={(e) => setPublishReason(e.target.value)}
                placeholder="Why should this castaway be featured in the Public Library?"
                className="torch-input w-full rounded-xl p-3 text-xs text-[#f2efe9]"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishModalChar(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-[#a7b5a6] hover:text-white transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = publishModalChar;
                  setPublishModalChar(null);
                  handleTogglePublish(target);
                }}
                className="rounded-xl bg-[#4B724D] hover:bg-[#5c8a5e] px-4 py-1.5 text-xs font-semibold text-white transition"
              >
                Publish
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingCharConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPendingCharConfirm(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#4B724D]/40 bg-[#0d170e] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#f2efe9]">
                {pendingCharConfirm.title}
              </h3>
              <p className="text-xs text-[#a7b5a6]">
                {pendingCharConfirm.message}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingCharConfirm(null)}
                className="rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#a7b5a6] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  pendingCharConfirm.onConfirm();
                  setPendingCharConfirm(null);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold text-white ${
                  pendingCharConfirm.danger
                    ? "bg-[#C84B22] hover:bg-[#d9562b]"
                    : "bg-[#4B724D] hover:bg-[#5b875d]"
                }`}
              >
                {pendingCharConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
