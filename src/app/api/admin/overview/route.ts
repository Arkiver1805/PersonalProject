import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const DEFAULT_ENGINE_RULES = {
  preMerge: { physical: 45, social: 35, strategic: 20, chaos: 15 },
  merge: { physical: 40, social: 35, strategic: 25, chaos: 15 },
  ftc: { physical: 20, social: 45, strategic: 35, chaos: 10 },
  thresholds: {
    highThreat: 6.0,
    underRadarEquity: 6.0,
    goatEquity: 4.5,
  },
};

function logAudit(
  db: ReturnType<typeof getDb>,
  adminId: string,
  action: string,
  target: string
) {
  db.prepare(
    `INSERT INTO admin_audit_logs (id, admin_id, action, target) VALUES (?, ?, ?, ?)`
  ).run(crypto.randomUUID(), adminId, action, target);
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const { searchParams } = new URL(request.url);

  if (searchParams.get("export") === "json") {
    const payload = {
      exportedAt: new Date().toISOString(),
      users: db
        .prepare(
          `SELECT id, username, email, role, disabled, last_login_at, created_at FROM users`
        )
        .all(),
      characters: db.prepare(`SELECT * FROM characters`).all(),
      app_settings: db.prepare(`SELECT * FROM app_settings`).all(),
      admin_audit_logs: db
        .prepare(`SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100`)
        .all(),
    };
    logAudit(db, user.id, "EXPORT_DB", "simvivor-backup.json");
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="simvivor-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  const userDetailsId = searchParams.get("userDetails");
  if (userDetailsId) {
    const characters = db
      .prepare(
        `SELECT id, name, physical, social, strategy, library_status, is_featured, created_at
         FROM characters WHERE user_id = ? ORDER BY created_at DESC`
      )
      .all(userDetailsId);
    return NextResponse.json({ characters });
  }

  const users = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.role, u.disabled, u.last_login_at, u.created_at,
              (SELECT COUNT(*) FROM characters c WHERE c.user_id = u.id) AS character_count
       FROM users u
       ORDER BY u.created_at DESC`
    )
    .all();

  const libraryItems = db
    .prepare(
      `SELECT c.id, c.name, c.short_desc, c.personality, c.image_url, c.gender, c.age, c.ethnicity,
              c.physical, c.social, c.strategy, c.tags, c.library_status, c.is_featured, c.created_at,
              u.username AS creator_username
       FROM characters c
       LEFT JOIN users u ON u.id = c.user_id
       WHERE c.is_public = 1 OR c.library_status = 'pending'
       ORDER BY c.created_at DESC
       LIMIT 100`
    )
    .all();

  const auditLogs = db
    .prepare(
      `SELECT l.id, l.action, l.target, l.created_at, u.username AS admin_username
       FROM admin_audit_logs l
       LEFT JOIN users u ON u.id = l.admin_id
       ORDER BY l.created_at DESC
       LIMIT 30`
    )
    .all();

  const reports = db
    .prepare(`SELECT * FROM admin_reports ORDER BY created_at DESC LIMIT 50`)
    .all();

  const announcements = db
    .prepare(
      `SELECT a.*, u.username AS admin_username
       FROM admin_announcements a
       LEFT JOIN users u ON u.id = a.admin_id
       ORDER BY a.created_at DESC LIMIT 20`
    )
    .all();

  const settingsRow = db
    .prepare(`SELECT value FROM app_settings WHERE key = 'engine_rules'`)
    .get() as { value: string } | undefined;

  let engineRules = DEFAULT_ENGINE_RULES;
  if (settingsRow?.value) {
    try {
      engineRules = { ...DEFAULT_ENGINE_RULES, ...JSON.parse(settingsRow.value) };
    } catch {
      // use default
    }
  }

  let dbSizeBytes = 0;
  try {
    const dbPath = path.join(process.cwd(), "data", "simvivor.db");
    if (fs.existsSync(dbPath)) {
      dbSizeBytes = fs.statSync(dbPath).size;
    }
  } catch {
    // ignore
  }

  const stats = {
    totalUsers: (
      db.prepare(`SELECT COUNT(*) AS count FROM users`).get() as { count: number }
    ).count,
    totalCharacters: (
      db.prepare(`SELECT COUNT(*) AS count FROM characters`).get() as {
        count: number;
      }
    ).count,
    activeSessions: (
      db
        .prepare(
          `SELECT COUNT(*) AS count FROM sessions WHERE expires_at > datetime('now')`
        )
        .get() as { count: number }
    ).count,
    publicLibraryItems: (
      db
        .prepare(
          `SELECT COUNT(*) AS count FROM characters WHERE library_status = 'approved'`
        )
        .get() as { count: number }
    ).count,
    dbSizeBytes,
  };

  // 7-day activity
  const activity7d: {
    date: string;
    simulations: number;
    newCasts: number;
    signups: number;
  }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const isoDay = d.toISOString().slice(0, 10);
    let simC = 0;
    try {
      simC =
        (
          db
            .prepare(
              `SELECT COUNT(*) AS count FROM seasons WHERE date(created_at) = ?`
            )
            .get(isoDay) as { count: number } | undefined
        )?.count ?? 0;
    } catch {
      simC = 0;
    }
    const castC = (
      db
        .prepare(
          `SELECT COUNT(*) AS count FROM characters WHERE date(created_at) = ?`
        )
        .get(isoDay) as { count: number } | undefined
    )?.count ?? 0;
    const userC = (
      db
        .prepare(
          `SELECT COUNT(*) AS count FROM users WHERE date(created_at) = ?`
        )
        .get(isoDay) as { count: number } | undefined
    )?.count ?? 0;
    activity7d.push({
      date: isoDay.slice(5),
      simulations: simC,
      newCasts: castC,
      signups: userC,
    });
  }

  // Cast balance & averages
  const allChars = db
    .prepare(`SELECT physical, social, strategy FROM characters`)
    .all() as { physical: number; social: number; strategy: number }[];
  let highThreat = 0;
  let underTheRadar = 0;
  let balanced = 0;
  let goat = 0;
  let sumP = 0;
  let sumS = 0;
  let sumSt = 0;
  for (const c of allChars) {
    sumP += c.physical;
    sumS += c.social;
    sumSt += c.strategy;
    const total = c.physical + c.social + c.strategy;
    if (total >= 21) highThreat++;
    else if (total <= 12) goat++;
    else if (c.strategy >= 7 && c.physical <= 5) underTheRadar++;
    else balanced++;
  }
  const charTotal = Math.max(1, allChars.length);
  const castBalance = {
    highThreat,
    underTheRadar,
    balanced,
    goat,
    avgPhy: (sumP / charTotal).toFixed(1),
    avgSoc: (sumS / charTotal).toFixed(1),
    avgStr: (sumSt / charTotal).toFixed(1),
    tableCounts: {
      users: users.length,
      characters: allChars.length,
      seasons: (() => {
        try {
          return (
            db.prepare(`SELECT COUNT(*) AS count FROM seasons`).get() as {
              count: number;
            }
          ).count;
        } catch {
          return 0;
        }
      })(),
      auditLogs: auditLogs.length,
    },
  };

  return NextResponse.json({
    users,
    stats,
    libraryItems,
    auditLogs,
    reports,
    activity7d,
    castBalance,
    announcements,
    engineRules,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const db = getDb();

  if (body.action === "create_user") {
    const username = String(body.username ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = body.role === "admin" ? "admin" : "user";

    if (!username || !email || password.length < 4) {
      return NextResponse.json(
        { error: "Username, email, and password (min 4 chars) are required." },
        { status: 400 }
      );
    }

    const exists = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(email, username);
    if (exists) {
      return NextResponse.json(
        { error: "Username or email already exists." },
        { status: 409 }
      );
    }

    const hash = bcrypt.hashSync(password, 10);
    db.prepare(
      `INSERT INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)`
    ).run(crypto.randomUUID(), username, email, hash, role);
    logAudit(db, user.id, "CREATE_USER", `${username} (${role})`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reset_password") {
    const targetId = String(body.userId ?? "");
    const newPassword = String(body.newPassword ?? "");
    if (!targetId || newPassword.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }
    const hash = bcrypt.hashSync(newPassword, 10);
    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(
      hash,
      targetId
    );
    logAudit(db, user.id, "RESET_PASSWORD", targetId);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "save_engine_rules") {
    const rules = JSON.stringify(body.rules ?? DEFAULT_ENGINE_RULES);
    db.prepare(
      `INSERT INTO app_settings (key, value) VALUES ('engine_rules', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run(rules);
    logAudit(db, user.id, "UPDATE_ENGINE_RULES", "Global defaults updated");
    return NextResponse.json({ ok: true });
  }

  if (body.action === "send_announcement") {
    const message = String(body.message ?? "").trim();
    const audience = String(body.audience ?? "all");
    if (!message) {
      return NextResponse.json(
        { error: "Announcement message cannot be empty." },
        { status: 400 }
      );
    }
    db.prepare(
      `INSERT INTO admin_announcements (id, admin_id, audience, message) VALUES (?, ?, ?, ?)`
    ).run(crypto.randomUUID(), user.id, audience, message);
    logAudit(db, user.id, "SEND_ANNOUNCEMENT", `${audience}: ${message.slice(0, 40)}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "seed_sample_data") {
    const samples = [
      { name: "Maya Lin", physical: 7, social: 9, strategy: 8, tags: "Social Butterfly" },
      { name: "Jax Mercer", physical: 9, social: 5, strategy: 7, tags: "Challenge Beast" },
      { name: "Elena Vance", physical: 4, social: 8, strategy: 9, tags: "Mastermind" },
    ];
    const insert = db.prepare(
      `INSERT INTO characters (id, user_id, name, physical, social, strategy, tags, library_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')`
    );
    samples.forEach((s) => {
      insert.run(
        crypto.randomUUID(),
        user.id,
        s.name,
        s.physical,
        s.social,
        s.strategy,
        s.tags
      );
    });
    logAudit(db, user.id, "SEED_SAMPLE_DATA", "3 sample castaways");
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const db = getDb();

  if (body.action === "update_report") {
    const reportId = String(body.reportId ?? "");
    const status = String(body.status ?? "resolved");
    if (!reportId) {
      return NextResponse.json({ error: "Missing reportId" }, { status: 400 });
    }
    db.prepare(`UPDATE admin_reports SET status = ? WHERE id = ?`).run(
      status,
      reportId
    );
    logAudit(db, user.id, "UPDATE_REPORT", `${reportId} -> ${status}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "moderate_character") {
    const characterId = String(body.characterId ?? "");
    if (!characterId) {
      return NextResponse.json({ error: "Missing characterId" }, { status: 400 });
    }
    if (body.library_status) {
      db.prepare(`UPDATE characters SET library_status = ? WHERE id = ?`).run(
        body.library_status,
        characterId
      );
      const charRow = db
        .prepare(`SELECT user_id, name FROM characters WHERE id = ?`)
        .get(characterId) as { user_id: string; name: string } | undefined;
      if (charRow) {
        const isRejected = body.library_status === "rejected";
        db.prepare(
          `INSERT INTO user_notifications (id, user_id, title, message) VALUES (?, ?, ?, ?)`
        ).run(
          crypto.randomUUID(),
          charRow.user_id,
          isRejected ? "Castaway Rejected" : "Castaway Approved",
          isRejected
            ? `Your castaway "${charRow.name}" was rejected by an administrator for guideline review.`
            : `Your castaway "${charRow.name}" has been approved for the public library.`
        );
      }
      const charRowForLog = db
        .prepare(`SELECT name FROM characters WHERE id = ?`)
        .get(characterId) as { name?: string } | undefined;
      logAudit(db, user.id, "MODERATE_CHARACTER", `${charRowForLog?.name || characterId} -> ${body.library_status}`);
    }
    if (typeof body.is_featured === "number") {
      db.prepare(`UPDATE characters SET is_featured = ? WHERE id = ?`).run(
        body.is_featured,
        characterId
      );
      const charRowForFeat = db
        .prepare(`SELECT name FROM characters WHERE id = ?`)
        .get(characterId) as { name?: string } | undefined;
      logAudit(db, user.id, "FEATURE_CHARACTER", `${charRowForFeat?.name || characterId} -> ${body.is_featured ? "featured" : "unfeatured"}`);
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggle_disabled") {
    const targetId = String(body.userId ?? "");
    if (!targetId || targetId === user.id) {
      return NextResponse.json(
        { error: "Cannot suspend your own account." },
        { status: 400 }
      );
    }
    const nextDisabled = body.disabled ? 1 : 0;
    db.prepare(`UPDATE users SET disabled = ? WHERE id = ?`).run(
      nextDisabled,
      targetId
    );
    logAudit(db, user.id, nextDisabled ? "SUSPEND_USER" : "ENABLE_USER", targetId);
    return NextResponse.json({ ok: true });
  }

  const targetId = String(body.userId ?? "");
  const nextRole = body.role === "admin" ? "admin" : "user";

  if (!targetId || targetId === user.id) {
    return NextResponse.json(
      { error: "Cannot change your own role." },
      { status: 400 }
    );
  }

  db.prepare(`UPDATE users SET role = ? WHERE id = ?`).run(nextRole, targetId);
  logAudit(db, user.id, "CHANGE_ROLE", `${targetId} -> ${nextRole}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const targetId = searchParams.get("userId") ?? "";

  if (!targetId || targetId === user.id) {
    return NextResponse.json(
      { error: "Cannot delete your own account." },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare(`DELETE FROM users WHERE id = ?`).run(targetId);
  logAudit(db, user.id, "DELETE_USER", targetId);
  return NextResponse.json({ ok: true });
}
