"use client";

import React from "react";
import { AlertTriangle, X } from "lucide-react";

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="torch-glass w-full max-w-sm rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                danger
                  ? "bg-red-500/15 text-red-400 border border-red-500/30"
                  : "bg-[#D49B2A]/15 text-[#D49B2A] border border-[#D49B2A]/30"
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-[#f2efe9]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#a7b5a6] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-[#c4cfc3] leading-relaxed">{message}</p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#4B724D]/40 px-3 py-1.5 text-xs text-[#a7b5a6] hover:text-white transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
              danger
                ? "bg-red-600 hover:bg-red-500"
                : "bg-[#C84B22] hover:bg-[#d9562b]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Toast({
  message,
  type = "success",
}: {
  message: string | null;
  type?: "success" | "error";
}) {
  if (!message) return null;
  return (
    <div
      className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
        type === "error"
          ? "border-red-500/40 bg-red-950/90 text-red-200"
          : "border-[#4B724D]/50 bg-[#142214]/95 text-[#f2efe9]"
      }`}
    >
      {message}
    </div>
  );
}
