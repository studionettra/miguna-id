import * as React from 'react';
import {
    addMonths,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    isToday,
    setMonth,
    setYear,
    startOfMonth,
    startOfWeek,
    subMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const MONTH_NAMES = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

interface CalendarPanelProps {
    selectedDate: Date | null;
    viewDate: Date;
    onViewDateChange: (date: Date) => void;
    onSelectDate: (date: Date) => void;
    footer?: React.ReactNode;
    children?: React.ReactNode;
}

/**
 * Shared Indonesian calendar grid panel (Monday-first) for DateInput and DateTimeInput.
 */
export function CalendarPanel({
    selectedDate,
    viewDate,
    onViewDateChange,
    onSelectDate,
    footer,
    children,
}: CalendarPanelProps) {
    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(viewDate);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

    const currentYear = new Date().getFullYear();
    const minYear = Math.min(currentYear - 10, viewDate.getFullYear() - 5);
    const maxYear = Math.max(currentYear + 10, viewDate.getFullYear() + 5);
    const yearOptions: number[] = [];
    for (let y = minYear; y <= maxYear; y++) {
        yearOptions.push(y);
    }

    return (
        <div className="border-border bg-popover text-popover-foreground w-72 rounded-2xl border p-3.5 shadow-xl">
            <div className="mb-3 flex items-center justify-between gap-1">
                <button
                    type="button"
                    onClick={() => onViewDateChange(subMonths(viewDate, 1))}
                    aria-label="Bulan sebelumnya"
                    className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors"
                >
                    <ChevronLeft className="size-4" />
                </button>

                <div className="flex items-center gap-1">
                    <select
                        aria-label="Pilih bulan"
                        value={viewDate.getMonth()}
                        onChange={(e) =>
                            onViewDateChange(
                                setMonth(viewDate, Number(e.target.value)),
                            )
                        }
                        className="text-foreground hover:bg-accent focus:border-border cursor-pointer rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold focus:outline-hidden"
                    >
                        {MONTH_NAMES.map((name, idx) => (
                            <option
                                key={name}
                                value={idx}
                                className="bg-popover text-popover-foreground"
                            >
                                {name}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Pilih tahun"
                        value={viewDate.getFullYear()}
                        onChange={(e) =>
                            onViewDateChange(
                                setYear(viewDate, Number(e.target.value)),
                            )
                        }
                        className="text-foreground hover:bg-accent focus:border-border cursor-pointer rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold focus:outline-hidden"
                    >
                        {yearOptions.map((year) => (
                            <option
                                key={year}
                                value={year}
                                className="bg-popover text-popover-foreground"
                            >
                                {year}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => onViewDateChange(addMonths(viewDate, 1))}
                    aria-label="Bulan berikutnya"
                    className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors"
                >
                    <ChevronRight className="size-4" />
                </button>
            </div>

            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_LABELS.map((label) => (
                    <div
                        key={label}
                        className="py-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500"
                    >
                        {label}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {days.map((day) => {
                    const inMonth = isSameMonth(day, viewDate);
                    const selected = selectedDate
                        ? isSameDay(day, selectedDate)
                        : false;
                    const today = isToday(day);

                    return (
                        <button
                            key={day.toISOString()}
                            type="button"
                            onClick={() => onSelectDate(day)}
                            aria-label={format(day, 'd MMMM yyyy', {
                                locale: idLocale,
                            })}
                            className={cn(
                                'flex h-8 w-full cursor-pointer items-center justify-center rounded-lg text-xs font-medium transition-colors',
                                selected
                                    ? 'bg-[#ED2144] font-semibold text-white hover:bg-[#d4193b]'
                                    : inMonth
                                      ? 'text-foreground hover:bg-accent'
                                      : 'text-muted-foreground/50 hover:bg-accent/50',
                                today &&
                                    !selected &&
                                    'ring-1 ring-[#ED2144]/60 font-semibold text-[#ED2144] dark:text-[#F85A89]',
                            )}
                        >
                            {format(day, 'd')}
                        </button>
                    );
                })}
            </div>

            {children}

            {footer && (
                <div className="border-border mt-3 flex items-center justify-between border-t pt-2.5">
                    {footer}
                </div>
            )}
        </div>
    );
}

/**
 * Mask raw user keyboard input into `dd-mm-yyyy` or `dd-mm-yyyy HH:mm` automatically.
 */
export function formatDigitsWithPattern(
    raw: string,
    includeTime: boolean,
): string {
    const digits = raw.replace(/\D/g, '').slice(0, includeTime ? 12 : 8);
    let result = '';

    for (let i = 0; i < digits.length; i++) {
        if (i === 2 || i === 4) {
            result += '-';
        } else if (includeTime && i === 8) {
            result += ' ';
        } else if (includeTime && i === 10) {
            result += ':';
        }
        result += digits[i];
    }

    return result;
}
