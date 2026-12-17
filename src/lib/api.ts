import { OrderRequestData, CustomRequestData } from './types';
import { getPartnerRef } from '@/components/analytics/PartnerRefTracker';

// Apps Script Web App URL (Simon's Account)
const CRM_URL = "https://script.google.com/macros/s/AKfycbwyr6SafCR9fkeCFBhvcgkq17B5g23HPF8PBd2ZNWjkAYKIumlMWwqvSluj-VqZCzeF/exec";
const CRM_TOKEN = "a3-secure-token-2026-xyz";

async function handleResponse(response: Response) {
    const text = await response.text();
    let result;
    try {
        result = JSON.parse(text);
    } catch (e) {
        console.error("Failed to parse Apps Script response:", text);
        // Apps Script HTML error pages are long, so just take the title or substring
        const errorSummary = text.includes("<title>")
            ? text.split("<title>")[1].split("</title>")[0]
            : text.substring(0, 100);
        throw new Error(`Server Error: ${errorSummary}...`);
    }

    if (!result.success) {
        throw new Error(result.error || "Submission failed");
    }
    return result;
}

// Credit the partner whose link the visitor came through (best effort, never blocks the quote).
function creditPartnerReferral(data: { company?: string; name?: string; email?: string; phone?: string }) {
    const ref = getPartnerRef();
    if (!ref) return;
    fetch("/api/partners/link-referral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref, company: data.company, name: data.name, email: data.email, phone: data.phone }),
        keepalive: true,
    }).catch(() => {});
}

export async function submitOrder(data: OrderRequestData) {
    if (!CRM_URL) throw new Error("CRM URL is not configured");

    const payload = {
        ...data,
        type: "standard_order",
        ref: getPartnerRef(),
        timestamp: new Date().toISOString(),
        token: CRM_TOKEN
    };

    const response = await fetch(CRM_URL, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
    });

    const result = await handleResponse(response);
    creditPartnerReferral(data);
    return result;
}

export async function submitCustomRequest(data: CustomRequestData) {
    if (!CRM_URL) throw new Error("CRM URL is not configured");

    const payload = {
        ...data,
        type: "custom_quote",
        ref: getPartnerRef(),
        timestamp: new Date().toISOString(),
        token: CRM_TOKEN
    };

    const response = await fetch(CRM_URL, {
        method: "POST",
        headers: {
            "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
    });

    const result = await handleResponse(response);
    creditPartnerReferral(data);
    return result;
}
