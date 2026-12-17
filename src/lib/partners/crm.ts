// Server-only: talks to the Apps Script web app with the partner secret.
// Never import this from a client component.

// The partner Apps Script web app (apps-script/Partners.gs), separate from lead intake.
const CRM_URL = process.env.PARTNER_CRM_URL;

export class PartnerApiError extends Error {}

export async function callPartnerApi<T = Record<string, unknown>>(
    type: string,
    payload: Record<string, unknown> = {}
): Promise<T & { success: boolean; error?: string }> {
    const secret = process.env.PARTNER_API_SECRET;
    if (!secret || !CRM_URL) throw new PartnerApiError("PARTNER_API_SECRET / PARTNER_CRM_URL are not configured");

    const res = await fetch(CRM_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ ...payload, type, secret }),
        cache: "no-store",
    });
    const text = await res.text();
    try {
        return JSON.parse(text);
    } catch {
        throw new PartnerApiError("Partner service returned an unexpected response");
    }
}

export type PartnerProfile = {
    code: string;
    name: string;
    email: string;
    phone: string;
    company: string;
    status: string;
    signedUp: string;
    w9Received: string;
};

export type Referral = {
    id: string;
    company: string;
    contactName: string;
    source: string;
    status: string;
    registeredAt: string;
    protectedUntil: string;
};

export type Commission = {
    id: string;
    company: string;
    orderNumber: string;
    orderDate: string;
    orderAmount: number | null;
    grossProfit: number | null;
    rate: number | null;
    commission: number | null;
    status: string;
    customerPaidDate: string;
    paidDate: string;
};

export type PartnerDashboard = {
    partner: PartnerProfile;
    settings: { firstRate: number; firstDays: number; afterRate: number; protectionDays: number };
    referrals: Referral[];
    commissions: Commission[];
};
