import { NextResponse } from "next/server";
import {
  createSession,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? "").trim();
    const password = String(body.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Please enter your email/handle and password." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare(
        `SELECT id, username, email, role, disabled, password_hash
         FROM users
         WHERE email = ? OR username = ?`
      )
      .get(identifier.toLowerCase(), identifier) as
      | {
          id: string;
          username: string;
          email: string;
          role?: string;
          disabled?: number;
          password_hash: string;
        }
      | undefined;

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 }
      );
    }

    if (user.disabled) {
      return NextResponse.json(
        { error: "This account has been suspended by an administrator." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401 }
      );
    }

    db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(
      user.id
    );
    const { token, expiresAt } = createSession(user.id);
    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role === "admin" ? "admin" : "user",
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 500 }
    );
  }
}
