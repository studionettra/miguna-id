import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';
import { router } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import { trackMetaEvent } from '@/lib/meta-pixel';

const STORAGE_KEY = 'miguna_guest_wishlist_ids_v1';

interface WishlistContextValue {
    wishlistIds: number[];
    wishlistCount: number;
    initialized: boolean;
    loading: boolean;
    isWishlisted: (productId: number) => boolean;
    toggleWishlist: (productId: number, title?: string) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({
    children,
    initialUserId = null,
}: {
    children: ReactNode;
    initialUserId?: number | null;
}) {
    const [userId, setUserId] = useState<number | null>(initialUserId);
    const [wishlistIds, setWishlistIds] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [initialized, setInitialized] = useState(false);

    useEffect(() => {
        setUserId(initialUserId);
    }, [initialUserId]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const syncUserFromPage = (page: {
            props?: { auth?: { user?: { id?: number | null } | null } };
        }) => {
            const nextUserId = page?.props?.auth?.user?.id ?? null;
            setUserId((prev) => (prev === nextUserId ? prev : nextUserId));
        };

        const unbindNavigate = router.on('navigate', (event) => {
            syncUserFromPage(event.detail.page);
        });
        const unbindSuccess = router.on('success', (event) => {
            syncUserFromPage(event.detail.page);
        });

        return () => {
            unbindNavigate();
            unbindSuccess();
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        let cancelled = false;

        if (userId) {
            axios
                .get('/wishlist/ids')
                .then(async (res) => {
                    if (cancelled) return;
                    const dbIds = Array.isArray(res.data?.ids)
                        ? res.data.ids.map(Number)
                        : [];
                    setWishlistIds(dbIds);

                    const saved = localStorage.getItem(STORAGE_KEY);
                    if (saved) {
                        try {
                            const guestIds = JSON.parse(saved);
                            if (
                                Array.isArray(guestIds) &&
                                guestIds.length > 0
                            ) {
                                await axios.post('/wishlist/sync', {
                                    ids: guestIds,
                                });
                                localStorage.removeItem(STORAGE_KEY);
                                const syncedRes =
                                    await axios.get('/wishlist/ids');
                                if (
                                    !cancelled &&
                                    Array.isArray(syncedRes.data?.ids)
                                ) {
                                    setWishlistIds(
                                        syncedRes.data.ids.map(Number),
                                    );
                                }
                            } else {
                                localStorage.removeItem(STORAGE_KEY);
                            }
                        } catch {
                            localStorage.removeItem(STORAGE_KEY);
                        }
                    }
                })
                .catch(() => {})
                .finally(() => {
                    if (!cancelled) setInitialized(true);
                });
        } else {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    setWishlistIds(
                        Array.isArray(parsed) ? parsed.map(Number) : [],
                    );
                } else {
                    setWishlistIds([]);
                }
            } catch {
                setWishlistIds([]);
            } finally {
                setInitialized(true);
            }
        }

        return () => {
            cancelled = true;
        };
    }, [userId]);

    const isWishlisted = useCallback(
        (productId: number) => wishlistIds.includes(Number(productId)),
        [wishlistIds],
    );

    const toggleWishlist = useCallback(
        async (productId: number, title?: string) => {
            const id = Number(productId);
            const willAdd = !wishlistIds.includes(id);

            if (userId) {
                setLoading(true);
                try {
                    const res = await axios.post(`/wishlist/toggle/${id}`);
                    if (res.data?.in_wishlist) {
                        setWishlistIds((prev) =>
                            prev.includes(id) ? prev : [...prev, id],
                        );
                        toast.success(
                            title
                                ? `"${title}" disimpan ke wishlist.`
                                : 'Produk disimpan ke wishlist.',
                        );
                        trackMetaEvent('AddToWishlist', {
                            content_ids: [String(id)],
                            content_name: title,
                            content_type: 'product',
                        });
                    } else {
                        setWishlistIds((prev) => prev.filter((i) => i !== id));
                        toast.info(
                            title
                                ? `"${title}" dihapus dari wishlist.`
                                : 'Produk dihapus dari wishlist.',
                        );
                    }
                } catch {
                    toast.error('Gagal memperbarui wishlist.');
                } finally {
                    setLoading(false);
                }
            } else {
                const nextIds = willAdd
                    ? wishlistIds.includes(id)
                        ? wishlistIds
                        : [...wishlistIds, id]
                    : wishlistIds.filter((i) => i !== id);

                if (willAdd) {
                    toast.success(
                        title
                            ? `"${title}" disimpan ke wishlist.`
                            : 'Produk disimpan ke wishlist.',
                    );
                    trackMetaEvent('AddToWishlist', {
                        content_ids: [String(id)],
                        content_name: title,
                        content_type: 'product',
                    });
                } else {
                    toast.info(
                        title
                            ? `"${title}" dihapus dari wishlist.`
                            : 'Produk dihapus dari wishlist.',
                    );
                }

                setWishlistIds(nextIds);
                if (typeof window !== 'undefined') {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
                }
            }
        },
        [userId, wishlistIds],
    );

    return (
        <WishlistContext.Provider
            value={{
                wishlistIds,
                wishlistCount: wishlistIds.length,
                initialized,
                loading,
                isWishlisted,
                toggleWishlist,
            }}
        >
            {children}
        </WishlistContext.Provider>
    );
}

export function useWishlistContext(): WishlistContextValue {
    const context = useContext(WishlistContext);
    if (!context) {
        return {
            wishlistIds: [],
            wishlistCount: 0,
            initialized: false,
            loading: false,
            isWishlisted: () => false,
            toggleWishlist: async () => {},
        };
    }

    return context;
}
