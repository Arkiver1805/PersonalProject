import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const ALLOWED_TYPES = new Set([
  "bug",
  "character",
  "user",
  "content",
  "other",
]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ reports: [] });
  }
  const db = getDb();
  const reports = db
    .prepare(
      `SELECT id, reporter_username, target_type, target_name, reason, status, created_at
       FROM admin_reports
       WHERE reporter_username = ?
       ORDER BY created_at DESC
       LIMIT 30`
    )
    .all(user.username);

  return NextResponse.json({ reports });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const user = await getCurrentUser();
    const rawType = String(body.targetType ?? "bug").trim().toLowerCase();
    const targetType = ALLOWED_TYPES.has(rawType) ? rawType : "other";
    const targetName = String(body.targetName ?? "").trim().slice(0, 120);
    const reason = String(body.reason ?? "").trim().slice(0, 2000);

    if (!targetName || !reason) {
      return NextResponse.json(
        { error: "Please provide both a subject and details for your report." },
        { status: 400 }
      );
    }

    const reporterUsername =
      user?.username ||
      (String(body.reporterUsername ?? "").trim().slice(0, 60) || "guest");

    const db = getDb();
    const id = `rep_${crypto.randomUUID().slice(0, 12)}`;

    db.prepare(
      `INSERT INTO admin_reports (id, reporter_username, target_type, target_name, reason, status)
       VALUES (?, ?, ?, ?, ?, 'open')`
    ).run(id, reporterUsername, targetType, targetName, reason);

    const created = db
      .prepare(
        `SELECT id, reporter_username, target_type, target_name, reason, status, created_at
         FROM admin_reports WHERE id = ?`
      )
      .get(id);

    return NextResponse.json({ report: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit report." },
      { status: 500 }
    );
  }
}
