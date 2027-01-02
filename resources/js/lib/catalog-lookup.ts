import type { AsyncComboboxResult } from '@/components/ui/async-combobox';
import { products as lookupProducts } from '@/routes/admin/lookups';

export type LookupProductVariation = {
    id: number;
    name: string;
    price: number;
    access_strategy?: string;
};

export type LookupProductItem = {
    id: number;
    title: string;
    slug: string;
    is_active?: boolean;
    variations?: LookupProductVariation[];
};

export interface FetchAdminProductsParams {
    query: string;
    signal: AbortSignal;
    limit?: number;
    activeOnly?: boolean;
    activeVariationsOnly?: boolean;
    excludeId?: number;
    withVariations?: boolean;
}

export async function fetchAdminProductOptions({
    query,
    signal,
    limit = 10,
    activeOnly = false,
    activeVariationsOnly = false,
    excludeId,
    withVariations = false,
}: FetchAdminProductsParams): Promise<AsyncComboboxResult> {
    const url = lookupProducts.url({
        query: {
            q: query || undefined,
            limit,
            active_only: activeOnly ? 1 : undefined,
            active_variations_only: activeVariationsOnly ? 1 : undefined,
            exclude_id: excludeId,
            with_variations: withVariations ? 1 : undefined,
        },
    });

    const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal,
    });

    if (!response.ok) {
        throw new Error('Gagal memuat daftar produk.');
    }

    const payload = (await response.json()) as {
        items?: LookupProductItem[];
        total?: number;
        has_more?: boolean;
    };

    return {
        items: (payload.items ?? []).map((item) => ({
            id: item.id,
            title: item.title,
            subtitle: `/products/${item.slug}`,
            badge: item.is_active === false ? 'Nonaktif' : null,
            meta: item,
        })),
        total: typeof payload.total === 'number' ? payload.total : 0,
        hasMore: Boolean(payload.has_more),
    };
}
