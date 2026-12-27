import { format, isValid, parse } from 'date-fns';
import { id } from 'date-fns/locale';

export type DateInputValue = string | Date | null | undefined;

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ISO_LOCAL_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/;
const DISPLAY_DATE_REGEX = /^(\d{2})-(\d{2})-(\d{4})$/;
const DISPLAY_DATETIME_REGEX = /^(\d{2})-(\d{2})-(\d{4})[ ,T]+(\d{2}):(\d{2})$/;

/**
 * Parse a date string or Date instance into a valid local Date object.
 * Handles date-only strings (`YYYY-MM-DD`) in local time to prevent UTC day shifts.
 */
export function parseDateValue(value: DateInputValue): Date | null {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return isValid(value) ? value : null;
    }

    const trimmed = String(value).trim();
    if (!trimmed) {
        return null;
    }

    if (ISO_DATE_ONLY_REGEX.test(trimmed)) {
        const parsed = parse(trimmed, 'yyyy-MM-dd', new Date());
        return isValid(parsed) ? parsed : null;
    }

    if (ISO_LOCAL_DATETIME_REGEX.test(trimmed)) {
        const normalized = trimmed.replace(' ', 'T');
        const pattern =
            normalized.length === 19
                ? "yyyy-MM-dd'T'HH:mm:ss"
                : "yyyy-MM-dd'T'HH:mm";
        const parsed = parse(normalized, pattern, new Date());
        return isValid(parsed) ? parsed : null;
    }

    const parsed = new Date(trimmed);
    return isValid(parsed) ? parsed : null;
}

/**
 * Format a date as Indonesian numeric date (`dd-MM-yyyy`), e.g. `17-12-2026`.
 */
export function formatDate(value: DateInputValue, fallback = '-'): string {
    const date = parseDateValue(value);
    if (!date) {
        return fallback;
    }
    return format(date, 'dd-MM-yyyy', { locale: id });
}

/**
 * Format a date and time as Indonesian 24-hour numeric format (`dd-MM-yyyy, HH:mm`).
 */
export function formatDateTime(value: DateInputValue, fallback = '-'): string {
    const date = parseDateValue(value);
    if (!date) {
        return fallback;
    }
    return format(date, 'dd-MM-yyyy, HH:mm', { locale: id });
}

/**
 * Format a date and time with seconds (`dd-MM-yyyy, HH:mm:ss`) for audit and webhook logs.
 */
export function formatDateTimeWithSeconds(
    value: DateInputValue,
    fallback = '-',
): string {
    const date = parseDateValue(value);
    if (!date) {
        return fallback;
    }
    return format(date, 'dd-MM-yyyy, HH:mm:ss', { locale: id });
}

/**
 * Format a date in long Indonesian editorial format (`17 Desember 2026`).
 */
export function formatDateLong(value: DateInputValue, fallback = '-'): string {
    const date = parseDateValue(value);
    if (!date) {
        return fallback;
    }
    return format(date, 'd MMMM yyyy', { locale: id });
}

/**
 * Format a Date or timestamp into `YYYY-MM-DD` in local time.
 */
export function toIsoDateValue(value: DateInputValue): string {
    const date = parseDateValue(value);
    if (!date) {
        return '';
    }
    return format(date, 'yyyy-MM-dd');
}

/**
 * Format a Date or timestamp into `YYYY-MM-DDTHH:mm` in local time.
 */
export function toLocalDateTimeInputValue(value: DateInputValue): string {
    const date = parseDateValue(value);
    if (!date) {
        return '';
    }
    return format(date, "yyyy-MM-dd'T'HH:mm");
}

/**
 * Get the current local date-time formatted as `YYYY-MM-DDTHH:mm`.
 */
export function getCurrentLocalDateTimeInputValue(): string {
    return toLocalDateTimeInputValue(new Date());
}

/**
 * Convert a local `YYYY-MM-DDTHH:mm` input string into an ISO 8601 UTC string
 * so the server stores the exact instant selected in the user's browser timezone.
 */
export function localDateTimeInputToIso(value: DateInputValue): string {
    const date = parseDateValue(value);
    if (!date) {
        return '';
    }
    return date.toISOString();
}

/**
 * Format an ISO `YYYY-MM-DD` value as `dd-MM-yyyy` for display inside inputs.
 */
export function formatIsoDateToDisplay(isoDate: string): string {
    if (!isoDate) {
        return '';
    }
    const date = parseDateValue(isoDate);
    if (!date) {
        return '';
    }
    return format(date, 'dd-MM-yyyy');
}

/**
 * Parse a `dd-MM-yyyy` string into `YYYY-MM-DD` if it represents a valid calendar date.
 */
export function parseDisplayDateToIso(displayDate: string): string | null {
    const trimmed = displayDate.trim();
    const match = DISPLAY_DATE_REGEX.exec(trimmed);
    if (!match) {
        return null;
    }

    const parsed = parse(trimmed, 'dd-MM-yyyy', new Date());
    if (!isValid(parsed)) {
        return null;
    }

    // Verify no rollover occurred (e.g., 31-02-2026 rolling into March).
    if (format(parsed, 'dd-MM-yyyy') !== trimmed) {
        return null;
    }

    return format(parsed, 'yyyy-MM-dd');
}

/**
 * Format a `YYYY-MM-DDTHH:mm` value as `dd-MM-yyyy HH:mm` for display inside inputs.
 */
export function formatIsoDateTimeToDisplay(isoDateTime: string): string {
    if (!isoDateTime) {
        return '';
    }
    const date = parseDateValue(isoDateTime);
    if (!date) {
        return '';
    }
    return format(date, 'dd-MM-yyyy HH:mm');
}

/**
 * Parse a `dd-MM-yyyy HH:mm` string into `YYYY-MM-DDTHH:mm` if valid.
 */
export function parseDisplayDateTimeToIso(
    displayDateTime: string,
): string | null {
    const trimmed = displayDateTime.trim();
    const match = DISPLAY_DATETIME_REGEX.exec(trimmed);
    if (!match) {
        return null;
    }

    const normalized = `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}`;
    const parsed = parse(normalized, 'dd-MM-yyyy HH:mm', new Date());
    if (!isValid(parsed)) {
        return null;
    }

    if (format(parsed, 'dd-MM-yyyy HH:mm') !== normalized) {
        return null;
    }

    return format(parsed, "yyyy-MM-dd'T'HH:mm");
}
