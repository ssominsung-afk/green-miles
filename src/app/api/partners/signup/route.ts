import { NextResponse } from "next/server";
import { z } from "zod";
import { callPartnerApi } from "@/lib/partners/crm";
import { hashPassword } from "@/lib/partners/auth";
import { AGREEMENT_VERSION, PAYOUT_METHODS } from "@/lib/partners/agreement";

const MAX_W9_BYTES = 3 * 1024 * 1024;
const W9_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic"];

const schema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    phone: z.string().trim().min(7).max(30),
    company: z.string().trim().max(120).optional().default(""),
    employer: z.string().trim().min(2, "Current employer is required (enter \"Self-employed\" if none)").max(120),
    password: z.string().min(8).max(200),
    payoutMethod: z.enum(PAYOUT_METHODS),
    payoutDetails: z.string().trim().max(300).optional().default(""),
    signature: z.string().trim().min(2).max(80),
    agreementVersion: z.literal(AGREEMENT_VERSION),
    agree: z.literal(true),
    w9: z.object({
        name: z.string().max(200),
        mimeType: z.string().refine((t) => W9_TYPES.includes(t), "W-9 must be a PDF or photo"),
        base64: z.string().min(10),
    }),
});

export async function POST(req: Request) {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        const msg = parsed.error.issues[0]?.message;
        return NextResponse.json(
            { success: false, error: msg && msg.length < 80 ? msg : "Please check the form fields." },
            { status: 400 }
        );
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, agree, ...rest } = parsed.data;
    if (Buffer.byteLength(rest.w9.base64, "base64") > MAX_W9_BYTES) {
        return NextResponse.json({ success: false, error: "W-9 file must be 3 MB or smaller." }, { status: 400 });
    }
    if (rest.signature.toLowerCase() !== rest.name.toLowerCase()) {
        return NextResponse.json(
            { success: false, error: "Type your full name exactly as entered above to sign." },
            { status: 400 }
        );
    }
    try {
        const result = await callPartnerApi("partner_signup", {
            ...rest,
            email: rest.email.toLowerCase(),
            passwordHash: await hashPassword(password),
            signerIp: (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "",
        });
        if (!result.success) {
            return NextResponse.json({ success: false, error: result.error || "Sign-up failed." }, { status: 400 });
        }
        return NextResponse.json({ success: true });
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, error: "Sign-up is temporarily unavailable." }, { status: 500 });
    }
}
