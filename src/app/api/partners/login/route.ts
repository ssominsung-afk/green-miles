import { NextResponse } from "next/server";
import { z } from "zod";
import { callPartnerApi, PartnerProfile } from "@/lib/partners/crm";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/partners/auth";

const schema = z.object({
    email: z.string().trim().email().max(120),
    password: z.string().min(1).max(200),
});

const INVALID = "Email or password is incorrect.";

export async function POST(req: Request) {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ success: false, error: INVALID }, { status: 400 });
    }
    const email = parsed.data.email.toLowerCase();
    try {
        const result = await callPartnerApi<{ partner: (PartnerProfile & { passwordHash: string }) | null }>(
            "partner_get_by_email",
            { email }
        );
        const partner = result.success ? result.partner : null;
        const ok = partner ? await verifyPassword(parsed.data.password, partner.passwordHash) : false;
        if (!partner || !ok) {
            return NextResponse.json({ success: false, error: INVALID }, { status: 401 });
        }
        if (partner.status.toLowerCase() === "suspended") {
            return NextResponse.json({ success: false, error: "This account is suspended. Please contact A3 Pallet." }, { status: 403 });
        }
        const res = NextResponse.json({ success: true });
        res.cookies.set(SESSION_COOKIE, createSessionToken(partner.code, partner.email), sessionCookieOptions);
        return res;
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, error: "Login is temporarily unavailable." }, { status: 500 });
    }
}
