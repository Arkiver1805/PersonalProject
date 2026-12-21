"use client";

import React, { useEffect, useState } from "react";
import { Flag, Send, CheckCircle2, Clock, XCircle } from "lucide-react";

interface UserReport {
  id: string;
  reporter_username: string;
  target_type: string;
  target_name: string;
  reason: string;
  status: string;
  created_at: string;
}

interface ReportViewProps {
  username: string;
  isGuest: boolean;
}

const REPORT_CATEGORIES = [
  { value: "bug", label: "Bug / Glitch" },
  { value: "character", label: "Character / Castaway" },
  { value: "content", label: "Community / Library" },
  { value: "user", label: "User / Conduct" },
  { value: "other", label: "Other" },
];

export default function ReportView({ username, isGuest }: ReportViewProps) {
  const [targetType, setTargetType] = useState("bug");
  const [targetName, setTargetName] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [myReports, setMyReports] = useState<UserReport[]>([]);

  useEffect(() => {
    if (isGuest) return;
    fetch("/api/reports")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.reports)) {
          setMyReports(data.reports);
        }
      })
      .catch(() => {});
  }, [isGuest]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetName.trim() || !reason.trim()) {
      setFeedback({
        type: "error",
        text: "Please enter both a subject and details.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetName: targetName.trim(),
          reason: reason.trim(),
          reporterUsername: isGuest ? "guest" : username || "guest",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to send report.",
        });
        return;
      }
      if (data.report) {
        setMyReports((prev) => [data.report, ...prev]);
      }
      setTargetName("");
      setReason("");
      setFeedback({
        type: "success",
        text: "Report sent to the admin team. Thank you!",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while sending report.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#f2efe9] tracking-tight flex items-center gap-2.5">
          <Flag className="h-6 w-6 text-[#E25E28]" />
          Report an Issue
        </h1>
        <p className="text-xs text-[#a7b5a6] mt-1">
          Send a bug report, content flag, or feedback directly to the admin
          inbox.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 torch-glass rounded-2xl p-5 space-y-4"
        >
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
              Category
            </label>
            <div className="flex flex-wrap gap-2">
              {REPORT_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setTargetType(cat.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition border ${
                    targetType === cat.value
                      ? "bg-[#E25E28]/20 border-[#E25E28]/60 text-[#f2efe9]"
                      : "bg-[#142214]/60 border-[#4B724D]/30 text-[#a7b5a6] hover:text-[#f2efe9]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
              Subject / Target
            </label>
            <input
              type="text"
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              placeholder="e.g. Character edit modal, Boston Rob, Tribal Council..."
              maxLength={120}
              className="torch-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[#f2efe9] placeholder:text-[#a7b5a6]/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#a7b5a6]">
              Details
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe what happened, steps to reproduce, or why this should be reviewed..."
              rows={5}
              maxLength={2000}
              className="torch-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[#f2efe9] placeholder:text-[#a7b5a6]/50 resize-y"
            />
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                feedback.type === "success"
                  ? "bg-[#4B724D]/20 border-[#4B724D]/50 text-[#cfe5cf]"
                  : "bg-[#C84B22]/20 border-[#C84B22]/50 text-[#f5b7a5]"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E25E28] hover:bg-[#eb6e3b] disabled:opacity-50 px-4 py-2 text-xs font-bold text-white transition"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Sending..." : "Send Report to Admin"}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 torch-glass rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#f2efe9]">
            Your Submitted Reports ({myReports.length})
          </h2>
          {myReports.length === 0 ? (
            <p className="text-xs text-[#a7b5a6]">
              {isGuest
                ? "Reports you submit in this session will appear here."
                : "You haven't submitted any reports yet."}
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {myReports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[#4B724D]/30 bg-[#142214]/50 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f2efe9] truncate">
                      {r.target_name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        r.status === "resolved"
                          ? "bg-[#4B724D]/30 text-[#9fd4a1]"
                          : r.status === "dismissed"
                            ? "bg-white/10 text-[#a7b5a6]"
                            : "bg-[#D49B2A]/20 text-[#D49B2A]"
                      }`}
                    >
                      {r.status === "resolved" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : r.status === "dismissed" ? (
                        <XCircle className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {r.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#a7b5a6] line-clamp-2">
                    {r.reason}
                  </p>
                  <p className="text-[10px] text-[#a7b5a6]/60 uppercase tracking-wider">
                    {r.target_type}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
