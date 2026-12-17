import Link from 'next/link';
import { SignupForm } from '@/components/partners/SignupForm';
import { AgreementText } from '@/components/partners/AgreementText';
import { AGREEMENT_TITLE } from '@/lib/partners/agreement';

export default function SignupPage() {
    return (
        <div className="max-w-2xl space-y-8">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Apply to be a Sales Partner</h1>
                <p className="text-muted-foreground">
                    We review every application. Once your W-9 is verified we&apos;ll activate your account and email you.
                    Already applied? <Link href="/partners" className="text-primary hover:underline">Log in</Link>
                </p>
            </div>
            <div className="rounded-lg border p-5 max-h-80 overflow-y-auto bg-muted/20">
                <h2 className="font-bold mb-3">{AGREEMENT_TITLE}</h2>
                <AgreementText />
            </div>
            <SignupForm />
        </div>
    );
}
