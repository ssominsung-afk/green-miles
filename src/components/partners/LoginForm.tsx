'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginForm() {
    const router = useRouter();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setBusy(true);
        setError('');
        const form = new FormData(e.currentTarget);
        const res = await fetch('/api/partners/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
        });
        const data = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok || !data.success) {
            setError(data.error || 'Login failed.');
            return;
        }
        router.push('/partners/dashboard');
        router.refresh();
    }

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Logging in…' : 'Log in'}
            </Button>
            <p className="text-xs text-muted-foreground">
                Forgot your password? Email sales@a3pallet.com and we&apos;ll reset it.
            </p>
        </form>
    );
}
