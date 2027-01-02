import { Link } from '@inertiajs/react';
import {
    BookOpen,
    Calendar,
    CalendarPlus,
    CheckCircle2,
    Clock,
    Download,
    ExternalLink,
    MessageCircle,
    RefreshCw,
    Video,
} from 'lucide-react';
import { useState } from 'react';
import { BookingSlotPicker } from '@/components/booking-slot-picker';
import { formatDateTime } from '@/lib/date';

export interface ResolvedDeliverable {
    id: string | number;
    type: 'url' | 'guide' | 'private_file' | 'booking';
    label: string;
    description?: string | null;
    action_url?: string | null;
    action_label: string;
    open_in_new_tab?: boolean;
    is_primary?: boolean;
    estimated_minutes?: number | null;
    version_label?: string | null;
    file_original_name?: string | null;
    file_size_bytes?: number | null;
    booking_channel?:
        | 'ticket'
        | 'whatsapp'
        | 'external_url'
        | 'internal_calendar'
        | null;
    booking_instructions?: string | null;
}

export interface ServiceFulfillmentInfo {
    status: 'awaiting_schedule' | 'scheduled' | 'completed';
    status_label: string;
    scheduled_at?: string | null;
    meeting_url?: string | null;
    notes?: string | null;
    has_internal_calendar?: boolean;
    slots_url?: string | null;
    reserve_url?: string | null;
    ics_url?: string | null;
    active_booking?: {
        id: number;
        starts_at: string;
        ends_at: string;
        duration_minutes: number;
        status: string;
        reschedule_count: number;
        max_reschedules: number;
        can_reschedule: boolean;
        customer_note?: string | null;
    } | null;
}

const formatFileSize = (bytes?: number | null): string => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function ServiceFulfillmentCard({
    fulfillment,
}: {
    fulfillment: ServiceFulfillmentInfo;
}) {
    const [showReschedule, setShowReschedule] = useState(false);

    const statusClass =
        fulfillment.status === 'completed'
            ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
            : fulfillment.status === 'scheduled'
              ? 'border-blue-200 bg-blue-50/80 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200'
              : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200';

    const canShowPicker =
        Boolean(fulfillment.has_internal_calendar) &&
        Boolean(fulfillment.slots_url) &&
        Boolean(fulfillment.reserve_url) &&
        fulfillment.status !== 'completed';

    const showInitialPicker =
        canShowPicker && fulfillment.status === 'awaiting_schedule';
    const canReschedule =
        canShowPicker &&
        fulfillment.status === 'scheduled' &&
        Boolean(fulfillment.active_booking?.can_reschedule);

    return (
        <div
            className={`space-y-2.5 rounded-xl border p-3.5 text-xs ${statusClass}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                    {fulfillment.status === 'completed' ? (
                        <CheckCircle2 className="size-4 shrink-0" />
                    ) : fulfillment.status === 'scheduled' ? (
                        <Calendar className="size-4 shrink-0" />
                    ) : (
                        <Clock className="size-4 shrink-0" />
                    )}
                    Status Layanan Pendampingan
                </span>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold dark:bg-black/25">
                    {fulfillment.status_label}
                </span>
            </div>

            {fulfillment.scheduled_at && (
                <p>
                    <strong>Jadwal Sesi:</strong>{' '}
                    {formatDateTime(fulfillment.scheduled_at)}
                </p>
            )}

            {fulfillment.notes && (
                <p className="leading-relaxed break-words opacity-90">
                    {fulfillment.notes}
                </p>
            )}

            {fulfillment.status !== 'completed' && (
                <div className="flex flex-wrap items-center gap-2">
                    {fulfillment.meeting_url && (
                        <a
                            href={fulfillment.meeting_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#313A2E] px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[#313A2E]/90 dark:bg-white dark:text-[#081007] dark:hover:bg-zinc-200"
                        >
                            <Video className="size-3.5" />
                            Buka Ruang Meeting
                        </a>
                    )}
                    {fulfillment.ics_url && (
                        <a
                            href={fulfillment.ics_url}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-current/25 bg-white/75 px-3 py-1.5 font-semibold transition-colors hover:bg-white dark:bg-black/25 dark:hover:bg-black/40"
                        >
                            <CalendarPlus className="size-3.5" />
                            Simpan ke Kalender
                        </a>
                    )}
                    {canReschedule && (
                        <button
                            type="button"
                            onClick={() => setShowReschedule((prev) => !prev)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-current/25 bg-white/75 px-3 py-1.5 font-semibold transition-colors hover:bg-white dark:bg-black/25 dark:hover:bg-black/40"
                        >
                            <RefreshCw className="size-3.5" />
                            {showReschedule ? 'Batal' : 'Ubah Jadwal'}
                        </button>
                    )}
                </div>
            )}

            {fulfillment.active_booking &&
                fulfillment.status === 'scheduled' && (
                    <p className="text-[11px] opacity-80">
                        Perubahan jadwal digunakan:{' '}
                        <strong>
                            {fulfillment.active_booking.reschedule_count}/
                            {fulfillment.active_booking.max_reschedules}
                        </strong>
                    </p>
                )}

            {(showInitialPicker || (canReschedule && showReschedule)) &&
                fulfillment.slots_url &&
                fulfillment.reserve_url && (
                    <div className="border-t border-current/15 pt-2.5">
                        <BookingSlotPicker
                            slotsUrl={fulfillment.slots_url}
                            reserveUrl={fulfillment.reserve_url}
                            initialNote={
                                fulfillment.active_booking?.customer_note || ''
                            }
                            onSuccess={() => setShowReschedule(false)}
                        />
                    </div>
                )}
        </div>
    );
}

export function DeliverableList({
    deliverables,
    postPurchaseNote,
    disabled = false,
}: {
    deliverables: ResolvedDeliverable[];
    postPurchaseNote?: string | null;
    disabled?: boolean;
}) {
    if (deliverables.length === 0 && !postPurchaseNote) {
        return null;
    }

    return (
        <div className="space-y-3">
            {postPurchaseNote && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    {postPurchaseNote}
                </div>
            )}

            {deliverables.map((item) => {
                const icon =
                    item.type === 'guide' ? (
                        <BookOpen className="size-4" />
                    ) : item.type === 'private_file' ? (
                        <Download className="size-4" />
                    ) : item.type === 'booking' ? (
                        <MessageCircle className="size-4" />
                    ) : (
                        <ExternalLink className="size-4" />
                    );

                const buttonClass = item.is_primary
                    ? 'bg-[#ED2144] text-white hover:bg-[#d4193b]'
                    : item.type === 'guide'
                      ? 'bg-[#313A2E] text-white hover:bg-[#313A2E]/90 dark:bg-[#f4f7f3] dark:text-[#081007] dark:hover:bg-white'
                      : 'border border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-white/15 dark:bg-[#141c13] dark:text-zinc-100 dark:hover:bg-[#1e281d]';

                return (
                    <div
                        key={String(item.id)}
                        className="border-border bg-muted/40 space-y-2 rounded-xl border p-3.5"
                    >
                        <div className="flex flex-col justify-between gap-2.5">
                            <div className="min-w-0 space-y-0.5">
                                <div className="text-foreground flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                                    <span className="shrink-0 text-[#ED2144] dark:text-[#F85A89]">
                                        {icon}
                                    </span>
                                    <span className="break-words">
                                        {item.label}
                                    </span>
                                    {item.version_label && (
                                        <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 font-mono text-[10px] font-medium">
                                            {item.version_label}
                                        </span>
                                    )}
                                    {item.estimated_minutes && (
                                        <span className="text-muted-foreground text-[11px] font-normal">
                                            · ±{item.estimated_minutes} mnt
                                        </span>
                                    )}
                                </div>
                                {item.description && (
                                    <p className="text-muted-foreground text-xs leading-relaxed break-words">
                                        {item.description}
                                    </p>
                                )}
                                {item.type === 'private_file' &&
                                    item.file_original_name && (
                                        <p className="text-muted-foreground font-mono text-[11px] break-all">
                                            {item.file_original_name}
                                            {item.file_size_bytes
                                                ? ` (${formatFileSize(item.file_size_bytes)})`
                                                : ''}
                                        </p>
                                    )}
                            </div>

                            {!disabled &&
                                item.action_url &&
                                (item.open_in_new_tab ||
                                item.type === 'private_file' ||
                                item.type === 'url' ? (
                                    <a
                                        href={item.action_url}
                                        target={
                                            item.open_in_new_tab
                                                ? '_blank'
                                                : undefined
                                        }
                                        rel={
                                            item.open_in_new_tab
                                                ? 'noopener noreferrer'
                                                : undefined
                                        }
                                        className={`inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors sm:w-auto sm:self-start ${buttonClass}`}
                                    >
                                        {icon}
                                        <span>{item.action_label}</span>
                                    </a>
                                ) : (
                                    <Link
                                        href={item.action_url}
                                        className={`inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors sm:w-auto sm:self-start ${buttonClass}`}
                                    >
                                        {icon}
                                        <span>{item.action_label}</span>
                                    </Link>
                                ))}
                        </div>

                        {item.type === 'booking' &&
                            item.booking_instructions && (
                                <p className="border-border/60 text-muted-foreground border-t pt-2 text-xs leading-relaxed">
                                    {item.booking_instructions}
                                </p>
                            )}
                    </div>
                );
            })}
        </div>
    );
}
