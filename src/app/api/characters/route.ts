import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ characters: [] });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, name, short_desc, personality, physical, social, strategy, tags, gender, ethnicity, nationality, sexuality, hometown, age, image_url, relationships, is_public, created_at
       FROM characters
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ characters: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Character name is required." },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const shortDesc = String(body.shortDesc ?? "").trim();
    const personality = String(body.personality ?? "").trim();
    const physical = Math.min(10, Math.max(1, Number(body.physical) || 5));
    const social = Math.min(10, Math.max(1, Number(body.social) || 5));
    const strategy = Math.min(10, Math.max(1, Number(body.strategy) || 5));
    const tags = String(body.tags ?? "").trim();
    const gender = String(body.gender ?? "").trim();
    const ethnicity = String(body.ethnicity ?? "").trim();
    const nationality = String(body.nationality ?? "").trim();
    const sexuality = String(body.sexuality ?? "").trim();
    const hometown = String(body.hometown ?? "").trim();
    const age = body.age ? Number(body.age) : null;
    const imageUrl = String(body.imageUrl ?? "");
    const relationships = JSON.stringify(body.relationships ?? {});

    const db = getDb();
    db.prepare(
      `INSERT INTO characters (id, user_id, name, short_desc, personality, physical, social, strategy, tags, gender, ethnicity, nationality, sexuality, hometown, age, image_url, relationships)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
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
      age,
      imageUrl,
      relationships
    );

    return NextResponse.json(
      {
        character: {
          id,
          name,
          short_desc: shortDesc,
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
          age,
          image_url: imageUrl,
          relationships,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save character." },
      { status: 500 }
    );
  }
}
