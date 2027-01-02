import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronsUpDown, Loader2, Search, X } from 'lucide-react';
import { useFloatingPopover } from '@/hooks/use-floating-popover';
import { cn } from '@/lib/utils';

export type AsyncComboboxOption = {
    id: number | string;
    title: string;
    subtitle?: string;
    badge?: string | null;
    meta?: unknown;
};

export type AsyncComboboxResult = {
    items: AsyncComboboxOption[];
    total: number;
    hasMore: boolean;
};

export interface AsyncComboboxProps {
    id?: string;
    value: number | string | '';
    selectedOption: AsyncComboboxOption | null;
    onChange: (option: AsyncComboboxOption | null) => void;
    fetchOptions: (
        query: string,
        signal: AbortSignal,
    ) => Promise<AsyncComboboxResult>;
    cacheKey?: string;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyInitialMessage?: string;
    emptySearchMessage?: string;
    itemUnit?: string;
    size?: 'sm' | 'default';
    tone?: 'default' | 'muted';
    disabled?: boolean;
    invalid?: boolean;
    clearable?: boolean;
    'aria-label'?: string;
    className?: string;
    popoverMinWidth?: number;
}

export function AsyncCombobox({
    id,
    value,
    selectedOption,
    onChange,
    fetchOptions,
    cacheKey = 'default',
    placeholder = 'Pilih item',
    searchPlaceholder = 'Cari...',
    emptyInitialMessage = 'Belum ada data tersedia.',
    emptySearchMessage = 'Data tidak ditemukan.',
    itemUnit = 'item',
    size = 'default',
    tone = 'default',
    disabled = false,
    invalid = false,
    clearable = true,
    'aria-label': ariaLabel,
    className,
    popoverMinWidth = 240,
}: AsyncComboboxProps) {
    const generatedId = React.useId();
    const listboxId = `${id ?? generatedId}-listbox`;

    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const popoverRef = React.useRef<HTMLDivElement>(null);
    const searchInputRef = React.useRef<HTMLInputElement>(null);
    const optionRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const initialCacheRef = React.useRef<Map<string, AsyncComboboxResult>>(
        new Map(),
    );
    const fetchOptionsRef = React.useRef(fetchOptions);

    React.useEffect(() => {
        fetchOptionsRef.current = fetchOptions;
    }, [fetchOptions]);

    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [items, setItems] = React.useState<AsyncComboboxOption[]>([]);
    const [total, setTotal] = React.useState(0);
    const [hasMore, setHasMore] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const [hasError, setHasError] = React.useState(false);
    const [activeIndex, setActiveIndex] = React.useState(-1);
    const [retryNonce, setRetryNonce] = React.useState(0);

    const close = React.useCallback(() => {
        setOpen(false);
    }, []);

    const { portalContainer, style: popoverStyle } = useFloatingPopover({
        open,
        triggerRef,
        popoverRef,
        onClose: close,
        estimatedHeight: 320,
        minWidth: popoverMinWidth,
    });

    React.useEffect(() => {
        setOpen(false);
        setQuery('');
        setItems([]);
        setTotal(0);
        setHasMore(false);
        setHasError(false);
        setActiveIndex(-1);
    }, [cacheKey]);

    React.useEffect(() => {
        if (open) {
            window.requestAnimationFrame(() => {
                searchInputRef.current?.focus();
            });
        } else {
            setQuery('');
            setActiveIndex(-1);
        }
    }, [open]);

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const trimmedQuery = query.trim();

        if (trimmedQuery === '' && retryNonce === 0) {
            const cached = initialCacheRef.current.get(cacheKey);
            if (cached) {
                setItems(cached.items);
                setTotal(cached.total);
                setHasMore(cached.hasMore);
                setHasError(false);
                setLoading(false);
                setActiveIndex(cached.items.length > 0 ? 0 : -1);

                return;
            }
        }

        const controller = new AbortController();
        const delayMs = trimmedQuery === '' ? 0 : 250;

        setLoading(true);
        setHasError(false);

        const timeoutId = window.setTimeout(() => {
            fetchOptionsRef
                .current(trimmedQuery, controller.signal)
                .then((result) => {
                    if (controller.signal.aborted) {
                        return;
                    }

                    if (trimmedQuery === '') {
                        initialCacheRef.current.set(cacheKey, result);
                    }

                    setItems(result.items);
                    setTotal(result.total);
                    setHasMore(result.hasMore);
                    setHasError(false);
                    setActiveIndex(result.items.length > 0 ? 0 : -1);
                })
                .catch((error: unknown) => {
                    if (
                        controller.signal.aborted ||
                        (error instanceof DOMException &&
                            error.name === 'AbortError')
                    ) {
                        return;
                    }

                    setHasError(true);
                    setItems([]);
                    setTotal(0);
                    setHasMore(false);
                    setActiveIndex(-1);
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setLoading(false);
                    }
                });
        }, delayMs);

        return () => {
            window.clearTimeout(timeoutId);
            controller.abort();
        };
    }, [open, query, cacheKey, retryNonce]);

    React.useEffect(() => {
        if (activeIndex < 0) {
            return;
        }

        optionRefs.current[activeIndex]?.scrollIntoView({
            block: 'nearest',
        });
    }, [activeIndex]);

    const handleSelect = (option: AsyncComboboxOption) => {
        onChange(option);
        setOpen(false);
        triggerRef.current?.focus();
    };

    const handleClear = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        onChange(null);
        triggerRef.current?.focus();
    };

    const handleTriggerKeyDown = (
        event: React.KeyboardEvent<HTMLButtonElement>,
    ) => {
        if (disabled) {
            return;
        }

        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
        }
    };

    const handleSearchKeyDown = (
        event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            triggerRef.current?.focus();

            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (items.length === 0) {
                return;
            }
            setActiveIndex((prev) =>
                prev < items.length - 1 ? prev + 1 : 0,
            );

            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (items.length === 0) {
                return;
            }
            setActiveIndex((prev) =>
                prev > 0 ? prev - 1 : items.length - 1,
            );

            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            if (activeIndex >= 0 && items[activeIndex]) {
                handleSelect(items[activeIndex]);
            } else if (items.length === 1) {
                handleSelect(items[0]);
            }
        }
    };

    const hasSelection =
        selectedOption !== null && String(value) !== '';
    const showClearButton = clearable && hasSelection && !disabled;

    return (
        <div
            className={cn(
                'relative w-full min-w-0 max-w-full',
                className,
            )}
        >
            <button
                ref={triggerRef}
                id={id}
                type="button"
                role="combobox"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-controls={listboxId}
                aria-invalid={invalid || undefined}
                onClick={() => setOpen((prev) => !prev)}
                onKeyDown={handleTriggerKeyDown}
                className={cn(
                    'flex w-full min-w-0 max-w-full cursor-pointer items-center gap-2 overflow-hidden rounded-xl border text-left shadow-2xs transition-colors outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                    tone === 'muted'
                        ? 'border-border bg-muted/40 text-foreground hover:bg-muted/60 dark:bg-[#0b130a]/80'
                        : 'border-input bg-background text-foreground dark:bg-[#0b130a]/80',
                    size === 'sm'
                        ? 'h-8 py-1.5 pl-3 text-xs'
                        : 'h-10 py-2 pl-3.5 text-sm',
                    'focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-[3px]',
                    'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
                    showClearButton ? 'pr-15' : 'pr-9',
                )}
            >
                {hasSelection ? (
                    <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                        <span className="block min-w-0 truncate font-normal">
                            {selectedOption.title}
                        </span>
                        {selectedOption.badge && (
                            <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                {selectedOption.badge}
                            </span>
                        )}
                    </span>
                ) : (
                    <span className="text-muted-foreground block min-w-0 flex-1 truncate">
                        {placeholder}
                    </span>
                )}
            </button>

            {showClearButton && (
                <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Hapus pilihan"
                    className="text-muted-foreground hover:bg-accent hover:text-foreground absolute top-1/2 right-8 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md transition-colors"
                >
                    <X className="size-3.5" />
                </button>
            )}

            <ChevronsUpDown className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 opacity-60" />

            {open &&
                portalContainer &&
                createPortal(
                    <div
                        ref={popoverRef}
                        style={popoverStyle}
                        className="border-border bg-popover text-popover-foreground pointer-events-auto overflow-hidden rounded-xl border shadow-lg"
                    >
                        <div className="border-border/70 relative flex items-center border-b px-3">
                            <Search className="text-muted-foreground size-4 shrink-0" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={handleSearchKeyDown}
                                placeholder={searchPlaceholder}
                                aria-label={searchPlaceholder}
                                autoComplete="off"
                                className="placeholder:text-muted-foreground h-10 w-full min-w-0 bg-transparent px-2.5 text-sm outline-none"
                            />
                            {loading ? (
                                <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" />
                            ) : query !== '' ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQuery('');
                                        searchInputRef.current?.focus();
                                    }}
                                    aria-label="Hapus kata pencarian"
                                    className="text-muted-foreground hover:text-foreground flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors"
                                >
                                    <X className="size-3.5" />
                                </button>
                            ) : null}
                        </div>

                        <div
                            id={listboxId}
                            role="listbox"
                            className="max-h-64 overflow-y-auto p-1"
                        >
                            {loading && items.length === 0 ? (
                                <div className="text-muted-foreground flex items-center justify-center gap-2 py-6 text-xs">
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>Memuat daftar...</span>
                                </div>
                            ) : hasError ? (
                                <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
                                    <p className="text-muted-foreground text-xs">
                                        Gagal memuat daftar.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setRetryNonce((prev) => prev + 1)
                                        }
                                        className="border-border bg-background hover:bg-accent text-foreground cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                                    >
                                        Coba lagi
                                    </button>
                                </div>
                            ) : items.length === 0 ? (
                                <div className="text-muted-foreground py-6 text-center text-xs">
                                    {query.trim() !== ''
                                        ? emptySearchMessage
                                        : emptyInitialMessage}
                                </div>
                            ) : (
                                items.map((item, index) => {
                                    const isSelected =
                                        String(value) === String(item.id);
                                    const isActive = activeIndex === index;

                                    return (
                                        <button
                                            key={item.id}
                                            ref={(node) => {
                                                optionRefs.current[index] =
                                                    node;
                                            }}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            onMouseEnter={() =>
                                                setActiveIndex(index)
                                            }
                                            onClick={() => handleSelect(item)}
                                            className={cn(
                                                'flex w-full cursor-pointer items-start justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors',
                                                isActive
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'hover:bg-accent/60',
                                                isSelected &&
                                                    !isActive &&
                                                    'bg-primary/5',
                                            )}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="text-foreground line-clamp-2 text-sm leading-snug font-medium">
                                                    {item.title}
                                                </div>
                                                {item.subtitle && (
                                                    <div className="text-muted-foreground mt-0.5 truncate font-mono text-xs">
                                                        {item.subtitle}
                                                    </div>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <Check className="text-primary mt-0.5 size-4 shrink-0" />
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        {!loading &&
                            !hasError &&
                            items.length > 0 &&
                            hasMore && (
                                <div className="border-border/70 bg-muted/30 text-muted-foreground border-t px-3 py-2 text-xs">
                                    Menampilkan {items.length} dari {total}{' '}
                                    {itemUnit}. Ketik untuk mencari.
                                </div>
                            )}
                    </div>,
                    portalContainer,
                )}
        </div>
    );
}
