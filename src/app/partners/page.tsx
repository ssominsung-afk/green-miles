import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSession } from '@/lib/partners/auth';
import { LoginForm } from '@/components/partners/LoginForm';

export default async function PartnersHome() {
    if (await getSession()) redirect('/partners/dashboard');

    return (
        <div className="grid gap-10 md:grid-cols-2 items-start">
            <div className="space-y-5">
                <h1 className="text-3xl font-bold tracking-tight">A3 Pallet Sales Partners</h1>
                <p className="text-muted-foreground leading-relaxed">
                    Refer warehouses, manufacturers and 3PLs to A3 Pallet and earn commission on every order they pay for.
                </p>
                <ul className="space-y-2 text-sm">
                    <li><strong>30% of our gross profit</strong> on a customer&apos;s orders in their first year</li>
                    <li>Paid after the customer pays. Track every referral and payout here.</li>
                </ul>
                <p className="text-xs text-muted-foreground">
                    Full commission terms are in the <Link href="/partners/agreement" className="underline">partner agreement</Link>.
                </p>
                <p className="text-sm text-muted-foreground">
                    New partner? <Link href="/partners/signup" className="text-primary font-semibold hover:underline">Apply here</Link>
                    {' '}· <Link href="/partners/agreement" className="hover:underline">Read the partner agreement</Link>
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Partner log in</CardTitle>
                </CardHeader>
                <CardContent>
                    <LoginForm />
                </CardContent>
            </Card>
        </div>
    );
}
