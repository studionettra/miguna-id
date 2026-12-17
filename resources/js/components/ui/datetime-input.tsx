import * as React from 'react';
import { format, setHours, setMinutes } from 'date-fns';
import { Calendar as CalendarIcon, Clock, X } from 'lucide-react';
import {
    CalendarPanel,
    formatDigitsWithPattern,
} from '@/components/ui/calendar-popover';
import {
    formatIsoDateTimeToDisplay,
    parseDateValue,
    parseDisplayDateTimeToIso,
    toLocalDateTimeInputValue,
} from '@/lib/date';
import { cn } from '@/lib/utils';

export interface DateTimeInputProps {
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

const HOURS = Array.from({ length: 24 }, (_, idx) =>
    String(idx).padStart(2, '0'),
);
const MINUTES = Array.from({ length: 60 }, (_, idx) =>
    String(idx).padStart(2, '0'),
);

/**
 * Date-time input displaying `dd-mm-yyyy HH:mm` (24-hour Indonesian format),
 * while emitting `YYYY-MM-DDTHH:mm` values for Laravel validation compatibility.
 */
export function DateTimeInput({
    id,
    name,
    value,
    onChange,
    placeholder = 'dd-mm-yyyy jj:mm',
    'aria-label': ariaLabel,
    className,
    wrapperClassName,
    disabled = false,
    required = false,
    clearable = true,
    align = 'left',
}: DateTimeInputProps) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [open, setOpen] = React.useState(false);
    const [displayText, setDisplayText] = React.useState(() =>
        formatIsoDateTimeToDisplay(value),
    );
    const [viewDate, setViewDate] = React.useState<Date>(
        () => parseDateValue(value) ?? new Date(),
    );

    React.useEffect(() => {
        setDisplayText(formatIsoDateTimeToDisplay(value));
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

    const selectedDate = parseDateValue(value);
    const currentHour = selectedDate
        ? format(selectedDate, 'HH')
        : format(new Date(), 'HH');
    const currentMinute = selectedDate
        ? format(selectedDate, 'mm')
        : format(new Date(), 'mm');

    const commitDate = (date: Date) => {
        const iso = toLocalDateTimeInputValue(date);
        onChange(iso);
        setDisplayText(formatIsoDateTimeToDisplay(iso));
        setViewDate(date);
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        const formatted = formatDigitsWithPattern(raw, true);
        setDisplayText(formatted);

        if (formatted === '') {
            onChange('');
            return;
        }

        const iso = parseDisplayDateTimeToIso(formatted);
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

        const iso = parseDisplayDateTimeToIso(displayText);
        if (iso) {
            if (iso !== value) {
                onChange(iso);
            }
            setDisplayText(formatIsoDateTimeToDisplay(iso));
        } else {
            setDisplayText(formatIsoDateTimeToDisplay(value));
        }
    };

    const handleSelectDay = (day: Date) => {
        const withTime = setMinutes(
            setHours(day, Number(currentHour)),
            Number(currentMinute),
        );
        commitDate(withTime);
    };

    const handleHourChange = (hourStr: string) => {
        const base = selectedDate ?? new Date();
        commitDate(setHours(base, Number(hourStr)));
    };

    const handleMinuteChange = (minuteStr: string) => {
        const base = selectedDate ?? new Date();
        commitDate(setMinutes(base, Number(minuteStr)));
    };

    const handleClear = () => {
        onChange('');
        setDisplayText('');
        setOpen(false);
    };

    return (
        <div
            ref={containerRef}
            className={cn('relative w-full', wrapperClassName)}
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
                    maxLength={16}
                    className={cn(
                        'focus:border-primary focus:ring-primary w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 pr-16 text-sm text-zinc-900 shadow-sm transition-colors placeholder:text-zinc-400 hover:bg-zinc-50 focus:bg-white focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100',
                        !clearable && 'pr-10',
                        className,
                    )}
                />

                <div className="absolute inset-y-0 right-2.5 flex items-center gap-1">
                    {clearable && displayText && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Hapus tanggal dan waktu"
                            className="flex size-6 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label="Buka pemilih tanggal dan waktu"
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 disabled:pointer-events-none disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                        <CalendarIcon className="size-4" />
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
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => commitDate(new Date())}
                                        className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-rose-50 dark:text-[#F85A89] dark:hover:bg-rose-950/40"
                                    >
                                        Sekarang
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
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="cursor-pointer rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
                                >
                                    Selesai
                                </button>
                            </>
                        }
                    >
                        <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                <Clock className="size-3.5" />
                                Waktu (WIB/Lokal)
                            </span>
                            <div className="flex items-center gap-1">
                                <select
                                    aria-label="Jam"
                                    value={currentHour}
                                    onChange={(e) =>
                                        handleHourChange(e.target.value)
                                    }
                                    className="cursor-pointer rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-semibold text-zinc-900 focus:border-[#ED2144] focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                                >
                                    {HOURS.map((h) => (
                                        <option key={h} value={h}>
                                            {h}
                                        </option>
                                    ))}
                                </select>
                                <span className="text-xs font-bold text-zinc-500">
                                    :
                                </span>
                                <select
                                    aria-label="Menit"
                                    value={currentMinute}
                                    onChange={(e) =>
                                        handleMinuteChange(e.target.value)
                                    }
                                    className="cursor-pointer rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-semibold text-zinc-900 focus:border-[#ED2144] focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                                >
                                    {MINUTES.map((m) => (
                                        <option key={m} value={m}>
                                            {m}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </CalendarPanel>
                </div>
            )}
        </div>
    );
}
