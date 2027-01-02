import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { useFloatingPopover } from '@/hooks/use-floating-popover';
import { cn } from '@/lib/utils';

export type AppSelectOption = {
    value: string;
    label: string;
    subtitle?: string;
    badge?: string | null;
    disabled?: boolean;
};

export interface AppSelectProps {
    id?: string;
    name?: string;
    value: string;
    onChange: (value: string) => void;
    options: AppSelectOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    emptyMessage?: string;
    searchable?: boolean | 'auto';
    shape?: 'rounded' | 'pill';
    size?: 'sm' | 'default';
    tone?: 'default' | 'muted' | 'public';
    disabled?: boolean;
    invalid?: boolean;
    required?: boolean;
    'aria-label'?: string;
    className?: string;
    triggerClassName?: string;
    popoverMinWidth?: number;
}

export function AppSelect({
    id,
    name,
    value,
    onChange,
    options,
    placeholder = 'Pilih opsi',
    searchPlaceholder = 'Cari...',
    emptyMessage = 'Pilihan tidak ditemukan.',
    searchable = false,
    shape = 'rounded',
    size = 'default',
    tone = 'default',
    disabled = false,
    invalid = false,
    required = false,
    'aria-label': ariaLabel,
    className,
    triggerClassName,
    popoverMinWidth = 176,
}: AppSelectProps) {
    const generatedId = React.useId();
    const listboxId = `${id ?? generatedId}-listbox`;

    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const popoverRef = React.useRef<HTMLDivElement>(null);
    const searchInputRef = React.useRef<HTMLInputElement>(null);
    const optionRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const typeAheadBufferRef = React.useRef('');
    const typeAheadTimeoutRef = React.useRef<number | null>(null);

    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [activeIndex, setActiveIndex] = React.useState(-1);

    const isSearchable =
        searchable === true || (searchable === 'auto' && options.length >= 10);

    const close = React.useCallback(() => {
        setOpen(false);
    }, []);

    const { portalContainer, style: popoverStyle } = useFloatingPopover({
        open,
        triggerRef,
        popoverRef,
        onClose: close,
        estimatedHeight: isSearchable ? 300 : 250,
        minWidth: popoverMinWidth,
    });

    const selectedOption = React.useMemo(
        () => options.find((opt) => opt.value === value) ?? null,
        [options, value],
    );

    const filteredOptions = React.useMemo(() => {
        if (!isSearchable) {
            return options;
        }

        const keyword = query.trim().toLowerCase();
        if (keyword === '') {
            return options;
        }

        return options.filter((opt) => {
            const labelMatch = opt.label.toLowerCase().includes(keyword);
            const subtitleMatch = (opt.subtitle ?? '')
                .toLowerCase()
                .includes(keyword);

            return labelMatch || subtitleMatch;
        });
    }, [isSearchable, options, query]);

    React.useEffect(() => {
        if (open) {
            const currentIdx = filteredOptions.findIndex(
                (opt) => opt.value === value && !opt.disabled,
            );
            const fallbackIdx = filteredOptions.findIndex(
                (opt) => !opt.disabled,
            );
            setActiveIndex(currentIdx >= 0 ? currentIdx : fallbackIdx);

            if (isSearchable) {
                window.requestAnimationFrame(() => {
                    searchInputRef.current?.focus();
                });
            }
        } else {
            setQuery('');
            setActiveIndex(-1);
        }
    }, [open]);

    React.useEffect(() => {
        if (!open || !isSearchable) {
            return;
        }

        const firstEnabled = filteredOptions.findIndex((opt) => !opt.disabled);
        setActiveIndex(firstEnabled);
    }, [query, open, isSearchable, filteredOptions]);

    React.useEffect(() => {
        if (!open || activeIndex < 0) {
            return;
        }

        optionRefs.current[activeIndex]?.scrollIntoView({
            block: 'nearest',
        });
    }, [activeIndex, open]);

    React.useEffect(() => {
        return () => {
            if (typeAheadTimeoutRef.current !== null) {
                window.clearTimeout(typeAheadTimeoutRef.current);
            }
        };
    }, []);

    const moveActive = (direction: 1 | -1) => {
        if (filteredOptions.length === 0) {
            return;
        }

        let next = activeIndex;
        for (let step = 0; step < filteredOptions.length; step++) {
            next =
                (next + direction + filteredOptions.length) %
                filteredOptions.length;
            if (!filteredOptions[next]?.disabled) {
                setActiveIndex(next);

                return;
            }
        }
    };

    const handleSelect = (option: AppSelectOption) => {
        if (option.disabled) {
            return;
        }

        onChange(option.value);
        setOpen(false);
        triggerRef.current?.focus();
    };

    const handleKeyNavigation = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            triggerRef.current?.focus();

            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!open) {
                setOpen(true);

                return;
            }
            moveActive(1);

            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (!open) {
                setOpen(true);

                return;
            }
            moveActive(-1);

            return;
        }

        if (event.key === 'Enter' && open) {
            event.preventDefault();
            if (activeIndex >= 0 && filteredOptions[activeIndex]) {
                handleSelect(filteredOptions[activeIndex]);
            } else if (
                filteredOptions.length === 1 &&
                !filteredOptions[0].disabled
            ) {
                handleSelect(filteredOptions[0]);
            }

            return;
        }

        if (
            !isSearchable &&
            open &&
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
        ) {
            typeAheadBufferRef.current += event.key.toLowerCase();
            if (typeAheadTimeoutRef.current !== null) {
                window.clearTimeout(typeAheadTimeoutRef.current);
            }
            typeAheadTimeoutRef.current = window.setTimeout(() => {
                typeAheadBufferRef.current = '';
            }, 600);

            const matchIdx = filteredOptions.findIndex(
                (opt) =>
                    !opt.disabled &&
                    opt.label
                        .toLowerCase()
                        .startsWith(typeAheadBufferRef.current),
            );
            if (matchIdx >= 0) {
                setActiveIndex(matchIdx);
            }
        }
    };

    const triggerToneClasses =
        tone === 'public'
            ? 'border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100/80 dark:border-white/10 dark:bg-[#141c13] dark:text-[#f4f7f3] dark:hover:bg-[#1e281d]'
            : tone === 'muted'
              ? 'border-border bg-muted/40 text-foreground hover:bg-muted/60 dark:bg-[#0b130a]/80'
              : 'border-input bg-background text-foreground dark:bg-[#0b130a]/80';

    const triggerSizeClasses =
        size === 'sm'
            ? 'h-8 py-1.5 pl-3 pr-8 text-xs'
            : 'h-10 py-2 pl-3.5 pr-9 text-sm';

    const triggerShapeClasses =
        shape === 'pill' ? 'rounded-full font-medium' : 'rounded-xl';

    return (
        <div
            className={cn(
                'relative w-full min-w-0 max-w-full',
                className,
            )}
        >
            {name && (
                <input
                    type="hidden"
                    name={name}
                    value={value}
                    required={required}
                />
            )}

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
                onKeyDown={handleKeyNavigation}
                className={cn(
                    'flex w-full min-w-0 max-w-full cursor-pointer items-center justify-between gap-2 overflow-hidden border text-left shadow-2xs transition-colors outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                    'focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-[3px]',
                    'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
                    triggerToneClasses,
                    triggerSizeClasses,
                    triggerShapeClasses,
                    triggerClassName,
                )}
            >
                {selectedOption ? (
                    <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                        <span className="block min-w-0 truncate">
                            {selectedOption.label}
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

            <ChevronsUpDown
                className={cn(
                    'text-muted-foreground pointer-events-none absolute top-1/2 -translate-y-1/2 opacity-60',
                    size === 'sm' ? 'right-2.5 size-3.5' : 'right-3 size-4',
                )}
            />

            {open &&
                portalContainer &&
                createPortal(
                    <div
                        ref={popoverRef}
                        style={popoverStyle}
                        className="border-border bg-popover text-popover-foreground pointer-events-auto overflow-hidden rounded-xl border shadow-lg"
                    >
                        {isSearchable && (
                            <div className="border-border/70 relative flex items-center border-b px-3">
                                <Search className="text-muted-foreground size-4 shrink-0" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={handleKeyNavigation}
                                    placeholder={searchPlaceholder}
                                    aria-label={searchPlaceholder}
                                    autoComplete="off"
                                    className="placeholder:text-muted-foreground h-9 w-full min-w-0 bg-transparent px-2 text-sm outline-none"
                                />
                                {query !== '' && (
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
                                )}
                            </div>
                        )}

                        <div
                            id={listboxId}
                            role="listbox"
                            className="max-h-64 overflow-y-auto p-1"
                        >
                            {filteredOptions.length === 0 ? (
                                <div className="text-muted-foreground py-5 text-center text-xs">
                                    {emptyMessage}
                                </div>
                            ) : (
                                filteredOptions.map((option, index) => {
                                    const isSelected = option.value === value;
                                    const isActive = activeIndex === index;

                                    return (
                                        <button
                                            key={`${option.value}-${index}`}
                                            ref={(node) => {
                                                optionRefs.current[index] =
                                                    node;
                                            }}
                                            type="button"
                                            role="option"
                                            disabled={option.disabled}
                                            aria-selected={isSelected}
                                            onMouseEnter={() => {
                                                if (!option.disabled) {
                                                    setActiveIndex(index);
                                                }
                                            }}
                                            onClick={() => handleSelect(option)}
                                            className={cn(
                                                'flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45',
                                                size === 'sm'
                                                    ? 'py-1.5 text-xs'
                                                    : 'text-sm',
                                                isActive
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'hover:bg-accent/60',
                                                isSelected &&
                                                    !isActive &&
                                                    'bg-primary/5',
                                            )}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div
                                                    className={cn(
                                                        'text-foreground line-clamp-2 leading-snug',
                                                        isSelected
                                                            ? 'font-semibold'
                                                            : 'font-normal',
                                                    )}
                                                >
                                                    {option.label}
                                                </div>
                                                {option.subtitle && (
                                                    <div className="text-muted-foreground mt-0.5 truncate text-[11px]">
                                                        {option.subtitle}
                                                    </div>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <Check className="text-primary mt-0.5 size-3.5 shrink-0" />
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>,
                    portalContainer,
                )}
        </div>
    );
}
