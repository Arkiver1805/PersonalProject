import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.id, c.user_id, u.username AS creator, c.name, c.short_desc, c.personality,
              c.physical, c.social, c.strategy, c.tags, c.gender, c.ethnicity, c.age,
              c.image_url, c.copies, c.created_at
       FROM characters c
       JOIN users u ON u.id = c.user_id
       WHERE c.is_public = 1
       ORDER BY c.copies DESC, c.created_at DESC`
    )
    .all();

  return NextResponse.json({ characters: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? "");
    const characterId = String(body.characterId ?? "");
    const db = getDb();

    if (action === "publish") {
      const isPublic = body.isPublic ? 1 : 0;
      const result = db
        .prepare(
          `UPDATE characters SET is_public = ? WHERE id = ? AND user_id = ?`
        )
        .run(isPublic, characterId, user.id);

      if (result.changes === 0) {
        return NextResponse.json(
          { error: "Character not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, isPublic: Boolean(isPublic) });
    }

    if (action === "import") {
      const source = db
        .prepare(
          `SELECT name, short_desc, personality, physical, social, strategy, tags, gender, ethnicity, age, image_url
           FROM characters WHERE id = ? AND is_public = 1`
        )
        .get(characterId) as
        | {
            name: string;
            short_desc: string;
            personality: string;
            physical: number;
            social: number;
            strategy: number;
            tags: string;
            gender: string;
            ethnicity: string;
            age: number | null;
            image_url: string;
          }
        | undefined;

      if (!source) {
        return NextResponse.json(
          { error: "Public character not found." },
          { status: 404 }
        );
      }

      const newId = crypto.randomUUID();
      db.prepare(
        `INSERT INTO characters (id, user_id, name, short_desc, personality, physical, social, strategy, tags, gender, ethnicity, age, image_url, relationships)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}')`
      ).run(
        newId,
        user.id,
        source.name,
        source.short_desc,
        source.personality,
        source.physical,
        source.social,
        source.strategy,
        source.tags,
        source.gender,
        source.ethnicity,
        source.age,
        source.image_url
      );

      db.prepare(
        `UPDATE characters SET copies = copies + 1 WHERE id = ?`
      ).run(characterId);

      return NextResponse.json({ ok: true, id: newId }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Library action failed." },
      { status: 500 }
    );
  }
}
