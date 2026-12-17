'use client';

import { useEffect } from 'react';

export const PARTNER_REF_COOKIE = 'a3_ref';
const REF_DAYS = 90;

/** Remembers ?ref=CODE from a partner link for 90 days so quote forms can credit the partner. */
export default function PartnerRefTracker() {
    useEffect(() => {
        const ref = new URLSearchParams(window.location.search).get('ref');
        if (!ref) return;
        const code = ref.toUpperCase().replace(/[^A-Z0-9-]/g, '');
        if (code.length < 3 || code.length > 32) return;
        document.cookie = `${PARTNER_REF_COOKIE}=${code}; Max-Age=${REF_DAYS * 86400}; Path=/; SameSite=Lax`;
    }, []);
    return null;
}

export function getPartnerRef(): string | undefined {
    if (typeof document === 'undefined') return undefined;
    const match = document.cookie.match(new RegExp(`(?:^|; )${PARTNER_REF_COOKIE}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : undefined;
}
