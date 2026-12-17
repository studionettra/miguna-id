import * as React from 'react';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import {
    CalendarPanel,
    formatDigitsWithPattern,
} from '@/components/ui/calendar-popover';
import {
    formatIsoDateToDisplay,
    parseDateValue,
    parseDisplayDateToIso,
    toIsoDateValue,
} from '@/lib/date';
import { cn } from '@/lib/utils';

export interface DateInputProps {
    id?: string;
    name?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    'aria-label'?: string;
    className?: string;
    wrapperClassName?: string;
    disabled?: boolean;
    required?: boolean;
    clearable?: boolean;
    align?: 'left' | 'right';
}

/**
 * Date input displaying `dd-mm-yyyy` with an Indonesian calendar popover,
 * while emitting ISO `YYYY-MM-DD` values for backend compatibility.
 */
export function DateInput({
    id,
    name,
    value,
    onChange,
    placeholder = 'dd-mm-yyyy',
    'aria-label': ariaLabel,
    className,
    wrapperClassName,
    disabled = false,
    required = false,
    clearable = true,
    align = 'left',
}: DateInputProps) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [open, setOpen] = React.useState(false);
    const [displayText, setDisplayText] = React.useState(() =>
        formatIsoDateToDisplay(value),
    );
    const [viewDate, setViewDate] = React.useState<Date>(
        () => parseDateValue(value) ?? new Date(),
    );

    React.useEffect(() => {
        setDisplayText(formatIsoDateToDisplay(value));
        const parsed = parseDateValue(value);
        if (parsed) {
            setViewDate(parsed);
        }
    }, [value]);

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const handlePointerDown = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        const formatted = formatDigitsWithPattern(raw, false);
        setDisplayText(formatted);

        if (formatted === '') {
            onChange('');
            return;
        }

        const iso = parseDisplayDateToIso(formatted);
        if (iso) {
            onChange(iso);
            const parsed = parseDateValue(iso);
            if (parsed) {
                setViewDate(parsed);
            }
        }
    };

    const handleBlur = () => {
        if (displayText.trim() === '') {
            if (value !== '') {
                onChange('');
            }
            return;
        }

        const iso = parseDisplayDateToIso(displayText);
        if (iso) {
            if (iso !== value) {
                onChange(iso);
            }
            setDisplayText(formatIsoDateToDisplay(iso));
        } else {
            setDisplayText(formatIsoDateToDisplay(value));
        }
    };

    const handleSelectDay = (date: Date) => {
        const iso = toIsoDateValue(date);
        onChange(iso);
        setDisplayText(formatIsoDateToDisplay(iso));
        setViewDate(date);
        setOpen(false);
    };

    const handleClear = () => {
        onChange('');
        setDisplayText('');
        setOpen(false);
    };

    const selectedDate = parseDateValue(value);

    return (
        <div
            ref={containerRef}
            className={cn('relative inline-block', wrapperClassName)}
        >
            <div className="relative flex items-center">
                <input
                    id={id}
                    name={name}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={displayText}
                    onChange={handleTextChange}
                    onBlur={handleBlur}
                    placeholder={placeholder}
                    aria-label={ariaLabel}
                    disabled={disabled}
                    required={required}
                    maxLength={10}
                    className={cn(
                        'border-border/70 w-36 rounded-xl border bg-zinc-50 py-1.5 pr-12 pl-3 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-[#ED2144] focus:ring-2 focus:ring-[#ED2144]/20 focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-800 dark:text-zinc-100',
                        !clearable && 'pr-8',
                        className,
                    )}
                />

                <div className="absolute inset-y-0 right-1.5 flex items-center gap-0.5">
                    {clearable && displayText && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Hapus tanggal"
                            className="flex size-5 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                        >
                            <X className="size-3" />
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label="Buka kalender"
                        className="flex size-6 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 disabled:pointer-events-none disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                    >
                        <CalendarIcon className="size-3.5" />
                    </button>
                </div>
            </div>

            {open && !disabled && (
                <div
                    className={cn(
                        'absolute top-full z-50 mt-1.5',
                        align === 'right' ? 'right-0' : 'left-0',
                    )}
                >
                    <CalendarPanel
                        selectedDate={selectedDate}
                        viewDate={viewDate}
                        onViewDateChange={setViewDate}
                        onSelectDate={handleSelectDay}
                        footer={
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleSelectDay(new Date())}
                                    className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-rose-50 dark:text-[#F85A89] dark:hover:bg-rose-950/40"
                                >
                                    Hari Ini
                                </button>
                                {clearable && (
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                    >
                                        Kosongkan
                                    </button>
                                )}
                            </>
                        }
                    />
                </div>
            )}
        </div>
    );
}
