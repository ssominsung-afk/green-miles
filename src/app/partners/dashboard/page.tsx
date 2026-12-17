import { redirect } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/partners/auth';
import { callPartnerApi, PartnerDashboard } from '@/lib/partners/crm';
import { CopyLink } from '@/components/partners/CopyLink';
import { RegisterReferralForm } from '@/components/partners/RegisterReferralForm';

export const dynamic = 'force-dynamic';

const money = (n: number | null) =>
    n === null ? '—' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const date = (s: string) =>
    s ? new Date(s).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const pct = (n: number | null) => (n === null ? '—' : `${Math.round(n * 100)}%`);

export default async function DashboardPage() {
    const session = await getSession();
    if (!session) redirect('/partners');

    const data = await callPartnerApi<PartnerDashboard>('partner_dashboard', { code: session.code });
    if (!data.success) redirect('/partners');

    const { partner, referrals, commissions, settings } = data;
    const active = partner.status.toLowerCase() === 'active';
    const sum = (f: (c: (typeof commissions)[number]) => boolean) =>
        commissions.filter(f).reduce((t, c) => t + (c.commission || 0), 0);
    const thisYear = new Date().getFullYear();
    const totals = {
        pending: sum((c) => c.status.startsWith('Pending')),
        payable: sum((c) => c.status === 'Payable'),
        paidYear: sum((c) => c.status === 'Paid' && new Date(c.paidDate).getFullYear() === thisYear),
        lifetime: sum((c) => c.status === 'Paid'),
    };
    const link = `https://www.a3pallet.com/?ref=${partner.code}`;

    return (
        <div className="space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Hi, {partner.name.split(' ')[0]}</h1>
                    <p className="text-sm text-muted-foreground">
                        Partner code <strong>{partner.code}</strong> · Status <strong>{partner.status}</strong>
                    </p>
                </div>
                <form action="/api/partners/logout" method="post">
                    <Button variant="outline" size="sm" type="submit">Log out</Button>
                </form>
            </div>

            {!active && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
                    Your application is under review. We&apos;ll activate your account after we verify your W-9
                    (W-9 status: {partner.w9Received || 'No'}). Referrals can be registered once you&apos;re active.
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Pending (awaiting customer payment)" value={money(totals.pending)} />
                <Stat label="Payable (customer paid)" value={money(totals.payable)} />
                <Stat label={`Paid in ${thisYear}`} value={money(totals.paidYear)} />
                <Stat label="Paid all-time" value={money(totals.lifetime)} />
            </div>

            <Card>
                <CardHeader><CardTitle>Your referral link</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    <CopyLink value={link} />
                    <p className="text-xs text-muted-foreground">
                        Customers who request a quote within 90 days of opening this link are credited to you.
                        You earn {pct(settings.firstRate)} for a customer&apos;s first {Math.round(settings.firstDays / 30.4)} months of orders,
                        then {pct(settings.afterRate)}.
                    </p>
                </CardContent>
            </Card>

            {active && (
                <Card>
                    <CardHeader><CardTitle>Register a customer you&apos;re working</CardTitle></CardHeader>
                    <CardContent>
                        <RegisterReferralForm protectionDays={settings.protectionDays} />
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader><CardTitle>Your customers ({referrals.length})</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                    {referrals.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No customers yet.</p>
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="text-left text-muted-foreground">
                                <tr><th className="py-2 pr-4">Company</th><th className="pr-4">Contact</th><th className="pr-4">Source</th><th className="pr-4">Status</th><th className="pr-4">Registered</th><th>Protected until</th></tr>
                            </thead>
                            <tbody>
                                {referrals.map((r) => (
                                    <tr key={r.id} className="border-t">
                                        <td className="py-2 pr-4 font-medium">{r.company}</td>
                                        <td className="pr-4">{r.contactName}</td>
                                        <td className="pr-4">{r.source}</td>
                                        <td className="pr-4">{r.status}</td>
                                        <td className="pr-4">{date(r.registeredAt)}</td>
                                        <td>{r.status === 'Won' ? 'Yours (has orders)' : date(r.protectedUntil)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle>Orders &amp; commissions</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                    {commissions.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No orders yet. Orders appear here once A3 Pallet records them.</p>
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="text-left text-muted-foreground">
                                <tr><th className="py-2 pr-4">Order date</th><th className="pr-4">Customer</th><th className="pr-4">Order #</th><th className="pr-4 text-right">Order amount</th><th className="pr-4 text-right">Gross profit</th><th className="pr-4 text-right">Rate</th><th className="pr-4 text-right">Commission</th><th className="pr-4">Status</th><th>Paid on</th></tr>
                            </thead>
                            <tbody>
                                {[...commissions].sort((a, b) => b.orderDate.localeCompare(a.orderDate)).map((c) => (
                                    <tr key={c.id} className="border-t">
                                        <td className="py-2 pr-4">{date(c.orderDate)}</td>
                                        <td className="pr-4 font-medium">{c.company}</td>
                                        <td className="pr-4">{c.orderNumber}</td>
                                        <td className="pr-4 text-right">{money(c.orderAmount)}</td>
                                        <td className="pr-4 text-right">{money(c.grossProfit)}</td>
                                        <td className="pr-4 text-right">{pct(c.rate)}</td>
                                        <td className="pr-4 text-right font-semibold">{money(c.commission)}</td>
                                        <td className="pr-4">{c.status}</td>
                                        <td>{date(c.paidDate)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
    );
}
