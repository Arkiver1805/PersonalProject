import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  createSession,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (username.length < 3 || username.length > 24) {
      return NextResponse.json(
        { error: "Castaway handle must be between 3 and 24 characters." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT id FROM users WHERE email = ? OR username = ?`)
      .get(email, username);

    if (existing) {
      return NextResponse.json(
        { error: "An account with that email or handle already exists." },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)`
    ).run(id, username, email, passwordHash);

    const { token, expiresAt } = createSession(id);
    const response = NextResponse.json(
      { user: { id, username, email } },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to create account. Please try again." },
      { status: 500 }
    );
  }
}
