"use client";

import React, { useEffect, useState } from "react";
import { Palette, Database, Download, Upload, AlertTriangle } from "lucide-react";

interface SimvivorSettings {
  theme: "dark" | "light" | "system";
  animations: boolean;
  reduceMotion: boolean;
  compactSidebar: boolean;
}

const DEFAULT_SETTINGS: SimvivorSettings = {
  theme: "dark",
  animations: true,
  reduceMotion: false,
  compactSidebar: false,
};

function applySettingsToDom(s: SimvivorSettings) {
  if (typeof document === "undefined") return;
  const resolvedTheme =
    s.theme === "system"
      ? window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : s.theme;
  document.documentElement.dataset.theme = resolvedTheme;
  document.documentElement.dataset.animations = String(s.animations);
  document.documentElement.dataset.reduceMotion = String(s.reduceMotion);
  document.documentElement.dataset.compactSidebar = String(s.compactSidebar);
  window.dispatchEvent(new CustomEvent("simvivor:settings", { detail: s }));
}

export default function SettingsView() {
  const [settings, setSettings] = useState<SimvivorSettings>(() => {
    if (typeof window === "undefined") return DEFAULT_SETTINGS;
    try {
      const raw = localStorage.getItem("simvivor_settings");
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem("simvivor_settings", JSON.stringify(settings));
    } catch {
      // ignore
    }
    applySettingsToDom(settings);
  }, [settings]);

  const theme = settings.theme;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe9]">
            Settings
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#b7c4b6]">
            Configure simulation mechanics, interface appearance, and manage
            your local database.
          </p>
        </div>
        <span className="text-xs text-[#8fb891]">
          Local changes saved automatically
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Appearance & Interface */}
        <div className="torch-glass rounded-2xl p-5 space-y-4 xl:col-span-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#D49B2A]" />
            <h2 className="text-sm font-bold text-[#f2efe9]">
              Appearance &amp; Interface
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {[
              { id: "dark" as const, label: "Night Torch Dark" },
              { id: "light" as const, label: "Daylight Jungle" },
              { id: "system" as const, label: "System Sync" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setSettings((prev) => ({ ...prev, theme: t.id }))
                }
                className={`rounded-xl border p-3 text-center font-medium transition ${
                  theme === t.id
                    ? "border-[#C84B22] bg-[#223A21]/70 text-[#f2efe9]"
                    : "border-[#4B724D]/35 bg-[#142214]/50 text-[#a7b5a6]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-1">
            <label className="flex items-center justify-between">
              <span className="text-[#c4cfc3]">
                Enable Flame &amp; Ember Animations
              </span>
              <input
                type="checkbox"
                checked={settings.animations}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    animations: e.target.checked,
                  }))
                }
                className="accent-[#4B724D]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-[#c4cfc3]">
                Reduce Motion (Disable flickering effects)
              </span>
              <input
                type="checkbox"
                checked={settings.reduceMotion}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    reduceMotion: e.target.checked,
                  }))
                }
                className="accent-[#4B724D]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-[#c4cfc3]">Compact Sidebar View</span>
              <input
                type="checkbox"
                checked={settings.compactSidebar}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    compactSidebar: e.target.checked,
                  }))
                }
                className="accent-[#4B724D]"
              />
            </label>
          </div>
        </div>

        {/* Local Database & Storage */}
        <div className="torch-glass rounded-2xl p-5 space-y-4 xl:col-span-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#D49B2A]" />
            <h2 className="text-sm font-bold text-[#f2efe9]">
              Local Database &amp; Storage (Local-Only)
            </h2>
          </div>

          <p className="text-xs text-[#a7b5a6]">
            Data Used: <strong className="text-[#f2efe9]">1.4 MB</strong> · 3
            Characters, 2 Simulations, 1 Alliance
          </p>

          <div className="flex flex-wrap gap-2.5 text-xs">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup (.json)
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#4B724D]/50 bg-[#142214]/80 px-3.5 py-2 font-medium text-[#f2efe9]"
            >
              <Upload className="h-3.5 w-3.5 text-[#D49B2A]" />
              Import Backup File
            </button>
          </div>

          <div className="rounded-xl border border-[#C84B22]/50 bg-[#C84B22]/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <AlertTriangle className="h-4 w-4 text-[#C84B22] shrink-0" />
              <div>
                <p className="font-bold text-[#ffd5c8]">Red Zone</p>
                <p className="text-[#c4cfc3]">
                  Permanently erase all custom contestants and simulations.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="rounded-xl bg-[#C84B22] hover:bg-[#d9562b] px-3.5 py-2 text-xs font-semibold text-white"
            >
              Clear Local Database
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
