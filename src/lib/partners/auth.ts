// Server-only: password hashing and signed session cookies for the partner portal.
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";

const scrypt = promisify(scryptCb) as (pw: string, salt: string, keylen: number) => Promise<Buffer>;

export const SESSION_COOKIE = "a3_partner_session";
const SESSION_DAYS = 14;

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const key = await scrypt(password, salt, 64);
    return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const [scheme, salt, hex] = stored.split("$");
    if (scheme !== "scrypt" || !salt || !hex) return false;
    const key = await scrypt(password, salt, 64);
    const expected = Buffer.from(hex, "hex");
    return expected.length === key.length && timingSafeEqual(expected, key);
}

function sessionSecret(): string {
    const s = process.env.PARTNER_SESSION_SECRET;
    if (!s || s.length < 32) throw new Error("PARTNER_SESSION_SECRET must be set (32+ characters)");
    return s;
}

function sign(value: string): string {
    return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export type Session = { code: string; email: string; exp: number };

export function createSessionToken(code: string, email: string): string {
    const body = Buffer.from(
        JSON.stringify({ code, email, exp: Date.now() + SESSION_DAYS * 86400000 })
    ).toString("base64url");
    return `${body}.${sign(body)}`;
}

export function readSessionToken(token: string | undefined): Session | null {
    if (!token) return null;
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = Buffer.from(sign(body));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    try {
        const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
        return s.exp > Date.now() ? s : null;
    } catch {
        return null;
    }
}

export async function getSession(): Promise<Session | null> {
    const store = await cookies();
    return readSessionToken(store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DAYS * 86400,
};
