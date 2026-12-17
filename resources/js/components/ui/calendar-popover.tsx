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
        <div className="w-72 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
            <div className="mb-3 flex items-center justify-between gap-1">
                <button
                    type="button"
                    onClick={() => onViewDateChange(subMonths(viewDate, 1))}
                    aria-label="Bulan sebelumnya"
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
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
                        className="cursor-pointer rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 focus:border-zinc-300 focus:outline-hidden dark:text-zinc-100 dark:hover:bg-zinc-800"
                    >
                        {MONTH_NAMES.map((name, idx) => (
                            <option
                                key={name}
                                value={idx}
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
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
                        className="cursor-pointer rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 focus:border-zinc-300 focus:outline-hidden dark:text-zinc-100 dark:hover:bg-zinc-800"
                    >
                        {yearOptions.map((year) => (
                            <option
                                key={year}
                                value={year}
                                className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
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
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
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
                                      ? 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                                      : 'text-zinc-400 hover:bg-zinc-100/60 dark:text-zinc-600 dark:hover:bg-zinc-800/40',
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
                <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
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
