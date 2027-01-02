import * as React from 'react';
import { createPortal } from 'react-dom';
import { format, setHours, setMinutes } from 'date-fns';
import { Calendar as CalendarIcon, Clock, X } from 'lucide-react';
import {
    CalendarPanel,
    formatDigitsWithPattern,
} from '@/components/ui/calendar-popover';
import { useFloatingPopover } from '@/hooks/use-floating-popover';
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
    const popoverRef = React.useRef<HTMLDivElement>(null);
    const [open, setOpen] = React.useState(false);
    const [displayText, setDisplayText] = React.useState(() =>
        formatIsoDateTimeToDisplay(value),
    );
    const [viewDate, setViewDate] = React.useState<Date>(
        () => parseDateValue(value) ?? new Date(),
    );

    const close = React.useCallback(() => {
        setOpen(false);
    }, []);

    const { portalContainer, style: popoverStyle } = useFloatingPopover({
        open: open && !disabled,
        triggerRef: containerRef,
        popoverRef,
        onClose: close,
        estimatedHeight: 400,
        fixedWidth: 288,
        align,
    });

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

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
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
                        'border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary hover:bg-muted/30 focus:bg-background w-full rounded-xl border px-4 py-3 pr-16 text-sm shadow-sm transition-colors focus:outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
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
                            className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => setOpen((prev) => !prev)}
                        aria-label="Buka pemilih tanggal dan waktu"
                        className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-50"
                    >
                        <CalendarIcon className="size-4" />
                    </button>
                </div>
            </div>

            {open &&
                !disabled &&
                portalContainer &&
                createPortal(
                    <div
                        ref={popoverRef}
                        style={popoverStyle}
                        className="pointer-events-auto"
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
                                            onClick={() =>
                                                commitDate(new Date())
                                            }
                                            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-[#ED2144] transition-colors hover:bg-rose-50 dark:text-[#F85A89] dark:hover:bg-rose-950/40"
                                        >
                                            Sekarang
                                        </button>
                                        {clearable && (
                                            <button
                                                type="button"
                                                onClick={handleClear}
                                                className="text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer rounded-lg px-2 py-1 text-xs font-medium transition-colors"
                                            >
                                                Kosongkan
                                            </button>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setOpen(false)}
                                        className="cursor-pointer rounded-lg bg-[#313A2E] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white"
                                    >
                                        Selesai
                                    </button>
                                </>
                            }
                        >
                            <div className="border-border mt-3 flex items-center justify-between border-t pt-2.5">
                                <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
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
                                        className="border-input bg-muted text-foreground cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold focus:border-[#ED2144] focus:outline-hidden"
                                    >
                                        {HOURS.map((h) => (
                                            <option key={h} value={h}>
                                                {h}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="text-muted-foreground text-xs font-bold">
                                        :
                                    </span>
                                    <select
                                        aria-label="Menit"
                                        value={currentMinute}
                                        onChange={(e) =>
                                            handleMinuteChange(e.target.value)
                                        }
                                        className="border-input bg-muted text-foreground cursor-pointer rounded-lg border px-2 py-1 text-xs font-semibold focus:border-[#ED2144] focus:outline-hidden"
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
                    </div>,
                    portalContainer,
                )}
        </div>
    );
}
