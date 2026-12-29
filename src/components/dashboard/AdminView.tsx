"use client";

import React, { useEffect, useState } from "react";
import { ConfirmModal, Toast } from "../ui/ConfirmModal";
import {
  Shield,
  Users,
  UserCheck,
  Trash2,
  RefreshCw,
  Plus,
  Download,
  KeyRound,
  Ban,
  CheckCircle2,
  X,
  Star,
  Database,
  Sliders,
  BookOpen,
  Search,
  Flag,
  Megaphone,
} from "lucide-react";

interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  role: string;
  disabled: number;
  last_login_at: string | null;
  created_at: string;
  character_count: number;
}

interface AdminStats {
  totalUsers: number;
  totalCharacters: number;
  activeSessions: number;
  publicLibraryItems: number;
  dbSizeBytes: number;
}

interface LibraryItem {
  id: string;
  name: string;
  short_desc?: string;
  personality?: string;
  image_url?: string;
  gender?: string;
  age?: number | null;
  ethnicity?: string;
  physical: number;
  social: number;
  strategy: number;
  tags: string;
  library_status: string;
  is_featured: number;
  created_at: string;
  creator_username: string | null;
}

interface AuditLogRow {
  id: string;
  action: string;
  target: string;
  created_at: string;
  admin_username: string | null;
}

interface EngineRules {
  preMerge: { physical: number; social: number; strategic: number; chaos: number };
  merge: { physical: number; social: number; strategic: number; chaos: number };
  ftc: { physical: number; social: number; strategic: number; chaos: number };
  thresholds: { highThreat: number; underRadarEquity: number; goatEquity: number };
}

interface ReportRow {
  id: string;
  reporter_username: string;
  target_type: string;
  target_name: string;
  reason: string;
  status: string;
  created_at: string;
}

interface AnnouncementRow {
  id: string;
  audience: string;
  message: string;
  created_at: string;
  admin_username: string | null;
}

type AdminTab =
  | "overview"
  | "accounts"
  | "library"
  | "rules"
  | "reports"
  | "announcements"
  | "database";

export default function AdminView({
  currentUserId,
  activeTab = "overview",
  onNavigateTab,
}: {
  currentUserId: string;
  activeTab?: AdminTab;
  onNavigateTab?: (tab: AdminTab) => void;
}) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalCharacters: 0,
    activeSessions: 0,
    publicLibraryItems: 0,
    dbSizeBytes: 0,
  });
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [broadcastAudience, setBroadcastAudience] = useState("all");
  const [reportFilter, setReportFilter] = useState<
    "all" | "open" | "resolved" | "dismissed"
  >("all");
  const [engineRules, setEngineRules] = useState<EngineRules | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "user">("all");

  // Modals & Drawer
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"user" | "admin">("user");

  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");

  const [drawerUser, setDrawerUser] = useState<AdminUserRow | null>(null);
  const [drawerChars, setDrawerChars] = useState<
    { id: string; name: string; physical: number; social: number; strategy: number }[]
  >([]);
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    title: string;
    reporter_username?: string;
  } | null>(null);
  const [replyMessage, setReplyMessage] = useState(
    "Thank you for your report. An administrator has reviewed it."
  );
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<AdminUserRow | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activityMetric, setActivityMetric] = useState<
    "simulations" | "newCasts" | "signups"
  >("simulations");
  const [activity7d, setActivity7d] = useState<
    { date: string; simulations: number; newCasts: number; signups: number }[]
  >([]);
  const [castBalance, setCastBalance] = useState<{
    highThreat: number;
    underTheRadar: number;
    balanced: number;
    goat: number;
    avgPhy: string;
    avgSoc: string;
    avgStr: string;
    tableCounts: {
      users: number;
      characters: number;
      seasons: number;
      auditLogs: number;
    };
  } | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  }

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load admin data");
      setUsers(data.users || []);
      setActivity7d(data.activity7d || []);
      setCastBalance(data.castBalance || null);
      setStats(
        data.stats || {
          totalUsers: 0,
          totalCharacters: 0,
          activeSessions: 0,
          publicLibraryItems: 0,
          dbSizeBytes: 0,
        }
      );
      setLibraryItems(data.libraryItems || []);
      setAuditLogs(data.auditLogs || []);
      setReports(data.reports || []);
      setAnnouncements(data.announcements || []);
      setEngineRules(data.engineRules || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function openUserDrawer(u: AdminUserRow) {
    setDrawerUser(u);
    setDrawerChars([]);
    try {
      const res = await fetch(
        `/api/admin/overview?userDetails=${encodeURIComponent(u.id)}`
      );
      const data = await res.json();
      setDrawerChars(data.characters || []);
    } catch {
      // ignore
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_user",
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create account");
      return;
    }
    setShowCreateModal(false);
    setNewUsername("");
    setNewEmail("");
    setNewPassword("");
    setNewRole("user");
    loadOverview();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reset_password",
        userId: resetTarget.id,
        newPassword: resetPasswordVal,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to reset password");
      return;
    }
    setResetTarget(null);
    setResetPasswordVal("");
    loadOverview();
  }

  async function toggleRole(targetId: string, currentRole: string) {
    const nextRole = currentRole === "admin" ? "user" : "admin";
    await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: targetId, role: nextRole }),
    });
    loadOverview();
  }

  async function toggleDisabled(targetId: string, currentDisabled: number) {
    await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_disabled",
        userId: targetId,
        disabled: !currentDisabled,
      }),
    });
    loadOverview();
  }

  async function deleteUser(targetId: string) {
    await fetch(`/api/admin/overview?userId=${encodeURIComponent(targetId)}`, {
      method: "DELETE",
    });
    setConfirmDeleteUser(null);
    showToast("User account deleted.");
    loadOverview();
  }

  async function moderateCharacter(
    characterId: string,
    updates: { library_status?: string; is_featured?: number }
  ) {
    await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "moderate_character",
        characterId,
        ...updates,
      }),
    });
    loadOverview();
  }

  async function saveEngineRules() {
    if (!engineRules) return;
    await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_engine_rules",
        rules: engineRules,
      }),
    });
    loadOverview();
  }

  async function updateReportStatus(reportId: string, status: string) {
    await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_report", reportId, status }),
    });
    loadOverview();
  }

  async function sendAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!broadcastMsg.trim()) return;
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send_announcement",
        message: broadcastMsg,
        audience: broadcastAudience,
      }),
    });
    if (res.ok) {
      setBroadcastMsg("");
      loadOverview();
    }
  }

  async function seedSampleData() {
    await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "seed_sample_data" }),
    });
    loadOverview();
  }

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (
      searchQuery.trim() &&
      !u.username.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !u.email.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9] flex items-center gap-2">
            <Shield className="h-6 w-6 text-[#D49B2A]" />
            Admin Panel
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#a7b5a6]">
            Manage user accounts, moderate public castaways, configure engine
            rules, and inspect database logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3 py-2 text-xs font-semibold text-white transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Account
          </button>
          <a
            href="/api/admin/overview?export=json"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214]/70 px-3 py-2 text-xs text-[#f2efe9] hover:bg-[#223A21] transition"
          >
            <Download className="h-3.5 w-3.5 text-[#D49B2A]" />
            Export DB
          </a>
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214]/70 px-3 py-2 text-xs text-[#f2efe9] hover:bg-[#223A21] transition"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* TAB 0: SYSTEM OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Registered Users
              </p>
              <p className="mt-1 text-2xl font-bold text-[#f2efe9]">
                {stats.totalUsers}
              </p>
              <p className="text-[10px] text-[#8fb891] mt-0.5">
                Active local accounts
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4 border border-[#D49B2A]/30">
              <p className="text-[11px] uppercase tracking-wider text-[#D49B2A]">
                Pending Library
              </p>
              <p className="mt-1 text-2xl font-bold text-[#f2ca68]">
                {
                  libraryItems.filter((i) => i.library_status !== "approved")
                    .length
                }
              </p>
              <p className="text-[10px] text-[#a7b5a6] mt-0.5">
                Items awaiting review
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4 border border-[#C84B22]/30">
              <p className="text-[11px] uppercase tracking-wider text-[#C84B22]">
                Open Reports
              </p>
              <p className="mt-1 text-2xl font-bold text-[#f2efe9]">
                {reports.filter((r) => r.status === "open").length}
              </p>
              <p className="text-[10px] text-[#a7b5a6] mt-0.5">
                Flagged items
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                SQLite DB Size
              </p>
              <p className="mt-1 text-2xl font-bold text-[#8fb891]">
                {(stats.dbSizeBytes / 1024).toFixed(1)} KB
              </p>
              <p className="text-[10px] text-[#8fb891] mt-0.5">
                Database healthy Â· WAL mode
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            <div className="xl:col-span-2 space-y-5">
              {/* Moderation & Reports Inbox */}
              <div className="torch-glass rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    Moderation &amp; Reports Inbox
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigateTab?.("reports")}
                    className="text-[11px] text-[#D49B2A] hover:underline"
                  >
                    View All â†’
                  </button>
                </div>
                {reports.filter((r) => r.status === "open").length === 0 &&
                libraryItems.filter((i) => i.library_status !== "approved")
                  .length === 0 ? (
                  <p className="text-xs text-[#a7b5a6] py-4 text-center">
                    Inbox is clear â€” no pending moderation items or open reports.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {reports
                      .filter((r) => r.status === "open")
                      .slice(0, 3)
                      .map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#142214]/60 p-3"
                        >
                          <div>
                            <p className="font-semibold text-[#f2efe9]">
                              {r.target_name} Â·{" "}
                              <span className="text-[#D49B2A] font-normal">
                                Flagged by {r.reporter_username}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#a7b5a6]">
                              {r.reason}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateReportStatus(r.id, "resolved")}
                              className="rounded-lg bg-[#4B724D]/40 px-2.5 py-1 text-[10px] text-[#f2efe9]"
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateReportStatus(r.id, "dismissed")}
                              className="rounded-lg bg-white/5 px-2.5 py-1 text-[10px] text-[#a7b5a6]"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Send Broadcast Notice */}
              <form
                onSubmit={sendAnnouncement}
                className="torch-glass rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[#D49B2A]" />
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    Send Broadcast Notice
                  </h2>
                </div>
                <textarea
                  rows={2}
                  value={broadcastMsg}
                  onChange={(e) => setBroadcastMsg(e.target.value)}
                  placeholder="Enter announcement text to broadcast to all players..."
                  className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={broadcastAudience}
                    onChange={(e) => setBroadcastAudience(e.target.value)}
                    className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
                  >
                    <option value="all">All Users</option>
                    <option value="admins">Admins Only</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-1.5 text-xs font-semibold text-white transition"
                  >
                    Send Announcement
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-5">
              {/* Global Engine Defaults */}
              {engineRules && (
                <div className="torch-glass rounded-2xl p-5 space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    Global Engine Defaults
                  </h2>
                  <div className="space-y-1.5 text-[#c4cfc3]">
                    <p className="flex justify-between">
                      <span>Pre-Merge:</span>
                      <span className="font-mono">
                        PHY {engineRules.preMerge.physical}% Â· SOC{" "}
                        {engineRules.preMerge.social}% Â· STR{" "}
                        {engineRules.preMerge.strategic}%
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span>Merge:</span>
                      <span className="font-mono">
                        PHY {engineRules.merge.physical}% Â· SOC{" "}
                        {engineRules.merge.social}% Â· STR{" "}
                        {engineRules.merge.strategic}%
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span>FTC Jury:</span>
                      <span className="font-mono">
                        PHY {engineRules.ftc.physical}% Â· SOC{" "}
                        {engineRules.ftc.social}% Â· STR{" "}
                        {engineRules.ftc.strategic}%
                      </span>
                    </p>
                    <p className="flex justify-between">
                      <span>High Threat:</span>
                      <span className="font-mono text-[#D49B2A]">
                        &ge; {engineRules.thresholds.highThreat}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab?.("rules")}
                    className="w-full rounded-xl border border-[#4B724D]/50 bg-[#142214]/70 py-1.5 text-xs font-medium text-[#f2efe9] hover:bg-[#223A21] transition"
                  >
                    Edit Rules
                  </button>
                </div>
              )}

              {/* System Audit Log */}
              <div className="torch-glass rounded-2xl p-5 space-y-3 text-xs">
                <h2 className="text-sm font-bold text-[#f2efe9]">
                  System Audit Log
                </h2>
                <div className="space-y-1.5">
                  {auditLogs.slice(0, 4).map((log) => {
                    const libMatch = libraryItems.find(
                      (i) => i.id === log.target
                    );
                    const userMatch = users.find((u) => u.id === log.target);
                    const targetLabel =
                      libMatch?.name || userMatch?.username || null;
                    const formatAction = () => {
                      const act = log.action.toUpperCase();
                      if (act.includes("FEATURE")) {
                        return targetLabel
                          ? `Featured "${targetLabel}" in Public Library`
                          : "Featured a character in Public Library";
                      }
                      if (act.includes("UNFEATURE")) {
                        return targetLabel
                          ? `Unfeatured "${targetLabel}" in Public Library`
                          : "Unfeatured a character in Public Library";
                      }
                      if (act.includes("APPROVE")) {
                        return targetLabel
                          ? `Approved "${targetLabel}" for Public Library`
                          : "Approved a character for Public Library";
                      }
                      if (act.includes("REJECT")) {
                        return targetLabel
                          ? `Rejected "${targetLabel}" from Public Library`
                          : "Rejected a character from Public Library";
                      }
                      if (act.includes("RULE") || act.includes("WEIGHT")) {
                        return "Updated Global Merge weights";
                      }
                      if (act.includes("BAN")) {
                        return targetLabel
                          ? `Banned user "${targetLabel}"`
                          : "Banned a user";
                      }
                      if (act.includes("ROLE")) {
                        return targetLabel
                          ? `Updated role for "${targetLabel}"`
                          : "Updated user role";
                      }
                      const readable = log.action
                        .replace(/_/g, " ")
                        .toLowerCase()
                        .replace(/^\w/, (c) => c.toUpperCase());
                      return targetLabel
                        ? `${readable}: "${targetLabel}"`
                        : readable;
                    };
                    return (
                      <div
                        key={log.id}
                        className="flex items-center justify-between text-[11px] text-[#c4cfc3]"
                      >
                        <span className="truncate pr-2">{formatAction()}</span>
                        <span className="text-[10px] text-[#a7b5a6] shrink-0">
                          {log.created_at.slice(11, 16)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab?.("database")}
                  className="text-[11px] text-[#D49B2A] hover:underline"
                >
                  View All Audit Logs â†’
                </button>
              </div>
            </div>
          </div>

          {/* Bottom 2-Column Analytics Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
            {/* Left Card: 7-Day Platform Activity */}
            <div className="torch-glass rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#f2efe9]">
                    7-Day Platform Activity
                  </h2>
                  <p className="text-[11px] text-[#a7b5a6]">
                    Daily counts from local SQLite database
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-[#4B724D]/35 bg-[#0d170e]/70 p-1 text-[10px]">
                  {(
                    [
                      { id: "simulations", label: "Simulations" },
                      { id: "newCasts", label: "New Casts" },
                      { id: "signups", label: "Signups" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActivityMetric(m.id)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                        activityMetric === m.id
                          ? "bg-[#D49B2A] text-[#0c120d]"
                          : "text-[#a7b5a6] hover:text-[#f2efe9]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-36 flex items-end justify-between gap-2 pt-4">
                {(() => {
                  const maxVal = Math.max(
                    1,
                    ...activity7d.map((d) => d[activityMetric])
                  );
                  return activity7d.map((d) => {
                    const val = d[activityMetric];
                    const pct = Math.max(6, Math.round((val / maxVal) * 100));
                    return (
                      <div
                        key={d.date}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className="text-[10px] font-mono text-[#f2ca68]">
                          {val}
                        </span>
                        <div
                          className="w-full max-w-[32px] rounded-t-lg transition-all"
                          style={{
                            height: `${pct}%`,
                            background:
                              "linear-gradient(180deg, #D49B2A 0%, #4B724D 100%)",
                          }}
                        />
                        <span className="text-[9px] text-[#a7b5a6]">
                          {d.date}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Right Card: Database Cast Balance */}
            <div className="torch-glass rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#f2efe9]">
                  Database Cast Balance
                </h2>
                <p className="text-[11px] text-[#a7b5a6]">
                  Threat classification distribution across all castaways
                </p>
              </div>
              {castBalance ? (
                <>
                  {(() => {
                    const total = Math.max(
                      1,
                      castBalance.highThreat +
                        castBalance.underTheRadar +
                        castBalance.balanced +
                        castBalance.goat
                    );
                    const segs = [
                      {
                        label: "High Threat",
                        count: castBalance.highThreat,
                        color: "#C84B22",
                      },
                      {
                        label: "Under-the-Radar",
                        count: castBalance.underTheRadar,
                        color: "#38BDF8",
                      },
                      {
                        label: "Balanced",
                        count: castBalance.balanced,
                        color: "#4B724D",
                      },
                      {
                        label: "Goat",
                        count: castBalance.goat,
                        color: "#D49B2A",
                      },
                    ];
                    return (
                      <div className="space-y-2.5">
                        <div className="h-4 w-full rounded-full overflow-hidden flex bg-[#0d170e]">
                          {segs.map((s) =>
                            s.count > 0 ? (
                              <div
                                key={s.label}
                                style={{
                                  width: `${(s.count / total) * 100}%`,
                                  backgroundColor: s.color,
                                }}
                                title={`${s.label}: ${s.count}`}
                              />
                            ) : null
                          )}
                        </div>
                        <div className="flex flex-wrap gap-3 text-[11px]">
                          {segs.map((s) => (
                            <span
                              key={s.label}
                              className="inline-flex items-center gap-1.5 text-[#c4cfc3]"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: s.color }}
                              />
                              {s.label}:{" "}
                              <strong className="text-[#f2efe9]">
                                {s.count}
                              </strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="rounded-xl bg-[#142214]/70 border border-[#4B724D]/30 p-2.5 text-center">
                      <p className="text-[10px] text-[#a7b5a6]">Avg PHY</p>
                      <p className="text-sm font-bold text-[#f2ca68]">
                        {castBalance.avgPhy}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#142214]/70 border border-[#4B724D]/30 p-2.5 text-center">
                      <p className="text-[10px] text-[#a7b5a6]">Avg SOC</p>
                      <p className="text-sm font-bold text-[#f2ca68]">
                        {castBalance.avgSoc}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#142214]/70 border border-[#4B724D]/30 p-2.5 text-center">
                      <p className="text-[10px] text-[#a7b5a6]">Avg STR</p>
                      <p className="text-sm font-bold text-[#f2ca68]">
                        {castBalance.avgStr}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10 text-[10px] text-[#a7b5a6]">
                    <span className="font-semibold text-[#f2efe9]">
                      Database Tables:
                    </span>
                    <span className="rounded-full bg-[#142214] border border-white/10 px-2 py-0.5">
                      Users: {castBalance.tableCounts.users}
                    </span>
                    <span className="rounded-full bg-[#142214] border border-white/10 px-2 py-0.5">
                      Characters: {castBalance.tableCounts.characters}
                    </span>
                    <span className="rounded-full bg-[#142214] border border-white/10 px-2 py-0.5">
                      Seasons: {castBalance.tableCounts.seasons}
                    </span>
                    <span className="rounded-full bg-[#142214] border border-white/10 px-2 py-0.5">
                      Audit Logs: {castBalance.tableCounts.auditLogs}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#a7b5a6]">Loading cast balance...</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW / ACCOUNTS */}
      {activeTab === "accounts" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-bold text-[#f2efe9]">
                {stats.totalUsers}
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Total Characters
              </p>
              <p className="mt-1 text-2xl font-bold text-[#D49B2A]">
                {stats.totalCharacters}
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Active Sessions
              </p>
              <p className="mt-1 text-2xl font-bold text-[#8fb891]">
                {stats.activeSessions}
              </p>
            </div>
            <div className="torch-glass rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#a7b5a6]">
                Public Library Items
              </p>
              <p className="mt-1 text-2xl font-bold text-[#f2ca68]">
                {stats.publicLibraryItems}
              </p>
            </div>
          </div>

          <div className="torch-glass rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#D49B2A]" />
                <h2 className="text-sm font-bold text-[#f2efe9]">
                  Registered Accounts
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#a7b5a6] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search user or email..."
                    className="torch-input rounded-lg pl-8 pr-3 py-1 text-xs text-[#f2efe9] w-48"
                  />
                </div>
                <div className="inline-flex rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 p-0.5 text-[11px]">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "admin", label: "Admins" },
                      { id: "user", label: "Users" },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setRoleFilter(pill.id)}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        roleFilter === pill.id
                          ? "bg-[#C84B22] text-white"
                          : "text-[#a7b5a6] hover:text-[#f2efe9]"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#4B724D]/30 text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    <th className="py-2 pr-3">Username</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Characters</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === currentUserId;
                    return (
                      <tr key={u.id} className="text-[#c4cfc3]">
                        <td className="py-2.5 pr-3 font-semibold text-[#f2efe9]">
                          <button
                            type="button"
                            onClick={() => openUserDrawer(u)}
                            className="hover:text-[#D49B2A] underline-offset-2 hover:underline text-left"
                          >
                            {u.username}
                          </button>
                          {isSelf && (
                            <span className="ml-1.5 text-[10px] text-[#D49B2A]">
                              (you)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">{u.email}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              u.role === "admin"
                                ? "border-[#D49B2A]/40 bg-[#D49B2A]/15 text-[#f2ca68]"
                                : "border-[#4B724D]/40 bg-[#142214]/70 text-[#a7b5a6]"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              u.disabled
                                ? "border-red-500/40 bg-red-500/15 text-red-300"
                                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            }`}
                          >
                            {u.disabled ? "Suspended" : "Active"}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono">
                          {u.character_count}
                        </td>
                        <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setResetTarget(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2 py-1 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition"
                          >
                            <KeyRound className="h-3 w-3 text-[#D49B2A]" />
                            Reset Password
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => toggleRole(u.id, u.role)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2 py-1 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <UserCheck className="h-3 w-3 text-[#D49B2A]" />
                            {u.role === "admin" ? "Revoke Admin" : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => toggleDisabled(u.id, u.disabled)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2 py-1 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Ban className="h-3 w-3 text-[#D49B2A]" />
                            {u.disabled ? "Enable" : "Suspend"}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setConfirmDeleteUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1 text-[10px] text-red-300 hover:bg-red-500/20 transition disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: LIBRARY MODERATION */}
      {activeTab === "library" && (
        <div className="torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#D49B2A]" />
            <h2 className="text-sm font-bold text-[#f2efe9]">
              Public Castaway Library Moderation
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-left text-xs">
              <thead>
                <tr className="border-b border-[#4B724D]/30 text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  <th className="py-2 pr-3 w-[24%]">Castaway</th>
                  <th className="py-2 pr-3 w-[16%]">Creator</th>
                  <th className="py-2 pr-3 w-[18%]">Stats</th>
                  <th className="py-2 pr-3 w-[14%]">Status</th>
                  <th className="py-2 text-right w-[28%]">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {libraryItems.map((item) => (
                  <tr key={item.id} className="text-[#c4cfc3]">
                    <td className="py-2.5 pr-3 font-semibold text-[#f2efe9]">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="hover:text-[#D49B2A] hover:underline underline-offset-2 text-left"
                      >
                        {item.name}
                      </button>
                      {item.is_featured === 1 && (
                        <span className="ml-1.5 rounded bg-[#D49B2A]/20 px-1.5 py-0.5 text-[9px] text-[#f2ca68]">
                          Featured
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {item.creator_username || "Unknown"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">
                      P:{item.physical} S:{item.social} ST:{item.strategy}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          item.library_status === "approved"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-red-500/40 bg-red-500/15 text-red-300"
                        }`}
                      >
                        {item.library_status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-[#f2efe9] hover:bg-white/10 transition"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          moderateCharacter(item.id, {
                            library_status:
                              item.library_status === "approved"
                                ? "rejected"
                                : "approved",
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2 py-1 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition"
                      >
                        <CheckCircle2 className="h-3 w-3 text-[#8fb891]" />
                        {item.library_status === "approved"
                          ? "Reject"
                          : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          moderateCharacter(item.id, {
                            is_featured: item.is_featured ? 0 : 1,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2 py-1 text-[10px] text-[#f2ca68] hover:bg-[#D49B2A]/25 transition"
                      >
                        <Star className="h-3 w-3" />
                        {item.is_featured ? "Unfeature" : "Feature"}
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: GLOBAL ENGINE RULES */}
      {activeTab === "rules" && engineRules && (
        <div className="torch-glass rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#D49B2A]" />
              <h2 className="text-sm font-bold text-[#f2efe9]">
                Global Engine Rules &amp; Threat Thresholds
              </h2>
            </div>
            <button
              type="button"
              onClick={saveEngineRules}
              className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              Save Global Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {(["preMerge", "merge", "ftc"] as const).map((phaseKey) => (
              <div
                key={phaseKey}
                className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 space-y-2.5"
              >
                <p className="font-bold text-[#f2efe9] uppercase tracking-wider text-[11px]">
                  {phaseKey === "preMerge"
                    ? "Pre-Merge Weights"
                    : phaseKey === "merge"
                      ? "Merge Weights"
                      : "FTC Weights"}
                </p>
                {(["physical", "social", "strategic", "chaos"] as const).map(
                  (stat) => (
                    <div key={stat} className="flex items-center justify-between">
                      <span className="capitalize text-[#c4cfc3]">{stat}</span>
                      <input
                        type="number"
                        value={engineRules[phaseKey][stat]}
                        onChange={(e) =>
                          setEngineRules({
                            ...engineRules,
                            [phaseKey]: {
                              ...engineRules[phaseKey],
                              [stat]: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="torch-input w-16 rounded px-2 py-1 text-right text-xs text-[#f2efe9]"
                      />
                    </div>
                  )
                )}
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#4B724D]/40 bg-[#142214]/70 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                High Threat Threshold
              </p>
              <input
                type="number"
                step="0.1"
                value={engineRules.thresholds.highThreat}
                onChange={(e) =>
                  setEngineRules({
                    ...engineRules,
                    thresholds: {
                      ...engineRules.thresholds,
                      highThreat: Number(e.target.value) || 0,
                    },
                  })
                }
                className="torch-input w-full rounded px-2.5 py-1.5 text-xs text-[#f2efe9]"
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                Under-the-Radar Equity
              </p>
              <input
                type="number"
                step="0.1"
                value={engineRules.thresholds.underRadarEquity}
                onChange={(e) =>
                  setEngineRules({
                    ...engineRules,
                    thresholds: {
                      ...engineRules.thresholds,
                      underRadarEquity: Number(e.target.value) || 0,
                    },
                  })
                }
                className="torch-input w-full rounded px-2.5 py-1.5 text-xs text-[#f2efe9]"
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6] mb-1">
                Goat Equity Cutoff
              </p>
              <input
                type="number"
                step="0.1"
                value={engineRules.thresholds.goatEquity}
                onChange={(e) =>
                  setEngineRules({
                    ...engineRules,
                    thresholds: {
                      ...engineRules.thresholds,
                      goatEquity: Number(e.target.value) || 0,
                    },
                  })
                }
                className="torch-input w-full rounded px-2.5 py-1.5 text-xs text-[#f2efe9]"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REPORTS */}
      {activeTab === "reports" && (
        <div className="torch-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#D49B2A]" />
              <h2 className="text-sm font-bold text-[#f2efe9]">
                User &amp; Content Reports
              </h2>
            </div>
            <div className="inline-flex rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 p-0.5 text-[11px]">
              {(["all", "open", "resolved", "dismissed"] as const).map(
                (pill) => (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setReportFilter(pill)}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                      reportFilter === pill
                        ? "bg-[#C84B22] text-white"
                        : "text-[#a7b5a6] hover:text-[#f2efe9]"
                    }`}
                  >
                    {pill}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {reports.filter(
              (r) => reportFilter === "all" || r.status === reportFilter
            ).length === 0 ? (
              <p className="text-[#a7b5a6] py-6 text-center">
                No {reportFilter === "all" ? "" : reportFilter} reports found.
              </p>
            ) : (
              reports
                .filter(
                  (r) => reportFilter === "all" || r.status === reportFilter
                )
                .map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#142214]/60 p-3.5"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#f2efe9]">
                        <span className="uppercase text-[10px] text-[#D49B2A] mr-1.5">
                          [{r.target_type}]
                        </span>
                        {r.target_name}
                      </p>
                      <p className="text-[#c4cfc3]">{r.reason}</p>
                      <p className="text-[10px] text-[#a7b5a6]">
                        Reported by {r.reporter_username} Â·{" "}
                        {r.created_at.slice(0, 16)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          r.status === "open"
                            ? "border-[#D49B2A]/40 bg-[#D49B2A]/15 text-[#f2ca68]"
                            : r.status === "resolved"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-zinc-500/40 bg-zinc-500/15 text-zinc-300"
                        }`}
                      >
                        {r.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTarget({
                            id: r.id,
                            title: r.title,
                            reporter_username: r.reporter_username,
                          });
                          setReplyMessage(
                            "Thank you for your report. An administrator has reviewed it."
                          );
                        }}
                        className="rounded-lg border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-2.5 py-1 text-[10px] text-[#D49B2A] hover:bg-[#D49B2A]/25 transition"
                      >
                        Reply
                      </button>
                      {r.status !== "resolved" && (
                        <button
                          type="button"
                          onClick={() => updateReportStatus(r.id, "resolved")}
                          className="rounded-lg border border-[#4B724D]/40 bg-[#142214]/70 px-2.5 py-1 text-[10px] text-[#f2efe9] hover:bg-[#223A21] transition"
                        >
                          Resolve
                        </button>
                      )}
                      {r.status !== "dismissed" && (
                        <button
                          type="button"
                          onClick={() => updateReportStatus(r.id, "dismissed")}
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-[#a7b5a6] hover:text-white transition"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS */}
      {activeTab === "announcements" && (
        <div className="space-y-4">
          <form
            onSubmit={sendAnnouncement}
            className="torch-glass rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#D49B2A]" />
              <h2 className="text-sm font-bold text-[#f2efe9]">
                Send Broadcast Notice
              </h2>
            </div>
            <textarea
              rows={3}
              value={broadcastMsg}
              onChange={(e) => setBroadcastMsg(e.target.value)}
              placeholder="Enter announcement text to broadcast to all players..."
              className="torch-input w-full rounded-xl px-3 py-2 text-xs text-[#f2efe9]"
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={broadcastAudience}
                onChange={(e) => setBroadcastAudience(e.target.value)}
                className="torch-input rounded-lg px-3 py-1.5 text-xs text-[#f2efe9]"
              >
                <option value="all">All Users</option>
                <option value="admins">Admins Only</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-4 py-1.5 text-xs font-semibold text-white transition"
              >
                Send Announcement
              </button>
            </div>
          </form>

          <div className="torch-glass rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#f2efe9]">
              Broadcast History
            </h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-[#a7b5a6]">No announcements sent yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-white/10 bg-[#142214]/60 p-3 flex justify-between gap-3"
                  >
                    <div>
                      <p className="text-[#f2efe9]">{a.message}</p>
                      <p className="text-[10px] text-[#a7b5a6] mt-0.5">
                        Audience: {a.audience} Â· By {a.admin_username || "admin"}
                      </p>
                    </div>
                    <span className="text-[10px] text-[#a7b5a6] shrink-0">
                      {a.created_at.slice(0, 16)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: DATABASE & LOGS */}
      {activeTab === "database" && (
        <div className="space-y-4">
          <div className="torch-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-[#D49B2A]" />
              <div>
                <p className="text-sm font-bold text-[#f2efe9]">
                  SQLite Database Health
                </p>
                <p className="text-xs text-[#a7b5a6]">
                  Size: {(stats.dbSizeBytes / 1024).toFixed(1)} KB Â· WAL Mode
                  Active
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={seedSampleData}
                className="rounded-xl border border-[#D49B2A]/40 bg-[#D49B2A]/15 px-3 py-2 text-xs font-semibold text-[#f2ca68] hover:bg-[#D49B2A]/25 transition"
              >
                Seed Sample Data
              </button>
              <a
                href="/api/admin/overview?export=json"
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3 py-2 text-xs font-semibold text-white transition"
              >
                Download JSON Backup
              </a>
            </div>
          </div>

          <div className="torch-glass rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#f2efe9]">
              Recent Admin Audit Log
            </h2>
            <div className="space-y-1.5 text-xs max-h-80 overflow-y-auto">
              {auditLogs.length === 0 ? (
                <p className="text-[#a7b5a6]">No admin actions recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-lg border border-white/5 bg-[#142214]/50 px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold text-[#D49B2A]">
                        {log.action}
                      </span>{" "}
                      <span className="text-[#c4cfc3]">{log.target}</span>
                    </div>
                    <span className="text-[10px] text-[#a7b5a6]">
                      {log.admin_username || "admin"} Â·{" "}
                      {log.created_at.slice(0, 16)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE ACCOUNT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreateUser}
            className="torch-glass w-full max-w-md rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f2efe9]">
                Create Local Account
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#a7b5a6] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <input
                type="text"
                required
                placeholder="Username"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="torch-input w-full rounded-lg px-3 py-2 text-[#f2efe9]"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="torch-input w-full rounded-lg px-3 py-2 text-[#f2efe9]"
              />
              <input
                type="password"
                required
                placeholder="Password (min 4 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="torch-input w-full rounded-lg px-3 py-2 text-[#f2efe9]"
              />
              <select
                value={newRole}
                onChange={(e) =>
                  setNewRole(e.target.value as "user" | "admin")
                }
                className="torch-input w-full rounded-lg px-3 py-2 text-[#f2efe9]"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  moderateCharacter(previewItem.id, {
                    is_featured: previewItem.is_featured ? 0 : 1,
                  });
                  setPreviewItem(null);
                }}
                className="rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3 py-1.5 text-xs font-semibold text-[#f2ca68]"
              >
                {previewItem.is_featured ? "Unfeature" : "Feature"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-[#4B724D]/40 px-3 py-1.5 text-xs text-[#a7b5a6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#C84B22] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleResetPassword}
            className="torch-glass w-full max-w-sm rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#f2efe9]">
                Reset Password: {resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-[#a7b5a6] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="password"
              required
              placeholder="New password (min 4 chars)"
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              className="torch-input w-full rounded-lg px-3 py-2 text-xs text-[#f2efe9]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  moderateCharacter(previewItem.id, {
                    is_featured: previewItem.is_featured ? 0 : 1,
                  });
                  setPreviewItem(null);
                }}
                className="rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3 py-1.5 text-xs font-semibold text-[#f2ca68]"
              >
                {previewItem.is_featured ? "Unfeature" : "Feature"}
              </button>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg border border-[#4B724D]/40 px-3 py-1.5 text-xs text-[#a7b5a6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#C84B22] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LIBRARY CHARACTER PREVIEW MODAL */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="torch-glass w-full max-w-md rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl overflow-hidden bg-[#142214] border border-[#4B724D]/40 flex items-center justify-center text-sm font-bold text-[#D49B2A] shrink-0">
                  {previewItem.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewItem.image_url}
                      alt={previewItem.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    previewItem.name[0]?.toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#f2efe9]">
                    {previewItem.name}
                  </h3>
                  <p className="text-[11px] text-[#a7b5a6]">
                    By {previewItem.creator_username || "Unknown"} Â·{" "}
                    {previewItem.gender || "Unspecified"}
                    {previewItem.age ? `, ${previewItem.age}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="text-[#a7b5a6] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#142214]/60 p-3 space-y-2 text-xs">
              <p className="font-mono text-[#D49B2A]">
                PHY {previewItem.physical} Â· SOC {previewItem.social} Â· STR{" "}
                {previewItem.strategy}
              </p>
              {previewItem.tags && (
                <p className="text-[11px] text-[#8fb891]">
                  Tags: {previewItem.tags}
                </p>
              )}
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                  Bio / Short Description
                </p>
                <p className="text-[#c4cfc3] mt-0.5">
                  {previewItem.short_desc || "No description provided."}
                </p>
              </div>
              {previewItem.personality && (
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#a7b5a6]">
                    Personality
                  </p>
                  <p className="text-[#c4cfc3] mt-0.5">
                    {previewItem.personality}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  moderateCharacter(previewItem.id, {
                    is_featured: previewItem.is_featured ? 0 : 1,
                  });
                  setPreviewItem(null);
                }}
                className="rounded-lg border border-[#D49B2A]/50 bg-[#D49B2A]/15 hover:bg-[#D49B2A]/25 px-3 py-1.5 text-xs font-semibold text-[#f2ca68]"
              >
                {previewItem.is_featured ? "Unfeature" : "Feature"}
              </button>
              <button
                type="button"
                onClick={() => {
                  moderateCharacter(previewItem.id, {
                    library_status:
                      previewItem.library_status === "approved"
                        ? "rejected"
                        : "approved",
                  });
                  setPreviewItem(null);
                }}
                className="rounded-lg bg-[#C84B22] px-3 py-1.5 text-xs font-semibold text-white"
              >
                {previewItem.library_status === "approved"
                  ? "Reject & Notify User"
                  : "Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER DETAILS SIDE DRAWER */}
      {drawerUser && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
          <div className="torch-glass w-full max-w-sm h-full p-5 space-y-4 overflow-y-auto border-l border-[#4B724D]/40">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#f2efe9]">
                {drawerUser.username}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerUser(null)}
                className="text-[#a7b5a6] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-xs space-y-1 text-[#c4cfc3]">
              <p>Email: {drawerUser.email}</p>
              <p>Role: {drawerUser.role}</p>
              <p>
                Last Login:{" "}
                {drawerUser.last_login_at
                  ? drawerUser.last_login_at.slice(0, 16)
                  : "Never"}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D49B2A]">
                Created Characters ({drawerChars.length})
              </p>
              {drawerChars.length === 0 ? (
                <p className="text-xs text-[#a7b5a6]">No characters yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {drawerChars.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-white/10 bg-[#142214]/60 px-3 py-2 text-xs flex justify-between"
                    >
                      <span className="font-medium text-[#f2efe9]">
                        {c.name}
                      </span>
                      <span className="font-mono text-[#a7b5a6]">
                        P:{c.physical} S:{c.social} ST:{c.strategy}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="torch-glass w-full max-w-md rounded-2xl border border-[#D49B2A]/40 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#f2efe9]">
                Reply to {replyTarget.reporter_username || "User"}
              </h3>
              <p className="text-xs text-[#a7b5a6] mt-0.5 truncate">
                Re: {replyTarget.title}
              </p>
            </div>
            <textarea
              rows={3}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              className="torch-input w-full rounded-xl p-3 text-xs text-[#f2efe9]"
              placeholder="Write your reply..."
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-[#a7b5a6] hover:text-white transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!replyMessage.trim()) return;
                  await fetch("/api/notifications", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: `Admin Reply: ${replyTarget.title}`,
                      message: replyMessage.trim(),
                      target_username: replyTarget.reporter_username,
                    }),
                  }).catch(() => {});
                  updateReportStatus(replyTarget.id, "resolved");
                  setReplyTarget(null);
                }}
                className="rounded-xl bg-[#C84B22] hover:bg-[#d9582d] px-4 py-1.5 text-xs font-semibold text-white transition"
              >
                Send &amp; Resolve
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={Boolean(confirmDeleteUser)}
        title="Delete User Account"
        message={`Are you sure you want to delete "${confirmDeleteUser?.username}" and all of their created characters? This action cannot be undone.`}
        confirmLabel="Delete User"
        danger
        onCancel={() => setConfirmDeleteUser(null)}
        onConfirm={() => {
          if (confirmDeleteUser) deleteUser(confirmDeleteUser.id);
        }}
      />
      <Toast message={toastMsg} />
    </div>
  );
}
