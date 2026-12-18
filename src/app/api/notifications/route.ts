import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ notifications: [], announcements: [] });
  }

  const db = getDb();
  const notifications = db
    .prepare(
      `SELECT * FROM user_notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 30`
    )
    .all(user.id);

  const announcements = db
    .prepare(
      `SELECT id, audience, message, created_at
       FROM admin_announcements
       WHERE audience = 'all' OR ? = 'admin'
       ORDER BY created_at DESC
       LIMIT 10`
    )
    .all(user.role);

  return NextResponse.json({ notifications, announcements });
}

export async function PATCH() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  db.prepare(`UPDATE user_notifications SET is_read = 1 WHERE user_id = ?`).run(
    user.id
  );
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const targetName = String(body.targetName ?? "Moderation Appeal").trim();
  const reason = String(body.reason ?? "").trim();
  if (!reason) {
    return NextResponse.json(
      { error: "Please enter a message for the admin." },
      { status: 400 }
    );
  }
  const db = getDb();
  db.prepare(
    `INSERT INTO admin_reports (id, reporter_username, target_type, target_name, reason, status)
     VALUES (?, ?, 'appeal', ?, ?, 'open')`
  ).run(crypto.randomUUID(), user.username, targetName, reason);

  return NextResponse.json({ ok: true });
}
