import { AGREEMENT_TITLE, AGREEMENT_VERSION } from '@/lib/partners/agreement';
import { AgreementText } from '@/components/partners/AgreementText';

export default function AgreementPage() {
    return (
        <article className="max-w-3xl space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">{AGREEMENT_TITLE}</h1>
            <p className="text-sm text-muted-foreground">Version {AGREEMENT_VERSION}</p>
            <AgreementText />
        </article>
    );
}
