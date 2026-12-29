"use client";

import React, { useState, useEffect } from "react";
import { ConfirmModal } from "./ui/ConfirmModal";
import SimulationsView, { type SimulationSetup } from "./dashboard/SimulationsView";
import SeasonHistoryView from "./dashboard/SeasonHistoryView";
import ChallengesView, { CHALLENGE_PROMPTS } from "./dashboard/ChallengesView";
import { LOCATIONS } from "./dashboard/locations";
import StatsAnalyticsView from "./dashboard/StatsAnalyticsView";
import TribalLogView from "./dashboard/TribalLogView";
import CharactersView, { type CharacterRecord } from "./dashboard/CharactersView";
import RelationshipsView from "./dashboard/RelationshipsView";
import AlliancesView from "./dashboard/AlliancesView";
import LibraryView from "./dashboard/LibraryView";
import TribesArchetypesView from "./dashboard/TribesArchetypesView";
import HallOfFameView from "./dashboard/HallOfFameView";
import ProfileView from "./dashboard/ProfileView";
import AdminView from "./dashboard/AdminView";
import HowItWorksView from "./dashboard/HowItWorksView";
import ReportView from "./dashboard/ReportView";
import ActiveSeasonView from "./dashboard/ActiveSeasonView";
import {
  deleteSavedSimulation,
  getActiveSimulationId,
  listSavedSimulations,
  setActiveSimulationId,
  upsertSavedSimulation,
  type SavedSimulationRecord,
} from "@/lib/activeSimulations";
import {
  Search,
  Bell,
  HelpCircle,
  Home,
  PlayCircle,
  History,
  TrendingUp,
  Users,
  Heart,
  Shield,
  BookOpen,
  Flag,
  Crown,
  Package,
  Swords,
  Sparkles,
  MapPin,
  BarChart3,
  ScrollText,
  User,
  Settings,
  Lock,
  Award,
  SlidersHorizontal,
  Plus,
  FileText,
  Shuffle,
  ArrowRight,
  Lightbulb,
  Flame,
  Target,
  Trophy,
  Star,
  LogOut,
  Sliders,
  Database,
  Megaphone,
} from "lucide-react";

interface DashboardOverviewProps {
  username: string;
  isGuest?: boolean;
  onLogout: () => void;
}

const SIDEBAR_GROUPS = [
  {
    label: "PLAY",
    items: [
      { id: "overview", label: "Overview", icon: Home, active: true },
      { id: "simulations", label: "Simulations", icon: PlayCircle },
      { id: "history", label: "Season history", icon: History },
      { id: "challenges", label: "Challenges", icon: Flame },
      { id: "analytics", label: "Analytics", icon: BarChart3 },
      { id: "tribal-log", label: "Tribal Log", icon: ScrollText },
    ],
  },
  {
    label: "CAST",
    items: [
      { id: "characters", label: "Characters", icon: Users },
      { id: "relationships", label: "Relationships", icon: Heart },
      { id: "alliances", label: "Alliances", icon: Shield },
      { id: "library", label: "Library", icon: BookOpen },
      { id: "tribes-archetypes", label: "Archetypes", icon: Flag },
      { id: "hall-of-fame", label: "Hall of Fame", icon: Crown },
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      { id: "profile", label: "Profile", icon: User },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "HELP",
    items: [
      { id: "how-it-works", label: "How it works", icon: HelpCircle },
      { id: "report", label: "Report Issue", icon: Flag },
    ],
  },
];

export default function DashboardOverview({
  username,
  isGuest = false,
  onLogout,
}: DashboardOverviewProps) {
  const [activeNav, setActiveNav] = useState("overview");
  const [pendingSeasonAction, setPendingSeasonAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    role?: string;
  } | null>(null);
  const [userNotifications, setUserNotifications] = useState<
    {
      id: string;
      title: string;
      message: string;
      is_read: number;
      created_at: string;
    }[]
  >([]);
  const [systemAnnouncements, setSystemAnnouncements] = useState<
    { id: string; message: string; created_at: string }[]
  >([]);
  const [appealNotifId, setAppealNotifId] = useState<string | null>(null);
  const [appealText, setAppealText] = useState("");
  const [sentAppeals, setSentAppeals] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isGuest) return;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          if (data.user.role === "admin") {
            setActiveNav("admin");
          }
        }
      })
      .catch(() => { });
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setUserNotifications(data.notifications || []);
          setSystemAnnouncements(data.announcements || []);
        }
      })
      .catch(() => { });
  }, [isGuest]);
  const [autoRandomizeCast, setAutoRandomizeCast] = useState(false);
  const [activeSeasonSetup, setActiveSeasonSetup] =
    useState<SimulationSetup | null>(null);
  const [activeSimulationId, setActiveSimIdState] = useState<string | null>(null);
  const [savedSimulations, setSavedSimulations] = useState<
    SavedSimulationRecord[]
  >([]);
  const [topSearch, setTopSearch] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [rosterChars, setRosterChars] = useState<CharacterRecord[]>([]);
  const [adminCounts, setAdminCounts] = useState({
    pendingLibrary: 0,
    openReports: 0,
  });

  useEffect(() => {
    if (activeNav !== "overview") return;
    fetch("/api/characters")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.characters)) {
          setRosterChars(data.characters);
        }
      })
      .catch(() => { });
  }, [activeNav]);

  useEffect(() => {
    if (currentUser?.role !== "admin") return;
    fetch("/api/admin/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.stats) {
          setAdminCounts({
            pendingLibrary: data.stats.pendingLibrary ?? 0,
            openReports: data.stats.openReports ?? 0,
          });
        }
      })
      .catch(() => { });
  }, [currentUser?.role]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [savedSimSummary, setSavedSimSummary] = useState<{
    seasonName: string;
    day: number;
    remainingCount: number;
    winnerName?: string;
    winnerImage?: string;
    savedAt?: string;
  } | null>(null);
  const [seasonChampions, setSeasonChampions] = useState<
    {
      seasonName: string;
      winnerName: string;
      winnerImage?: string;
      day: number;
      immunityWins: number;
      idolsPlayed: number;
      allianceCount: number;
      relCount: number;
    }[]
  >([]);
  const displayName = username || "Wayne";
  const simScope = isGuest ? "guest" : username || "guest";

  useEffect(() => {
    try {
      const list = listSavedSimulations(simScope);
      setSavedSimulations(list);
      const currentId = getActiveSimulationId(simScope);
      const activeSim =
        list.find((s) => s.id === currentId) ?? list[0] ?? null;
      if (activeSim && activeSim.setup) {
        setActiveSimIdState(activeSim.id);
        setActiveSeasonSetup(activeSim.setup);
        const remainingCount = Array.isArray(activeSim.tribes)
          ? activeSim.tribes.reduce(
            (sum: number, t: { members?: unknown[] }) =>
              sum + (t.members?.length ?? 0),
            0
          )
          : activeSim.setup.tribes?.reduce(
            (sum: number, t: { members?: unknown[] }) =>
              sum + (t.members?.length ?? 0),
            0
          ) ?? 0;
        setSavedSimSummary({
          seasonName:
            activeSim.seasonName ||
            activeSim.setup.seasonName ||
            "Untitled Season",
          day: activeSim.currentDay || (activeSim.round || 1) * 3,
          remainingCount,
          winnerName: activeSim.winner?.name,
          winnerImage: activeSim.winner?.image_url,
          savedAt: activeSim.savedAt,
        });
      } else {
        setSavedSimSummary(null);
      }
    } catch {
      // Ignore malformed saved simulation
    }
    try {
      const histRaw = localStorage.getItem("simvivor_season_history");
      if (histRaw) {
        const list = JSON.parse(histRaw) as {
          seasonName: string;
          winnerName: string | null;
          day: number;
          logs?: string[];
          snapshot?: {
            winner?: { id: string; image_url?: string };
            alliances?: { members: string[] }[];
            relationships?: Record<string, string>;
            logs?: string[];
          };
        }[];
        setSeasonChampions(
          list
            .filter((s) => Boolean(s.winnerName))
            .map((s) => {
              const wName = s.winnerName!;
              const wId = s.snapshot?.winner?.id;
              const allLogs = s.snapshot?.logs || s.logs || [];
              const immunityWins = allLogs.filter(
                (l) =>
                  l.includes(wName) && l.includes("wins Individual Immunity")
              ).length;
              const idolsPlayed = allLogs.filter(
                (l) => l.includes(wName) && l.includes("Idol")
              ).length;
              const allianceCount = wId
                ? (s.snapshot?.alliances || []).filter((a) =>
                  a.members.includes(wId)
                ).length
                : 0;
              const relCount = wId
                ? Object.keys(s.snapshot?.relationships || {}).filter((k) =>
                  k.split("::").includes(wId)
                ).length
                : 0;
              return {
                seasonName: s.seasonName,
                winnerName: wName,
                winnerImage: s.snapshot?.winner?.image_url,
                day: s.day,
                immunityWins,
                idolsPlayed,
                allianceCount,
                relCount,
              };
            })
        );
      }
    } catch {
      // ignore
    }
  }, [activeNav]);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#0d170e] text-[#f2efe9] flex flex-col">
      {/* Night-torch tropical beach background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-500"
          style={{
            filter:
              activeNav === "active-season" && activeSeasonSetup?.locationTheme
                ? "brightness(0.75) contrast(1.05) saturate(0.85)"
                : undefined,
            backgroundImage: `url('${activeNav === "active-season" && activeSeasonSetup?.locationTheme
                ? (
                  LOCATIONS.find(
                    (l) =>
                      l.id === activeSeasonSetup.locationTheme ||
                      l.id.includes(activeSeasonSetup.locationTheme || "")
                  )?.image || "/images/night-beach-bg.jpg"
                )
                : "/images/night-beach-bg.jpg"
              }')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070d0c]/70 via-[#0d1812]/55 to-[#0d170e]/85" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 w-full border-b border-[#4B724D]/25 bg-[#0d170e]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-2.5">
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/images/simvivor-torch.png"
              alt="Simvivor Torch"
              className="h-14 w-auto object-contain"
            />
            <img
              src="/images/simvivor-wordmark.png"
              alt="Simvivor â€” Survivor Simulator"
              className="h-12 w-auto object-contain"
            />
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7c8e7b]" />
              <input
                type="text"
                suppressHydrationWarning
                value={topSearch}
                onChange={(e) => setTopSearch(e.target.value)}
                placeholder="Search simulations, players, leaderboards..."
                className="torch-input w-full rounded-xl pl-9 pr-3.5 py-2 text-xs text-[#f2efe9] placeholder:text-[#7c8e7b]"
              />
              {topSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-[#4B724D]/40 bg-[#0d170e] p-2 shadow-2xl space-y-1 max-h-64 overflow-y-auto">
                  {(() => {
                    const q = topSearch.trim().toLowerCase();
                    const simMatches = savedSimulations.filter((s) =>
                      (s.seasonName || s.setup.seasonName || "")
                        .toLowerCase()
                        .includes(q)
                    );
                    if (simMatches.length === 0) {
                      return (
                        <p className="px-2.5 py-2 text-xs text-[#a7b5a6]">
                          No matching simulations found.
                        </p>
                      );
                    }
                    return simMatches.map((sim) => (
                      <button
                        key={sim.id}
                        type="button"
                        onClick={() => {
                          setActiveSimulationId(sim.id);
                          setActiveSimIdState(sim.id);
                          setActiveSeasonSetup(sim.setup);
                          setActiveNav("active-season");
                          setTopSearch("");
                        }}
                        className="w-full text-left rounded-lg px-2.5 py-2 text-xs hover:bg-[#142214] flex items-center justify-between gap-2 transition"
                      >
                        <span className="font-semibold text-[#f2efe9] truncate">
                          {sim.seasonName ||
                            sim.setup.seasonName ||
                            "Untitled Season"}
                        </span>
                        <span className="text-[10px] text-[#D49B2A] shrink-0">
                          {sim.winner?.name
                            ? `ðŸ† ${sim.winner.name}`
                            : `Day ${sim.currentDay || (sim.round || 1) * 3}`}
                        </span>
                      </button>
                    ));
                  })()}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              suppressHydrationWarning
              onClick={() => setActiveNav("notifications")}
              className="relative rounded-lg p-2 text-[#a7b5a6] hover:bg-[#223A21]/50 hover:text-[#f2efe9] transition"
            >
              <Bell className="h-4 w-4" />
              {userNotifications.some((n) => !n.is_read) && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#C84B22]" />
              )}
            </button>
            <button
              type="button"
              aria-label="Help"
              className="rounded-lg p-2 text-[#a7b5a6] hover:bg-[#223A21]/50 hover:text-[#f2efe9] transition"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-[#4B724D]/30">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C84B22] text-xs font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-[#f2efe9]">
                  {displayName}
                </p>
                <p className="text-[10px] text-[#a7b5a6]">
                  {isGuest ? "Guest Preview" : "Local Strategist"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                title="Log Out"
                className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#142214]/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#a7b5a6] hover:border-[#C84B22]/50 hover:bg-[#C84B22]/15 hover:text-[#f2efe9] transition"
              >
                <LogOut className="h-3.5 w-3.5 text-[#C84B22]" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body: Sidebar + Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-5 py-6">
        {/* Left Sidebar */}
        {activeNav !== "active-season" && (
          <aside className="hidden lg:flex w-56 shrink-0 flex-col torch-glass rounded-2xl p-4 h-fit">
            <nav className="space-y-5">
              {currentUser?.role === "admin" ? (
                <div>
                  <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7c8e7b]">
                    ADMIN
                  </p>
                  <ul className="space-y-1">
                    {[
                      { id: "admin", label: "Overview", icon: Home },
                      { id: "admin-accounts", label: "Users & Roles", icon: Users },
                      {
                        id: "admin-library",
                        label: "Library Queue",
                        icon: BookOpen,
                        badge: adminCounts.pendingLibrary,
                        badgeClass: "bg-[#D49B2A]/20 text-[#f2ca68]",
                      },
                      {
                        id: "admin-reports",
                        label: "Reports & Flags",
                        icon: Flag,
                        badge: adminCounts.openReports,
                        badgeClass: "bg-[#C84B22]/25 text-[#fca5a5]",
                      },
                      {
                        id: "admin-announcements",
                        label: "Announcements",
                        icon: Megaphone,
                      },
                      {
                        id: "admin-rules",
                        label: "Global Rules",
                        icon: Sliders,
                      },
                      {
                        id: "admin-db",
                        label: "Database & Logs",
                        icon: Database,
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive = activeNav === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => setActiveNav(item.id)}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${isActive
                              ? "bg-[#f2efe9] text-[#0d160d] shadow-sm"
                              : "text-[#c4cfc3] hover:bg-[#223A21]/50 hover:text-[#f2efe9]"
                              }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon
                                className={`h-4 w-4 ${isActive ? "text-[#C84B22]" : "text-[#D49B2A]"
                                  }`}
                              />
                              {item.label}
                            </span>
                            {"badge" in item &&
                              typeof item.badge === "number" &&
                              item.badge > 0 && (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${item.badgeClass}`}
                                >
                                  {item.badge}
                                </span>
                              )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-4 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setActiveNav("overview")}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#a7b5a6] hover:bg-[#223A21]/50 hover:text-[#f2efe9] transition"
                    >
                      â† Back to Simvivor App
                    </button>
                  </div>
                </div>
              ) : (
                SIDEBAR_GROUPS.filter(
                  (group) => !(isGuest && group.label === "ACCOUNT")
                ).map((group) => (
                  <div key={group.label}>
                    <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7c8e7b]">
                      {group.label}
                    </p>
                    <ul className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeNav === item.id;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => setActiveNav(item.id)}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${isActive
                                ? "bg-[#f2efe9] text-[#0d160d] shadow-sm"
                                : "text-[#c4cfc3] hover:bg-[#223A21]/50 hover:text-[#f2efe9]"
                                }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon
                                  className={`h-4 w-4 ${isActive ? "text-[#C84B22]" : "text-[#8fa08e]"
                                    }`}
                                />
                                {item.label}
                              </span>
                              {isActive && (
                                <span className="rounded bg-[#C84B22]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#C84B22]">
                                  Active
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </nav>
          </aside>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-5">
          {activeNav === "simulations" ? (
            <SimulationsView
              autoRandomize={autoRandomizeCast}
              onStartRoundByRound={(setup) => {
                setPendingSeasonAction({
                  title: "Start Season",
                  message: `Start "${setup.seasonName || "Untitled Season"}" and enter the simulation?`,
                  confirmLabel: "Start Season",
                  onConfirm: () => {
                    const newId = `sim-${Date.now()}`;
                    try {
                      const nextList = upsertSavedSimulation(
                        {
                          id: newId,
                          setup,
                          seasonName: setup.seasonName,
                          round: 1,
                          currentDay: 1,
                          tribes: setup.tribes,
                          savedAt: new Date().toISOString(),
                        },
                        simScope
                      );
                      setSavedSimulations(nextList);
                    } catch {
                      // Still allow starting the simulation even if localStorage is full
                    }
                    setActiveSimulationId(newId, simScope);
                    setActiveSimIdState(newId);
                    setSavedSimSummary({
                      seasonName: setup.seasonName || "Untitled Season",
                      day: 1,
                      remainingCount: setup.tribes.reduce(
                        (sum, t) => sum + t.members.length,
                        0
                      ),
                    });
                    setActiveSeasonSetup(setup);
                    setActiveNav("active-season");
                  },
                });
              }}
            />
          ) : activeNav === "active-season" ? (
            <ActiveSeasonView
              key={activeSimulationId || "new"}
              setup={activeSeasonSetup}
              simulationId={activeSimulationId}
              simScope={simScope}
              onStartNew={() => {
                setAutoRandomizeCast(false);
                setActiveNav("simulations");
              }}
              onBack={() => setActiveNav("simulations")}
              onDeleteSimulation={() => {
                if (activeSimulationId) {
                  const nextList = deleteSavedSimulation(activeSimulationId, simScope);
                  setSavedSimulations(nextList);
                  const nextActive = nextList[0] ?? null;
                  setActiveSimIdState(nextActive?.id ?? null);
                  setActiveSeasonSetup(nextActive?.setup ?? null);
                } else {
                  setActiveSeasonSetup(null);
                }
              }}
            />
          ) : activeNav === "history" ? (
            <SeasonHistoryView
              onResumeSeason={(snap) => {
                const record = snap as SavedSimulationRecord | undefined;
                setPendingSeasonAction({
                  title: "Resume Season",
                  message: `Resume "${record?.seasonName || "this season"}"?`,
                  confirmLabel: "Resume Season",
                  onConfirm: () => {
                    if (record && record.setup) {
                      const id = record.id || `sim-${Date.now()}`;
                      const withId: SavedSimulationRecord = { ...record, id };
                      const nextList = upsertSavedSimulation(withId, simScope);
                      setSavedSimulations(nextList);
                      setActiveSimulationId(id, simScope);
                      setActiveSimIdState(id);
                      setActiveSeasonSetup(withId.setup);
                    }
                    setActiveNav("active-season");
                  },
                });
              }}
            />
          ) : activeNav === "challenges" ? (
            <ChallengesView onLaunchSetup={() => setActiveNav("simulations")} />
          ) : activeNav === "analytics" ? (
            <StatsAnalyticsView />
          ) : activeNav === "tribal-log" ? (
            <TribalLogView />
          ) : activeNav === "characters" ? (
            <CharactersView
              isGuest={isGuest}
              onRequireLogin={() => setShowLoginModal(true)}
            />
          ) : activeNav === "relationships" ? (
            <RelationshipsView />
          ) : activeNav === "alliances" ? (
            <AlliancesView simScope={simScope} />
          ) : activeNav === "library" ? (
            <LibraryView />
          ) : activeNav === "tribes-archetypes" ? (
            <TribesArchetypesView />
          ) : activeNav === "hall-of-fame" ? (
            <HallOfFameView />
          ) : activeNav === "profile" ? (
            <ProfileView username={displayName} />
          ) : activeNav === "notifications" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9] flex items-center gap-2">
                    <Bell className="h-6 w-6 text-[#D49B2A]" />
                    Notifications
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
                    Moderation updates on your castaways and system
                    announcements.
                  </p>
                </div>
                {userNotifications.some((n) => !n.is_read) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/notifications", { method: "PATCH" });
                      setUserNotifications((prev) =>
                        prev.map((n) => ({ ...n, is_read: 1 }))
                      );
                    }}
                    className="rounded-xl border border-[#4B724D]/50 bg-[#142214]/70 px-3 py-1.5 text-xs text-[#f2efe9] hover:bg-[#223A21] transition"
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              {systemAnnouncements.length > 0 && (
                <div className="torch-glass rounded-2xl p-5 space-y-2.5">
                  <h2 className="text-sm font-bold text-[#D49B2A]">
                    System Announcements
                  </h2>
                  <div className="space-y-2 text-xs">
                    {systemAnnouncements.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-[#D49B2A]/30 bg-[#D49B2A]/10 p-3 flex justify-between gap-3"
                      >
                        <p className="text-[#f2efe9]">{a.message}</p>
                        <span className="text-[10px] text-[#a7b5a6] shrink-0">
                          {a.created_at.slice(0, 16)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="torch-glass rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#f2efe9]">
                  Account Notifications
                </h2>
                {userNotifications.length === 0 ? (
                  <p className="text-xs text-[#a7b5a6]">
                    No notifications yet.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {userNotifications.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-3 space-y-2 ${n.is_read
                          ? "border-white/10 bg-[#142214]/50 text-[#c4cfc3]"
                          : "border-[#C84B22]/40 bg-[#C84B22]/10 text-[#f2efe9]"
                          }`}
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-semibold">{n.title}</p>
                            <p className="text-[#c4cfc3] mt-0.5">{n.message}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span className="text-[10px] text-[#a7b5a6]">
                              {n.created_at.slice(0, 16)}
                            </span>
                            {sentAppeals[n.id] ? (
                              <span className="text-[10px] text-[#8fb891] font-medium">
                                Sent to Admin
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setAppealNotifId(
                                    appealNotifId === n.id ? null : n.id
                                  );
                                  setAppealText("");
                                }}
                                className="rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2 py-0.5 text-[10px] text-[#f2ca68] hover:bg-[#D49B2A]/25 transition"
                              >
                                Ask Why
                              </button>
                            )}
                          </div>
                        </div>

                        {appealNotifId === n.id && (
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              value={appealText}
                              onChange={(e) => setAppealText(e.target.value)}
                              placeholder="Ask the admin why or request a review..."
                              className="torch-input flex-1 rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                if (!appealText.trim()) return;
                                const res = await fetch("/api/notifications", {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    targetName: n.title,
                                    reason: `${appealText.trim()} (Re: ${n.message})`,
                                  }),
                                });
                                if (res.ok) {
                                  setSentAppeals((prev) => ({
                                    ...prev,
                                    [n.id]: true,
                                  }));
                                  setAppealNotifId(null);
                                  setAppealText("");
                                }
                              }}
                              className="rounded-lg bg-[#C84B22] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#d9562b] transition"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeNav === "settings" ? (
            null
          ) : activeNav.startsWith("admin") && currentUser?.role === "admin" ? (
            <AdminView
              currentUserId={currentUser.id}
              activeTab={
                activeNav === "admin-accounts"
                  ? "accounts"
                  : activeNav === "admin-library"
                    ? "library"
                    : activeNav === "admin-rules"
                      ? "rules"
                      : activeNav === "admin-reports"
                        ? "reports"
                        : activeNav === "admin-announcements"
                          ? "announcements"
                          : activeNav === "admin-db"
                            ? "database"
                            : "overview"
              }
              onNavigateTab={(tab) =>
                setActiveNav(tab === "overview" ? "admin" : `admin-${tab}`)
              }
            />
          ) : activeNav === "how-it-works" ? (
            <HowItWorksView onStartSim={() => setActiveNav("simulations")} />
          ) : activeNav === "report" ? (
            <ReportView username={displayName} isGuest={isGuest} />
          ) : (
            <>
              {/* Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
                    Overview
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
                    Welcome back, {displayName} Â· Track active simulations, quick
                    actions, and roster insights.
                  </p>
                </div>
              </div>

              {/* 4 Quick Action Buttons */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    isGuest ? setShowLoginModal(true) : setActiveNav("characters")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/45 bg-[#142214]/75 px-4 py-3 text-xs font-semibold text-[#f2efe9] hover:border-[#D49B2A]/60 transition"
                >
                  <Plus className="h-4 w-4 text-[#D49B2A]" />
                  Add Character
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoRandomizeCast(false);
                    setActiveNav("simulations");
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-3 text-xs font-semibold text-white shadow-lg shadow-[#C84B22]/25 transition"
                >
                  <FileText className="h-4 w-4" />
                  New Simulation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoRandomizeCast(true);
                    setActiveNav("simulations");
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/45 bg-[#142214]/75 px-4 py-3 text-xs font-semibold text-[#f2efe9] hover:border-[#D49B2A]/60 transition"
                >
                  <Shuffle className="h-4 w-4 text-[#D49B2A]" />
                  Random Cast
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNav("active-season")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#4B724D]/45 bg-[#142214]/75 px-4 py-3 text-xs font-semibold text-[#f2efe9] hover:border-[#D49B2A]/60 transition"
                >
                  Resume Season
                  <ArrowRight className="h-4 w-4 text-[#D49B2A]" />
                </button>
              </div>

              {/* Roster Insight Banner */}
              <div className="rounded-xl border border-[#D49B2A]/35 bg-[#D49B2A]/12 px-4 py-3 flex items-center gap-3 text-xs text-[#f2efe9]">
                <Lightbulb className="h-4 w-4 text-[#D49B2A] shrink-0" />
                <p>
                  <span className="font-semibold text-[#D49B2A]">
                    Roster Insight:
                  </span>{" "}
                  {rosterChars.length === 0 ? (
                    "Create castaways to unlock roster insights."
                  ) : (
                    (() => {
                      const count = rosterChars.length;
                      const avgPhy = (
                        rosterChars.reduce((s, c) => s + c.physical, 0) / count
                      ).toFixed(1);
                      const avgSoc = (
                        rosterChars.reduce((s, c) => s + c.social, 0) / count
                      ).toFixed(1);
                      const avgStr = (
                        rosterChars.reduce((s, c) => s + c.strategy, 0) / count
                      ).toFixed(1);
                      const topThreat = [...rosterChars].sort(
                        (a, b) =>
                          b.physical +
                          b.social +
                          b.strategy -
                          (a.physical + a.social + a.strategy)
                      )[0];
                      return `${count} castaways ready Â· Avg stats: ${avgPhy} PHY / ${avgSoc} SOC / ${avgStr} STR Â· Top overall threat: ${topThreat.name} (${topThreat.physical + topThreat.social + topThreat.strategy}/30).`;
                    })()
                  )}
                </p>
              </div>

              {/* Main 2-Column Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Left Column (8 cols) */}
                <div className="xl:col-span-8 space-y-5">
                  {/* Active Simulation Card */}
                  <div className="torch-glass rounded-2xl p-5 space-y-4">
                    <div>
                      <h2 className="text-base font-bold text-[#f2efe9]">
                        Active Simulations ({savedSimulations.length})
                      </h2>
                      <p className="text-xs text-[#a7b5a6] mt-0.5">
                        {savedSimulations.length > 0
                          ? "Switch between or resume any of your active seasons."
                          : "No active season running"}
                      </p>
                    </div>

                    {savedSimulations.length > 0 ? (
                      <div className="space-y-3">
                        {savedSimulations.map((sim) => {
                          const remCount = Array.isArray(sim.tribes)
                            ? sim.tribes.reduce(
                              (sum, t) => sum + (t.members?.length ?? 0),
                              0
                            )
                            : sim.setup.tribes?.reduce(
                              (sum, t) => sum + (t.members?.length ?? 0),
                              0
                            ) ?? 0;
                          const simDay = sim.currentDay || (sim.round || 1) * 3;
                          const isCurrent = sim.id === activeSimulationId;
                          return (
                            <div
                              key={sim.id}
                              className={`rounded-xl border ${isCurrent
                                ? "border-[#D49B2A]/60"
                                : "border-[#4B724D]/30"
                                } bg-[#142214]/70 p-4 flex flex-wrap items-center justify-between gap-4`}
                            >
                              <div className="space-y-1">
                                <p className="text-sm font-bold text-[#f2efe9]">
                                  {sim.seasonName ||
                                    sim.setup.seasonName ||
                                    "Untitled Season"}
                                </p>
                                <p className="text-xs text-[#a7b5a6]">
                                  {sim.winner?.name
                                    ? `ðŸ† Sole Survivor: ${sim.winner.name}`
                                    : `Day ${simDay} Â· ${remCount} castaways remaining`}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const name =
                                      sim.seasonName ||
                                      sim.setup.seasonName ||
                                      "this season";
                                    setPendingSeasonAction({
                                      title: "Resume Season",
                                      message: `Resume "${name}"?`,
                                      confirmLabel: "Resume Season",
                                      onConfirm: () => {
                                        setActiveSimulationId(sim.id, simScope);
                                        setActiveSimIdState(sim.id);
                                        setActiveSeasonSetup(sim.setup);
                                        setActiveNav("active-season");
                                      },
                                    });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-semibold text-white transition"
                                >
                                  Resume Season
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const name =
                                      sim.seasonName ||
                                      sim.setup.seasonName ||
                                      "this simulation";
                                    setPendingSeasonAction({
                                      title: "Delete Simulation",
                                      message: `Are you sure you want to delete "${name}"? This cannot be undone.`,
                                      confirmLabel: "Delete",
                                      danger: true,
                                      onConfirm: () => {
                                        const nextList = deleteSavedSimulation(
                                          sim.id,
                                          simScope
                                        );
                                        setSavedSimulations(nextList);
                                        if (sim.id === activeSimulationId) {
                                          const nextActive =
                                            nextList[0] ?? null;
                                          setActiveSimIdState(
                                            nextActive?.id ?? null
                                          );
                                          setActiveSeasonSetup(
                                            nextActive?.setup ?? null
                                          );
                                        }
                                      },
                                    });
                                  }}
                                  className="rounded-xl border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10 transition"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#4B724D]/30 bg-[#142214]/50 p-5 flex flex-wrap items-center justify-between gap-4">
                        <p className="text-xs text-[#a7b5a6]">
                          Start a new simulation to begin tracking castaways and
                          tribal councils.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveNav("simulations")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2 text-xs font-semibold text-white transition"
                        >
                          New Simulation
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Character of the Moment */}
                  <div className="torch-glass rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-[#D49B2A] fill-[#D49B2A]" />
                      <h2 className="text-base font-bold text-[#f2efe9]">
                        Character of the Moment
                      </h2>
                    </div>
                    {savedSimSummary?.winnerName ? (
                      <div className="space-y-2.5">
                        <div className="rounded-xl border border-[#D49B2A]/35 bg-[#D49B2A]/10 p-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-10 w-10 rounded-full overflow-hidden border border-[#D49B2A] bg-[#142214] flex items-center justify-center text-xs font-bold text-[#f2ca68] shrink-0">
                              {savedSimSummary.winnerImage ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={savedSimSummary.winnerImage}
                                  alt={savedSimSummary.winnerName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                savedSimSummary.winnerName[0]?.toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#f2ca68] truncate">
                                {savedSimSummary.winnerName}
                              </p>
                              <p className="text-xs text-[#c4cfc3] mt-0.5 truncate">
                                Sole Survivor of{" "}
                                <strong className="text-[#f2efe9]">
                                  {savedSimSummary.seasonName}
                                </strong>{" "}
                                (Day {savedSimSummary.day})
                              </p>
                            </div>
                          </div>
                          <span className="rounded-full border border-[#D49B2A]/40 bg-[#D49B2A]/20 px-2.5 py-1 text-[10px] font-bold uppercase text-[#f2ca68] shrink-0">
                            Champion
                          </span>
                        </div>
                        {seasonChampions.filter(
                          (c) => c.seasonName !== savedSimSummary.seasonName
                        ).length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {seasonChampions
                                .filter(
                                  (c) =>
                                    c.seasonName !== savedSimSummary.seasonName
                                )
                                .slice(0, 4)
                                .map((c) => (
                                  <div
                                    key={`${c.seasonName}-${c.winnerName}`}
                                    className="rounded-xl border border-white/10 bg-[#142214]/60 p-3 text-xs space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <div className="h-7 w-7 rounded-full overflow-hidden border border-[#D49B2A]/50 bg-[#142214] flex items-center justify-center text-[10px] font-bold text-[#f2ca68] shrink-0">
                                          {c.winnerImage ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                              src={c.winnerImage}
                                              alt={c.winnerName}
                                              className="h-full w-full object-cover"
                                            />
                                          ) : (
                                            c.winnerName[0]?.toUpperCase()
                                          )}
                                        </div>
                                        <span className="font-semibold text-[#f2efe9] truncate">
                                          {c.winnerName}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-[#a7b5a6] shrink-0">
                                        {c.seasonName} Â· Day {c.day}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-[#a7b5a6]">
                                      {c.immunityWins} Immunity Â· {c.idolsPlayed}{" "}
                                      Idols Â· {c.allianceCount} Alliances Â·{" "}
                                      {c.relCount} Relationships
                                    </p>
                                  </div>
                                ))}
                            </div>
                          )}
                      </div>
                    ) : (
                      <p className="text-xs text-[#a7b5a6]">
                        Create castaways and run a season to highlight your top
                        competitor here.
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Column (4 cols) */}
                <div className="xl:col-span-4 space-y-5">
                  {/* Weekly Challenge Prompt */}
                  {(() => {
                    const weekIdx =
                      Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000)) %
                      CHALLENGE_PROMPTS.length;
                    const weeklyPrompt = CHALLENGE_PROMPTS[weekIdx];
                    return (
                      <div className="torch-glass rounded-2xl p-5 space-y-3.5">
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-[#C84B22]" />
                          <h2 className="text-sm font-bold text-[#f2efe9]">
                            Weekly Challenge Prompt
                          </h2>
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-[#D49B2A]">
                            {weeklyPrompt.title}
                          </p>
                          <p className="mt-1 text-xs text-[#a7b5a6] leading-relaxed">
                            {weeklyPrompt.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#D49B2A]">
                            +{weeklyPrompt.points} Predictor Points
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              isGuest
                                ? setShowLoginModal(true)
                                : setActiveNav("simulations")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 text-xs font-semibold text-white transition"
                          >
                            Try Setup
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* Guest Login Required Modal */}
      {showLoginModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
        >
          <div className="torch-glass w-full max-w-sm rounded-2xl p-6 text-center space-y-4">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#D49B2A]/40 bg-[#C84B22]/20">
              <Lock className="h-5 w-5 text-[#D49B2A]" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#f2efe9]">
                Login Required
              </h3>
              <p className="mt-1 text-xs text-[#a7b5a6] leading-relaxed">
                You are currently browsing as a Guest. Sign in or create a local
                account to create and save custom castaways.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLoginModal(false)}
                className="flex-1 rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 px-4 py-2.5 text-xs font-medium text-[#c4cfc3] hover:text-[#f2efe9] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-2.5 text-xs font-semibold text-white transition"
              >
                Sign In / Sign Up
              </button>
            </div>
          </div>
        </div>
      )}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#4B724D]/40 bg-[#0d170e] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#f2efe9]">Log Out?</h3>
              <p className="text-xs text-[#a7b5a6]">
                Are you sure you want to log out of your account? Your saved
                simulations will remain in local storage.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="rounded-lg border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#a7b5a6] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="rounded-lg bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
      {pendingSeasonAction && (
        <ConfirmModal
          open={true}
          danger={Boolean(pendingSeasonAction.danger)}
          title={pendingSeasonAction.title}
          message={pendingSeasonAction.message}
          confirmLabel={pendingSeasonAction.confirmLabel}
          onConfirm={() => {
            const fn = pendingSeasonAction.onConfirm;
            setPendingSeasonAction(null);
            fn();
          }}
          onCancel={() => setPendingSeasonAction(null)}
        />
      )}
    </div>
  );
}
