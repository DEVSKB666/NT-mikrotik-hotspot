import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const cookieName = "nt_hotspot_session";

function secret() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me-now");
}

export type SessionUser = { id: number; name: string; email: string; role: string };

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
  const store = await cookies();
  const secureCookie = process.env.AUTH_COOKIE_SECURE === "true"
    || (process.env.AUTH_COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production");
  store.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function readSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export async function clearSession() {
  (await cookies()).delete(cookieName);
}
