import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db, consumers, type Consumer } from "@/db";
import { verifyPassword } from "@/lib/password";

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "lakepass-dev-secret-change-in-production"
);
const COOKIE = "lp_consumer";

export type ConsumerSession = {
  consumerId: number;
  name: string;
  email: string;
};

export async function createConsumerSession(c: Consumer): Promise<void> {
  const token = await new SignJWT({
    consumerId: c.id,
    name: c.name,
    email: c.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d")
    .sign(SECRET);

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });
}

export async function getConsumerSession(): Promise<ConsumerSession | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as ConsumerSession;
  } catch {
    return null;
  }
}

/** Full consumer record for the logged-in user, or null. */
export async function getCurrentConsumer(): Promise<Consumer | null> {
  const session = await getConsumerSession();
  if (!session) return null;
  const [c] = await db
    .select()
    .from(consumers)
    .where(eq(consumers.id, session.consumerId));
  return c ?? null;
}

export async function destroyConsumerSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function authenticateConsumer(
  email: string,
  password: string
): Promise<Consumer | null> {
  const [c] = await db
    .select()
    .from(consumers)
    .where(eq(consumers.email, email.toLowerCase().trim()));
  if (!c) return null;
  return verifyPassword(password, c.passwordHash) ? c : null;
}
