import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    CalendarDays,
    CalendarOff,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    ExternalLink,
    List,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Settings,
    Trash2,
    Unlink,
    Video,
} from 'lucide-react';
import { useState } from 'react';
import { AdminPagination } from '@/components/admin-pagination';
import { AdminTabBar } from '@/components/admin-tab-bar';
import { BookingQuickEditModal } from '@/components/admin/booking-quick-edit-modal';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { AppSelect } from '@/components/ui/app-select';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AdminLayout from '@/layouts/AdminLayout';
import { formatDateTime, localDateTimeInputToIso } from '@/lib/date';
import admin from '@/routes/admin';

interface RuleRow {
    day_of_week: number;
    day_label: string;
    start_time: string;
    end_time: string;
    slot_duration_minutes: number;
    buffer_minutes: number;
    max_concurrent_bookings: number;
    is_active: boolean;
}

interface BookingSettings {
    min_notice_hours: number;
    max_days_ahead: number;
    max_reschedules: number;
    reschedule_cutoff_hours: number;
    default_meeting_url: string;
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
    awaiting_schedule: {
        label: 'Menunggu Jadwal',
        className:
            'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    },
    scheduled: {
        label: 'Terjadwal',
        className:
            'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
    },
    completed: {
        label: 'Selesai',
        className:
            'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
};

export default function BookingsIndex({
    items,
    weekDays = [],
    weekMeta,
    stats,
    rules,
    settings,
    blackouts,
    assignableStaff = [],
    googleCalendar,
    filters,
}: {
    items: any;
    weekDays?: Array<{
        date: string;
        day_label: string;
        display_date: string;
        is_today: boolean;
        sessions: any[];
        blackouts: Array<{
            id: number;
            starts_at: string;
            ends_at: string;
            reason: string | null;
        }>;
    }>;
    weekMeta?: { current: string; prev: string; next: string; label: string };
    stats: {
        awaiting_schedule: number;
        scheduled_this_week: number;
        completed: number;
    };
    rules: RuleRow[];
    settings: BookingSettings;
    blackouts: Array<{
        id: number;
        starts_at: string;
        ends_at: string;
        reason: string | null;
    }>;
    assignableStaff?: Array<{ id: number; name: string }>;
    googleCalendar?: {
        oauth_configured: boolean;
        connected: boolean;
        enabled: boolean;
        calendar_id: string;
        auto_create_meet: boolean;
        last_synced_at: string | null;
    };
    filters: {
        status?: string;
        assigned_to?: string;
        view?: 'list' | 'week';
        week?: string;
    };
}) {
    const [activeTab, setActiveTab] = useState<
        'sessions' | 'rules' | 'blackouts' | 'gcal'
    >('sessions');
    const [editingItem, setEditingItem] = useState<any>(null);
    const currentView = filters.view === 'week' ? 'week' : 'list';

    const gcalForm = useForm({
        enabled: Boolean(googleCalendar?.enabled ?? false),
        calendar_id: googleCalendar?.calendar_id || 'primary',
        auto_create_meet: Boolean(googleCalendar?.auto_create_meet ?? true),
    });

    const submitGcalSettings = (e: React.FormEvent) => {
        e.preventDefault();
        gcalForm.patch('/admin/bookings/gcal/settings', {
            preserveScroll: true,
        });
    };

    const rulesForm = useForm({ rules });
    const settingsForm = useForm({
        min_notice_hours: settings.min_notice_hours,
        max_days_ahead: settings.max_days_ahead,
        max_reschedules: settings.max_reschedules,
        reschedule_cutoff_hours: settings.reschedule_cutoff_hours,
        default_meeting_url: settings.default_meeting_url || '',
    });
    const blackoutForm = useForm({
        starts_at: '',
        ends_at: '',
        reason: '',
    });

    const updateRule = (idx: number, patch: Partial<RuleRow>) => {
        const next = [...rulesForm.data.rules];
        next[idx] = { ...next[idx], ...patch };
        rulesForm.setData('rules', next);
    };

    const submitRules = (e: React.FormEvent) => {
        e.preventDefault();
        rulesForm.put('/admin/bookings/rules', { preserveScroll: true });
    };

    const submitSettings = (e: React.FormEvent) => {
        e.preventDefault();
        settingsForm.patch('/admin/bookings/settings', {
            preserveScroll: true,
        });
    };

    const submitBlackout = (e: React.FormEvent) => {
        e.preventDefault();
        blackoutForm.transform((formData) => ({
            ...formData,
            starts_at: formData.starts_at
                ? localDateTimeInputToIso(formData.starts_at)
                : '',
            ends_at: formData.ends_at
                ? localDateTimeInputToIso(formData.ends_at)
                : '',
        }));
        blackoutForm.post('/admin/bookings/blackouts', {
            preserveScroll: true,
            onSuccess: () => blackoutForm.reset(),
        });
    };

    const [pendingBlackoutDelete, setPendingBlackoutDelete] = useState<
        number | null
    >(null);
    const [pendingCompleteItem, setPendingCompleteItem] = useState<any>(null);
    const [pendingGcalDisconnect, setPendingGcalDisconnect] = useState(false);
    const [confirmBusy, setConfirmBusy] = useState(false);

    const deleteBlackout = (id: number) => {
        setPendingBlackoutDelete(id);
    };

    const executeDeleteBlackout = () => {
        if (pendingBlackoutDelete === null) return;
        router.delete(`/admin/bookings/blackouts/${pendingBlackoutDelete}`, {
            preserveScroll: true,
            onStart: () => setConfirmBusy(true),
            onFinish: () => {
                setConfirmBusy(false);
                setPendingBlackoutDelete(null);
            },
        });
    };

    const applyStatusFilter = (status: string) => {
        router.get(
            '/admin/bookings',
            {
                ...(status ? { status } : {}),
                ...(filters.assigned_to
                    ? { assigned_to: filters.assigned_to }
                    : {}),
                view: currentView,
                ...(filters.week ? { week: filters.week } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const applyAssignedFilter = (assignedTo: string) => {
        router.get(
            '/admin/bookings',
            {
                ...(filters.status ? { status: filters.status } : {}),
                ...(assignedTo ? { assigned_to: assignedTo } : {}),
                view: currentView,
                ...(filters.week ? { week: filters.week } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const navigateView = (view: 'list' | 'week', week?: string) => {
        router.get(
            '/admin/bookings',
            {
                ...(filters.status ? { status: filters.status } : {}),
                ...(filters.assigned_to
                    ? { assigned_to: filters.assigned_to }
                    : {}),
                view,
                ...(week
                    ? { week }
                    : filters.week
                      ? { week: filters.week }
                      : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const markItemCompleted = (item: any) => {
        setPendingCompleteItem(item);
    };

    const executeMarkItemCompleted = () => {
        if (!pendingCompleteItem) return;
        const item = pendingCompleteItem;
        router.patch(
            admin.orders.items.fulfillment.url({
                order: item.order_id,
                item: item.id,
            }),
            {
                fulfillment_status: 'completed',
                fulfillment_scheduled_at: item.fulfillment_scheduled_at,
                fulfillment_meeting_url: item.fulfillment_meeting_url,
                fulfillment_notes: item.fulfillment_notes,
                send_notification: true,
            },
            {
                preserveScroll: true,
                onStart: () => setConfirmBusy(true),
                onFinish: () => {
                    setConfirmBusy(false);
                    setPendingCompleteItem(null);
                },
            },
        );
    };

    const formatTimeWib = (iso: string): string => {
        try {
            return new Intl.DateTimeFormat('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: 'Asia/Jakarta',
            }).format(new Date(iso));
        } catch {
            return '';
        }
    };

    const breadcrumbs = [
        { title: 'Dashboard Admin', href: admin.dashboard() },
        { title: 'Jadwal Layanan', href: '/admin/bookings' },
    ];

    return (
        <AdminLayout breadcrumbs={breadcrumbs}>
            <Head title="Jadwal Layanan | Admin" />

            <div className="space-y-6">
                <PageHeader
                    title="Jadwal Layanan"
                    description="Kelola sesi pendampingan Dibantu Pasang, aturan jam kerja WIB, dan jadwal libur."
                />

                {/* KPI Summary */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                            <Clock className="size-4 text-amber-500" />
                            Menunggu Jadwal
                        </div>
                        <p className="text-foreground mt-2 text-2xl font-extrabold tabular-nums">
                            {stats.awaiting_schedule}
                        </p>
                    </div>
                    <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                            <CalendarClock className="size-4 text-blue-500" />
                            Terjadwal Minggu Ini
                        </div>
                        <p className="text-foreground mt-2 text-2xl font-extrabold tabular-nums">
                            {stats.scheduled_this_week}
                        </p>
                    </div>
                    <div className="border-border bg-card rounded-2xl border p-4 shadow-2xs">
                        <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                            <CheckCircle2 className="size-4 text-emerald-500" />
                            Selesai
                        </div>
                        <p className="text-foreground mt-2 text-2xl font-extrabold tabular-nums">
                            {stats.completed}
                        </p>
                    </div>
                </div>

                {/* Tabs */}
                <AdminTabBar
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    ariaLabel="Navigasi jadwal layanan"
                    tabs={[
                        {
                            key: 'sessions',
                            label: 'Daftar & Jadwal Sesi',
                            icon: CalendarClock,
                        },
                        {
                            key: 'rules',
                            label: 'Jam Kerja & Aturan Jadwal',
                            icon: Settings,
                        },
                        {
                            key: 'blackouts',
                            label: 'Tanggal & Jam Libur',
                            icon: CalendarOff,
                        },
                        {
                            key: 'gcal',
                            label: 'Google Calendar',
                            icon: RefreshCw,
                        },
                    ]}
                />

                {/* Tab 1: Sessions */}
                {activeTab === 'sessions' && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2">
                                {currentView === 'list' &&
                                    [
                                        { value: '', label: 'Semua' },
                                        {
                                            value: 'awaiting_schedule',
                                            label: 'Menunggu Jadwal',
                                        },
                                        {
                                            value: 'scheduled',
                                            label: 'Terjadwal',
                                        },
                                        {
                                            value: 'completed',
                                            label: 'Selesai',
                                        },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value || 'all'}
                                            type="button"
                                            onClick={() =>
                                                applyStatusFilter(opt.value)
                                            }
                                            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                                                (filters.status || '') ===
                                                opt.value
                                                    ? 'bg-[#ED2144] text-white'
                                                    : 'border-border bg-card text-muted-foreground hover:bg-accent border'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                {currentView === 'week' && weekMeta && (
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            aria-label="Minggu sebelumnya"
                                            onClick={() =>
                                                navigateView(
                                                    'week',
                                                    weekMeta.prev,
                                                )
                                            }
                                            className="border-border bg-card hover:bg-accent inline-flex cursor-pointer items-center rounded-lg border p-1.5"
                                        >
                                            <ChevronLeft className="size-4" />
                                        </button>
                                        <span className="text-foreground px-2 text-xs font-semibold">
                                            {weekMeta.label} (WIB)
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Minggu berikutnya"
                                            onClick={() =>
                                                navigateView(
                                                    'week',
                                                    weekMeta.next,
                                                )
                                            }
                                            className="border-border bg-card hover:bg-accent inline-flex cursor-pointer items-center rounded-lg border p-1.5"
                                        >
                                            <ChevronRight className="size-4" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <AppSelect
                                    value={filters.assigned_to || ''}
                                    onChange={applyAssignedFilter}
                                    aria-label="Filter penanggung jawab"
                                    size="sm"
                                    searchable="auto"
                                    searchPlaceholder="Cari staf..."
                                    className="w-40"
                                    popoverMinWidth={190}
                                    options={[
                                        { value: '', label: 'Semua Staf' },
                                        { value: 'me', label: 'Tugas Saya' },
                                        {
                                            value: 'unassigned',
                                            label: 'Belum Ditugaskan',
                                        },
                                        ...assignableStaff.map((staff) => ({
                                            value: String(staff.id),
                                            label: staff.name,
                                        })),
                                    ]}
                                />
                                <div className="border-border bg-card inline-flex rounded-xl border p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => navigateView('list')}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                            currentView === 'list'
                                                ? 'bg-[#313A2E] text-white dark:bg-white dark:text-[#081007]'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <List className="size-3.5" />
                                        Daftar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => navigateView('week')}
                                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                            currentView === 'week'
                                                ? 'bg-[#313A2E] text-white dark:bg-white dark:text-[#081007]'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        <CalendarDays className="size-3.5" />
                                        Kalender Mingguan
                                    </button>
                                </div>
                            </div>
                        </div>

                        {currentView === 'week' ? (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
                                {weekDays.map((day) => (
                                    <div
                                        key={day.date}
                                        className={`border-border bg-card flex min-h-44 flex-col rounded-2xl border p-3 shadow-2xs ${
                                            day.is_today
                                                ? 'ring-2 ring-[#ED2144]/60'
                                                : ''
                                        }`}
                                    >
                                        <div className="border-border/60 mb-2 flex items-center justify-between border-b pb-2">
                                            <span className="text-foreground text-xs font-bold">
                                                {day.day_label}
                                            </span>
                                            <span
                                                className={`text-[11px] font-medium ${
                                                    day.is_today
                                                        ? 'text-[#ED2144]'
                                                        : 'text-muted-foreground'
                                                }`}
                                            >
                                                {day.display_date}
                                            </span>
                                        </div>

                                        <div className="space-y-1.5">
                                            {day.blackouts.map((b) => (
                                                <div
                                                    key={`blk-${b.id}`}
                                                    className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
                                                >
                                                    Tutup: {b.reason || 'Libur'}
                                                </div>
                                            ))}

                                            {day.sessions.length === 0 &&
                                            day.blackouts.length === 0 ? (
                                                <p className="text-muted-foreground pt-4 text-center text-[11px]">
                                                    Kosong
                                                </p>
                                            ) : (
                                                day.sessions.map((s: any) => (
                                                    <button
                                                        key={s.id}
                                                        type="button"
                                                        onClick={() =>
                                                            setEditingItem(s)
                                                        }
                                                        className={`w-full cursor-pointer rounded-xl border p-2 text-left text-[11px] transition-colors ${
                                                            s.fulfillment_status ===
                                                            'completed'
                                                                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                                                                : 'border-blue-200 bg-blue-50/80 text-blue-900 hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200'
                                                        }`}
                                                    >
                                                        <p className="font-mono font-bold">
                                                            {formatTimeWib(
                                                                s.fulfillment_scheduled_at,
                                                            )}{' '}
                                                            WIB
                                                        </p>
                                                        <p className="truncate font-semibold">
                                                            {s.order
                                                                ?.customer_name ||
                                                                '-'}
                                                        </p>
                                                        <p className="truncate opacity-80">
                                                            {s.product?.title ||
                                                                '-'}
                                                        </p>
                                                        {s.assigned_staff
                                                            ?.name && (
                                                            <p className="mt-1 truncate text-[10px] font-semibold opacity-90">
                                                                Staf:{' '}
                                                                {
                                                                    s
                                                                        .assigned_staff
                                                                        .name
                                                                }
                                                            </p>
                                                        )}
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <>
                                <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm whitespace-nowrap">
                                            <thead className="bg-muted/40 text-muted-foreground text-xs font-semibold uppercase">
                                                <tr>
                                                    <th className="border-border border-b px-5 py-3.5">
                                                        Pesanan &amp; Pembeli
                                                    </th>
                                                    <th className="border-border border-b px-5 py-3.5">
                                                        Produk / Varian
                                                    </th>
                                                    <th className="border-border border-b px-5 py-3.5">
                                                        Status
                                                    </th>
                                                    <th className="border-border border-b px-5 py-3.5">
                                                        Jadwal (WIB)
                                                    </th>
                                                    <th className="border-border border-b px-5 py-3.5 text-right">
                                                        Aksi
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-border divide-y">
                                                {items.data.length === 0 ? (
                                                    <tr>
                                                        <td
                                                            colSpan={5}
                                                            className="text-muted-foreground px-5 py-12 text-center text-sm"
                                                        >
                                                            Belum ada item
                                                            layanan booking.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    items.data.map(
                                                        (item: any) => {
                                                            const badge =
                                                                STATUS_BADGES[
                                                                    item
                                                                        .fulfillment_status
                                                                ] ?? {
                                                                    label: item.fulfillment_status,
                                                                    className:
                                                                        'bg-muted text-muted-foreground',
                                                                };
                                                            return (
                                                                <tr
                                                                    key={
                                                                        item.id
                                                                    }
                                                                    className="hover:bg-accent/50 transition-colors"
                                                                >
                                                                    <td className="px-5 py-3.5">
                                                                        <p className="text-foreground font-mono text-xs font-semibold">
                                                                            #
                                                                            {item
                                                                                .order
                                                                                ?.order_number ||
                                                                                item.order_id}
                                                                        </p>
                                                                        <p className="text-muted-foreground text-xs">
                                                                            {item
                                                                                .order
                                                                                ?.customer_name ||
                                                                                '-'}{' '}
                                                                            ·{' '}
                                                                            {item
                                                                                .order
                                                                                ?.customer_email ||
                                                                                '-'}
                                                                        </p>
                                                                    </td>
                                                                    <td className="px-5 py-3.5">
                                                                        <p className="text-foreground text-xs font-medium">
                                                                            {item
                                                                                .product
                                                                                ?.title ||
                                                                                '-'}
                                                                        </p>
                                                                        <p className="text-muted-foreground text-xs">
                                                                            {item
                                                                                .product_variation
                                                                                ?.name ||
                                                                                '-'}
                                                                        </p>
                                                                    </td>
                                                                    <td className="px-5 py-3.5">
                                                                        <div className="flex flex-col items-start gap-1">
                                                                            <span
                                                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                                                                            >
                                                                                {
                                                                                    badge.label
                                                                                }
                                                                            </span>
                                                                            {item
                                                                                .assigned_staff
                                                                                ?.name && (
                                                                                <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-medium">
                                                                                    Staf:{' '}
                                                                                    {
                                                                                        item
                                                                                            .assigned_staff
                                                                                            .name
                                                                                    }
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-5 py-3.5 text-xs">
                                                                        {item.fulfillment_scheduled_at
                                                                            ? formatDateTime(
                                                                                  item.fulfillment_scheduled_at,
                                                                              )
                                                                            : '-'}
                                                                    </td>
                                                                    <td className="px-5 py-3.5 text-right">
                                                                        <div className="inline-flex items-center gap-1.5">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setEditingItem(
                                                                                        item,
                                                                                    )
                                                                                }
                                                                                className="border-border hover:bg-accent inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                                                                            >
                                                                                <Pencil className="size-3.5" />
                                                                                Edit
                                                                            </button>
                                                                            {item.fulfillment_status ===
                                                                                'scheduled' && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        markItemCompleted(
                                                                                            item,
                                                                                        )
                                                                                    }
                                                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                                                                                >
                                                                                    <CheckCircle2 className="size-3.5" />
                                                                                    Selesai
                                                                                </button>
                                                                            )}
                                                                            {item.fulfillment_meeting_url && (
                                                                                <a
                                                                                    href={
                                                                                        item.fulfillment_meeting_url
                                                                                    }
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    className="border-border hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                                                                                >
                                                                                    <Video className="size-3.5" />
                                                                                    Meet
                                                                                </a>
                                                                            )}
                                                                            <Link
                                                                                href={`/admin/orders/${item.order_id}`}
                                                                                className="border-border hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                                                                            >
                                                                                <ExternalLink className="size-3.5" />
                                                                                Pesanan
                                                                            </Link>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        },
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <AdminPagination links={items.links} />
                            </>
                        )}
                    </div>
                )}

                {/* Tab 2: Weekly Rules & Settings */}
                {activeTab === 'rules' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={submitRules}
                            className="border-border bg-card space-y-4 rounded-2xl border p-5 shadow-2xs"
                        >
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Jam Kerja &amp; Jadwal Mingguan (WIB)
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Atur hari aktif, jam layanan, durasi sesi,
                                    jeda antar sesi, dan kapasitas per jam.
                                </p>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="text-muted-foreground uppercase">
                                        <tr>
                                            <th className="py-2 pr-3">Hari</th>
                                            <th className="py-2 pr-3">Aktif</th>
                                            <th className="py-2 pr-3">Mulai</th>
                                            <th className="py-2 pr-3">
                                                Selesai
                                            </th>
                                            <th className="py-2 pr-3">
                                                Durasi (mnt)
                                            </th>
                                            <th className="py-2 pr-3">
                                                Jeda (mnt)
                                            </th>
                                            <th className="py-2">
                                                Maks. Sesi/Jam
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {rulesForm.data.rules.map(
                                            (rule, idx) => (
                                                <tr key={rule.day_of_week}>
                                                    <td className="py-2.5 pr-3 font-semibold">
                                                        {rule.day_label}
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={
                                                                rule.is_active
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        is_active:
                                                                            e
                                                                                .target
                                                                                .checked,
                                                                    },
                                                                )
                                                            }
                                                            className="size-4 rounded"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <Input
                                                            type="time"
                                                            value={
                                                                rule.start_time
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        start_time:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-28 text-xs"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <Input
                                                            type="time"
                                                            value={
                                                                rule.end_time
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        end_time:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-28 text-xs"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <Input
                                                            type="number"
                                                            min={15}
                                                            max={240}
                                                            value={
                                                                rule.slot_duration_minutes
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        slot_duration_minutes:
                                                                            Number(
                                                                                e
                                                                                    .target
                                                                                    .value ||
                                                                                    45,
                                                                            ),
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-20 text-xs"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 pr-3">
                                                        <Input
                                                            type="number"
                                                            min={0}
                                                            max={120}
                                                            value={
                                                                rule.buffer_minutes
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        buffer_minutes:
                                                                            Number(
                                                                                e
                                                                                    .target
                                                                                    .value ||
                                                                                    0,
                                                                            ),
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-20 text-xs"
                                                        />
                                                    </td>
                                                    <td className="py-2.5">
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            max={10}
                                                            value={
                                                                rule.max_concurrent_bookings
                                                            }
                                                            onChange={(e) =>
                                                                updateRule(
                                                                    idx,
                                                                    {
                                                                        max_concurrent_bookings:
                                                                            Number(
                                                                                e
                                                                                    .target
                                                                                    .value ||
                                                                                    1,
                                                                            ),
                                                                    },
                                                                )
                                                            }
                                                            className="h-8 w-20 text-xs"
                                                        />
                                                    </td>
                                                </tr>
                                            ),
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <InputError message={rulesForm.errors.rules} />

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={rulesForm.processing}
                                    className="rounded-xl"
                                >
                                    <Save className="size-4" />
                                    {rulesForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Jam Kerja'}
                                </Button>
                            </div>
                        </form>

                        <form
                            onSubmit={submitSettings}
                            className="border-border bg-card space-y-4 rounded-2xl border p-5 shadow-2xs"
                        >
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Aturan Pemesanan &amp; Ubah Jadwal
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Kontrol batas waktu pemesanan dan ubah
                                    jadwal mandiri oleh pembeli.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Minimal Pesan Sebelum Sesi (jam)
                                    </Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={168}
                                        value={
                                            settingsForm.data.min_notice_hours
                                        }
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'min_notice_hours',
                                                Number(e.target.value || 0),
                                            )
                                        }
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Jadwal Dibuka Hingga (hari)
                                    </Label>
                                    <Input
                                        type="number"
                                        min={1}
                                        max={90}
                                        value={settingsForm.data.max_days_ahead}
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'max_days_ahead',
                                                Number(e.target.value || 1),
                                            )
                                        }
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Maks. Ubah Jadwal
                                    </Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={10}
                                        value={
                                            settingsForm.data.max_reschedules
                                        }
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'max_reschedules',
                                                Number(e.target.value || 0),
                                            )
                                        }
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Batas Ubah Jadwal Sebelum Sesi (jam)
                                    </Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={72}
                                        value={
                                            settingsForm.data
                                                .reschedule_cutoff_hours
                                        }
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'reschedule_cutoff_hours',
                                                Number(e.target.value || 0),
                                            )
                                        }
                                    />
                                </div>
                                <div className="grid min-w-0 gap-1.5 sm:col-span-2 lg:col-span-4">
                                    <Label className="text-xs">
                                        Link Google Meet Utama
                                    </Label>
                                    <Input
                                        type="url"
                                        value={
                                            settingsForm.data
                                                .default_meeting_url
                                        }
                                        onChange={(e) =>
                                            settingsForm.setData(
                                                'default_meeting_url',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="https://meet.google.com/..."
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={settingsForm.processing}
                                    className="rounded-xl"
                                >
                                    <Save className="size-4" />
                                    {settingsForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Pengaturan'}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Tab 3: Blackouts */}
                {activeTab === 'blackouts' && (
                    <div className="space-y-6">
                        <form
                            onSubmit={submitBlackout}
                            className="border-border bg-card space-y-4 rounded-2xl border p-5 shadow-2xs"
                        >
                            <div>
                                <h2 className="text-foreground text-base font-semibold">
                                    Tambah Tanggal &amp; Jam Libur
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Pembeli tidak bisa memilih jadwal di rentang
                                    waktu ini.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Mulai (WIB)
                                    </Label>
                                    <DateTimeInput
                                        value={blackoutForm.data.starts_at}
                                        onChange={(val) =>
                                            blackoutForm.setData(
                                                'starts_at',
                                                val,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={blackoutForm.errors.starts_at}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">
                                        Selesai (WIB)
                                    </Label>
                                    <DateTimeInput
                                        value={blackoutForm.data.ends_at}
                                        onChange={(val) =>
                                            blackoutForm.setData('ends_at', val)
                                        }
                                        required
                                    />
                                    <InputError
                                        message={blackoutForm.errors.ends_at}
                                    />
                                </div>
                                <div className="grid gap-1.5">
                                    <Label className="text-xs">Alasan</Label>
                                    <Input
                                        value={blackoutForm.data.reason}
                                        onChange={(e) =>
                                            blackoutForm.setData(
                                                'reason',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Cuti / Libur Nasional"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={blackoutForm.processing}
                                    className="rounded-xl"
                                >
                                    <Plus className="size-4" />
                                    Simpan Jadwal Libur
                                </Button>
                            </div>
                        </form>

                        <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-2xs">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs whitespace-nowrap">
                                    <thead className="bg-muted/40 text-muted-foreground uppercase">
                                        <tr>
                                            <th className="border-border border-b px-5 py-3">
                                                Mulai (WIB)
                                            </th>
                                            <th className="border-border border-b px-5 py-3">
                                                Selesai (WIB)
                                            </th>
                                            <th className="border-border border-b px-5 py-3">
                                                Alasan
                                            </th>
                                            <th className="border-border border-b px-5 py-3 text-right">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-border divide-y">
                                        {blackouts.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="text-muted-foreground px-5 py-8 text-center"
                                                >
                                                    Belum ada jadwal libur.
                                                </td>
                                            </tr>
                                        ) : (
                                            blackouts.map((b) => (
                                                <tr key={b.id}>
                                                    <td className="px-5 py-3 font-medium">
                                                        {formatDateTime(
                                                            b.starts_at,
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3 font-medium">
                                                        {formatDateTime(
                                                            b.ends_at,
                                                        )}
                                                    </td>
                                                    <td className="text-muted-foreground px-5 py-3">
                                                        {b.reason || '-'}
                                                    </td>
                                                    <td className="px-5 py-3 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                deleteBlackout(
                                                                    b.id,
                                                                )
                                                            }
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                            Hapus
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tab 4: Google Calendar 2-Way Sync */}
                {activeTab === 'gcal' && googleCalendar && (
                    <div className="space-y-6">
                        <div className="border-border bg-card space-y-4 rounded-2xl border p-5 shadow-2xs">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-foreground text-base font-semibold">
                                        Koneksi Google Calendar
                                    </h2>
                                    <p className="text-muted-foreground mt-0.5 text-xs">
                                        Jadwal sesi otomatis masuk ke Google
                                        Calendar (beserta link Google Meet), dan
                                        jadwal sibuk Anda ditarik tiap 10 menit
                                        tanpa menyimpan judul acara pribadi.
                                    </p>
                                </div>
                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                        googleCalendar.connected
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                    }`}
                                >
                                    {googleCalendar.connected
                                        ? 'Terhubung'
                                        : 'Belum Terhubung'}
                                </span>
                            </div>

                            {!googleCalendar.oauth_configured && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                    Koneksi Google Calendar belum diaktifkan di
                                    server. Hubungi tim teknis.
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                                <a
                                    href="/admin/bookings/gcal/connect"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#313A2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#313A2E]/90 dark:bg-white dark:text-[#081007]"
                                >
                                    <RefreshCw className="size-3.5" />
                                    {googleCalendar.connected
                                        ? 'Hubungkan Ulang'
                                        : 'Hubungkan Google Calendar'}
                                </a>

                                {googleCalendar.connected && (
                                    <>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="rounded-xl text-xs"
                                            onClick={() =>
                                                router.post(
                                                    '/admin/bookings/gcal/sync',
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            <RefreshCw className="size-3.5" />
                                            Perbarui Jadwal Sekarang
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="rounded-xl text-xs text-rose-600"
                                            onClick={() =>
                                                setPendingGcalDisconnect(true)
                                            }
                                        >
                                            <Unlink className="size-3.5" />
                                            Putuskan Koneksi
                                        </Button>
                                    </>
                                )}
                            </div>

                            {googleCalendar.last_synced_at && (
                                <p className="text-muted-foreground text-[11px]">
                                    Pembaruan terakhir:{' '}
                                    <strong>
                                        {formatDateTime(
                                            googleCalendar.last_synced_at,
                                        )}
                                    </strong>
                                </p>
                            )}
                        </div>

                        <form
                            onSubmit={submitGcalSettings}
                            className="border-border bg-card space-y-4 rounded-2xl border p-5 shadow-2xs"
                        >
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="grid gap-1.5 sm:col-span-2">
                                    <Label className="text-xs">
                                        Google Calendar ID
                                    </Label>
                                    <Input
                                        value={gcalForm.data.calendar_id}
                                        onChange={(e) =>
                                            gcalForm.setData(
                                                'calendar_id',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="primary"
                                    />
                                </div>
                                <label className="flex cursor-pointer items-center gap-2 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={gcalForm.data.enabled}
                                        onChange={(e) =>
                                            gcalForm.setData(
                                                'enabled',
                                                e.target.checked,
                                            )
                                        }
                                        className="size-4 rounded"
                                    />
                                    <span>Aktifkan sinkronisasi otomatis</span>
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={gcalForm.data.auto_create_meet}
                                        onChange={(e) =>
                                            gcalForm.setData(
                                                'auto_create_meet',
                                                e.target.checked,
                                            )
                                        }
                                        className="size-4 rounded"
                                    />
                                    <span>
                                        Buat link Google Meet otomatis saat
                                        booking baru
                                    </span>
                                </label>
                            </div>
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={gcalForm.processing}
                                    className="rounded-xl"
                                >
                                    <Save className="size-4" />
                                    Simpan Pengaturan
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </div>

            {editingItem && (
                <BookingQuickEditModal
                    item={editingItem}
                    assignableStaff={assignableStaff}
                    onClose={() => setEditingItem(null)}
                />
            )}

            <ConfirmDialog
                open={pendingBlackoutDelete !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingBlackoutDelete(null);
                    }
                }}
                title="Hapus Jadwal Libur?"
                description="Jadwal layanan pada rentang tanggal dan jam ini akan kembali terbuka untuk dipilih pembeli."
                confirmLabel="Ya, Hapus"
                processing={confirmBusy}
                onConfirm={executeDeleteBlackout}
            />

            <ConfirmDialog
                open={pendingCompleteItem !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setPendingCompleteItem(null);
                    }
                }}
                title="Tandai Sesi Selesai?"
                description={
                    pendingCompleteItem
                        ? `Sesi pesanan #${pendingCompleteItem.order?.order_number || pendingCompleteItem.order_id} akan ditandai selesai dan notifikasi akan dikirim ke pembeli.`
                        : ''
                }
                confirmLabel="Ya, Tandai Selesai"
                variant="primary"
                processing={confirmBusy}
                onConfirm={executeMarkItemCompleted}
            />
            <ConfirmDialog
                open={pendingGcalDisconnect}
                onOpenChange={setPendingGcalDisconnect}
                title="Putuskan Koneksi Google Calendar?"
                description="Sinkronisasi Google Calendar akan dihentikan dan jadwal sibuk otomatis dari kalender tersebut akan dihapus."
                confirmLabel="Ya, Putuskan"
                processing={confirmBusy}
                onConfirm={() => {
                    router.delete('/admin/bookings/gcal/disconnect', {
                        preserveScroll: true,
                        onStart: () => setConfirmBusy(true),
                        onFinish: () => {
                            setConfirmBusy(false);
                            setPendingGcalDisconnect(false);
                        },
                    });
                }}
            />
        </AdminLayout>
    );
}
