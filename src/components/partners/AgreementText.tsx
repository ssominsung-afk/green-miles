import { AGREEMENT_SECTIONS } from '@/lib/partners/agreement';

export function AgreementText() {
    return (
        <div className="space-y-4 text-sm leading-relaxed">
            {AGREEMENT_SECTIONS.map((s) => (
                <section key={s.heading}>
                    <h2 className="font-semibold mb-1">{s.heading}</h2>
                    <p className="text-muted-foreground">{s.body}</p>
                </section>
            ))}
        </div>
    );
}
