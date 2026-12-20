import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Character name is required." },
        { status: 400 }
      );
    }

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
    const result = db
      .prepare(
        `UPDATE characters
         SET name = ?, short_desc = ?, personality = ?, physical = ?, social = ?, strategy = ?, tags = ?, gender = ?, ethnicity = ?, nationality = ?, sexuality = ?, hometown = ?, age = ?, image_url = ?, relationships = ?
         WHERE id = ? AND user_id = ?`
      )
      .run(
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
        relationships,
        id,
        user.id
      );

    if (result.changes === 0) {
      return NextResponse.json(
        { error: "Character not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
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
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update character." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();
  const result = db
    .prepare(`DELETE FROM characters WHERE id = ? AND user_id = ?`)
    .run(id, user.id);

  if (result.changes === 0) {
    return NextResponse.json(
      { error: "Character not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
