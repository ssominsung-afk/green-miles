'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function CopyLink({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div className="flex gap-2">
            <code className="flex-1 rounded border bg-muted/30 px-3 py-2 text-sm break-all">{value}</code>
            <Button
                type="button"
                variant="outline"
                onClick={async () => {
                    await navigator.clipboard.writeText(value);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                }}
            >
                {copied ? 'Copied' : 'Copy'}
            </Button>
        </div>
    );
}
