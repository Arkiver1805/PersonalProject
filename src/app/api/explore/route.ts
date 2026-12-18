import { NextResponse } from "next/server";
import crypto from "crypto";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();

  const simulations = db
    .prepare(
      `SELECT id, creator_username, season_name, winner_name, day_count, cast_count, summary, created_at
       FROM shared_simulations
       ORDER BY created_at DESC
       LIMIT 50`
    )
    .all();

  const topWinners = db
    .prepare(
      `SELECT winner_name AS name, COUNT(*) AS wins
       FROM shared_simulations
       WHERE winner_name != ''
       GROUP BY winner_name
       ORDER BY wins DESC
       LIMIT 10`
    )
    .all();

  const topCreators = db
    .prepare(
      `SELECT creator_username AS username, COUNT(*) AS seasons
       FROM shared_simulations
       GROUP BY creator_username
       ORDER BY seasons DESC
       LIMIT 10`
    )
    .all();

  const topCastaways = db
    .prepare(
      `SELECT name, physical, social, strategy, (physical + social + strategy) AS total
       FROM characters
       WHERE library_status = 'approved'
       ORDER BY total DESC
       LIMIT 10`
    )
    .all();

  return NextResponse.json({
    simulations,
    leaderboards: {
      topWinners,
      topCreators,
      topCastaways,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to share simulations globally." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const seasonName = String(body.seasonName ?? "Untitled Season").trim();
  const winnerName = String(body.winnerName ?? "").trim();
  const dayCount = Number(body.dayCount ?? 0);
  const castCount = Number(body.castCount ?? 0);
  const summary = String(body.summary ?? "").trim();

  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    `INSERT INTO shared_simulations (id, user_id, creator_username, season_name, winner_name, day_count, cast_count, summary)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, user.id, user.username, seasonName, winnerName, dayCount, castCount, summary);

  return NextResponse.json({ ok: true, id });
}
