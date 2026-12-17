'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function RegisterReferralForm({ protectionDays }: { protectionDays: number }) {
    const router = useRouter();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [busy, setBusy] = useState(false);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const el = e.currentTarget;
        const form = new FormData(el);
        setBusy(true);
        setMsg(null);
        const res = await fetch('/api/partners/referrals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(form.entries())),
        });
        const data = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok || !data.success) {
            setMsg({ ok: false, text: data.error || 'Could not register this customer.' });
            return;
        }
        el.reset();
        setMsg({ ok: true, text: `Registered. This customer is protected for you for ${protectionDays} days.` });
        router.refresh();
    }

    return (
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <F id="company" label="Customer company *" required />
            <F id="contactName" label="Contact name" />
            <F id="contactEmail" label="Contact email" type="email" />
            <F id="contactPhone" label="Contact phone" type="tel" />
            <div className="sm:col-span-2 space-y-2">
                <Label htmlFor="notes">Notes (what they need, volume, timing)</Label>
                <Input id="notes" name="notes" />
            </div>
            <div className="sm:col-span-2 flex items-center gap-4">
                <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Register customer'}</Button>
                {msg && <p className={`text-sm ${msg.ok ? 'text-green-700' : 'text-destructive'}`}>{msg.text}</p>}
            </div>
        </form>
    );
}

function F({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<'input'>) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} name={id} {...props} />
        </div>
    );
}
