import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db, staffUsers, marinas, type StaffUser, type Marina } from "@/db";
import { verifyPassword } from "@/lib/password";

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "lakepass-dev-secret-change-in-production"
);
const COOKIE = "lp_session";

export type Session = {
  userId: number;
  marinaId: number;
  role: "owner" | "manager" | "staff";
  name: string;
  email: string;
};

export async function createSession(user: StaffUser): Promise<void> {
  const token = await new SignJWT({
    userId: user.id,
    marinaId: user.marinaId,
    role: user.role,
    name: user.name,
    email: user.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(SECRET);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Session + marina for dashboard pages. Returns null when signed out. */
export async function getDashboardContext(): Promise<{
  session: Session;
  marina: Marina;
} | null> {
  const session = await getSession();
  if (!session) return null;
  const [marina] = await db
    .select()
    .from(marinas)
    .where(eq(marinas.id, session.marinaId));
  if (!marina) return null;
  return { session, marina };
}

export async function authenticate(
  email: string,
  password: string
): Promise<StaffUser | null> {
  const [user] = await db
    .select()
    .from(staffUsers)
    .where(eq(staffUsers.email, email.toLowerCase().trim()));
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? user : null;
}
