import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../lib/apiClient';

interface State<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

// Replaces the six copy-pasted fetch/try/catch blocks and gives every view the
// loading and error states none of them had.
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
    const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null });

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const stableFetcher = useCallback(fetcher, deps);

    const refetch = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: null }));
        try {
            const data = await stableFetcher();
            setState({ data, loading: false, error: null });
        } catch (err) {
            // A 401 unmounts the whole tree via AuthProvider, so there's nothing to show.
            if (err instanceof ApiError && err.status === 401) return;
            setState({
                data: null,
                loading: false,
                error: err instanceof Error ? err.message : 'No se pudieron cargar los datos',
            });
        }
    }, [stableFetcher]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { ...state, refetch, setData: (data: T) => setState((s) => ({ ...s, data })) };
}
