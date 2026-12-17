import { NextResponse } from "next/server";
import { z } from "zod";
import { callPartnerApi } from "@/lib/partners/crm";

// Called by the quote forms when the visitor arrived through a partner's ?ref= link.
// The partner script only records it for an Active partner and an unclaimed customer.
const schema = z.object({
    ref: z.string().trim().regex(/^[A-Za-z0-9-]{3,32}$/),
    company: z.string().trim().min(2).max(120),
    name: z.string().trim().max(80).optional().default(""),
    email: z.string().trim().max(120).optional().default(""),
    phone: z.string().trim().max(30).optional().default(""),
});

export async function POST(req: Request) {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ success: false }, { status: 400 });
    try {
        await callPartnerApi("partner_link_referral", parsed.data);
    } catch (e) {
        console.error(e);
    }
    return NextResponse.json({ success: true });
}
