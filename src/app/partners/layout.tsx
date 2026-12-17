import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Sales Partner Portal',
    robots: { index: false, follow: false },
};

export default function PartnersLayout({ children }: { children: React.ReactNode }) {
    return <div className="container mx-auto max-w-5xl px-4 py-12">{children}</div>;
}
