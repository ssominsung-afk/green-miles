'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AGREEMENT_VERSION, PAYOUT_METHODS } from '@/lib/partners/agreement';

const MAX_BYTES = 3 * 1024 * 1024;

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

const PAYOUT_HINT: Record<string, string> = {
    'ACH direct deposit': 'Do not enter bank numbers here. We will collect them securely after approval.',
    Zelle: 'Zelle email or phone number.',
};

export function SignupForm() {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const [payoutMethod, setPayoutMethod] = useState<string>(PAYOUT_METHODS[0]);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        const form = new FormData(e.currentTarget);
        if (form.get('password') !== form.get('password2')) {
            setError('Passwords do not match.');
            return;
        }
        const w9 = form.get('w9') as File | null;
        if (!w9 || w9.size === 0) {
            setError('Please attach your signed W-9.');
            return;
        }
        if (w9.size > MAX_BYTES) {
            setError('W-9 file must be 3 MB or smaller.');
            return;
        }
        setBusy(true);
        try {
            const res = await fetch('/api/partners/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: form.get('name'),
                    email: form.get('email'),
                    phone: form.get('phone'),
                    company: form.get('company') || '',
                    employer: form.get('employer'),
                    password: form.get('password'),
                    payoutMethod,
                    payoutDetails: form.get('payoutDetails') || '',
                    signature: form.get('signature'),
                    agreementVersion: AGREEMENT_VERSION,
                    agree: form.get('agree') === 'on',
                    w9: { name: w9.name, mimeType: w9.type || 'application/pdf', base64: await fileToBase64(w9) },
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.success) {
                setError(data.error || 'Sign-up failed.');
                return;
            }
            setDone(true);
        } catch {
            setError('Sign-up failed. Please try again.');
        } finally {
            setBusy(false);
        }
    }

    if (done) {
        return (
            <div className="rounded-lg border p-6 bg-muted/20 space-y-2">
                <h2 className="text-xl font-bold">Application received</h2>
                <p className="text-muted-foreground">
                    Thanks! We&apos;ll review your W-9 and email you when your account is active. You can log in now to see your status.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} className="space-y-6">
            <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="font-semibold mb-2 sm:col-span-2">Your details</legend>
                <Field id="name" label="Full legal name (as on your W-9)" required />
                <Field id="company" label="Your business name (optional)" />
                <Field id="employer" label="Current employer (or &quot;Self-employed&quot;)" required />
                <Field id="email" label="Email" type="email" required autoComplete="email" />
                <Field id="phone" label="Phone" type="tel" required autoComplete="tel" />
                <Field id="password" label="Password (8+ characters)" type="password" required minLength={8} autoComplete="new-password" />
                <Field id="password2" label="Confirm password" type="password" required minLength={8} autoComplete="new-password" />
            </fieldset>

            <fieldset className="space-y-3">
                <legend className="font-semibold mb-2">Required documents</legend>
                <div className="space-y-2">
                    <Label htmlFor="w9">Signed IRS Form W-9 (PDF or photo, max 3 MB)</Label>
                    <Input id="w9" name="w9" type="file" accept=".pdf,image/*" required />
                    <p className="text-xs text-muted-foreground">
                        Download a blank form at{' '}
                        <a href="https://www.irs.gov/pub/irs-pdf/fw9.pdf" target="_blank" rel="noreferrer" className="underline">irs.gov</a>.
                    </p>
                </div>
            </fieldset>

            <fieldset className="space-y-3">
                <legend className="font-semibold mb-2">How should we pay you?</legend>
                <div className="flex flex-wrap gap-4">
                    {PAYOUT_METHODS.map((m) => (
                        <label key={m} className="flex items-center gap-2 text-sm">
                            <input type="radio" name="payoutMethod" value={m} checked={payoutMethod === m} onChange={() => setPayoutMethod(m)} />
                            {m}
                        </label>
                    ))}
                </div>
                {payoutMethod !== 'ACH direct deposit' && (
                    <Textarea name="payoutDetails" placeholder={PAYOUT_HINT[payoutMethod]} rows={2} required />
                )}
                <p className="text-xs text-muted-foreground">{PAYOUT_HINT[payoutMethod]}</p>
            </fieldset>

            <fieldset className="space-y-3">
                <legend className="font-semibold mb-2">Agreement</legend>
                <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" name="agree" required className="mt-1" />
                    I have read and agree to the Independent Sales Partner Agreement above, including the conflicts of interest section, and I understand I am an independent contractor.
                </label>
                <Field id="signature" label="Type your full legal name to sign" required />
            </fieldset>

            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" size="lg" disabled={busy}>
                {busy ? 'Submitting…' : 'Submit application'}
            </Button>
        </form>
    );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<'input'>) {
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} name={id} {...props} />
        </div>
    );
}
