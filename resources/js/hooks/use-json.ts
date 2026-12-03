import { useEffect, useState } from 'react';

/** Fetches JSON for a URL, shortly after it stops changing. `null` while there is nothing to show. */
export function useJson<T>(url: string | null): T | null {
    const [result, setResult] = useState<{ url: string; data: T } | null>(null);

    useEffect(() => {
        if (!url) return;

        const controller = new AbortController();
        const timer = setTimeout(() => {
            fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
                .then((response) => (response.ok ? (response.json() as Promise<T>) : Promise.reject(new Error())))
                .then((data) => setResult({ url, data }))
                .catch(() => undefined);
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [url]);

    return url && result?.url === url ? result.data : null;
}
