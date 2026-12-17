import { NextResponse } from "next/server";
import { z } from "zod";
import { callPartnerApi } from "@/lib/partners/crm";
import { getSession } from "@/lib/partners/auth";

const schema = z.object({
    company: z.string().trim().min(2).max(120),
    contactName: z.string().trim().max(80).optional().default(""),
    contactEmail: z.string().trim().max(120).optional().default(""),
    contactPhone: z.string().trim().max(30).optional().default(""),
    notes: z.string().trim().max(500).optional().default(""),
});

export async function POST(req: Request) {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false, error: "Please log in again." }, { status: 401 });

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ success: false, error: "Customer company is required." }, { status: 400 });
    }
    try {
        const result = await callPartnerApi("partner_add_referral", { ...parsed.data, code: session.code });
        if (!result.success) {
            return NextResponse.json({ success: false, error: result.error || "Could not register customer." }, { status: 400 });
        }
        return NextResponse.json(result);
    } catch (e) {
        console.error(e);
        return NextResponse.json({ success: false, error: "Service temporarily unavailable." }, { status: 500 });
    }
}
