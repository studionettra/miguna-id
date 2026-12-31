import { useForm } from '@inertiajs/react';
import { Calendar, Save } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { localDateTimeInputToIso, toLocalDateTimeInputValue } from '@/lib/date';
import admin from '@/routes/admin';

const STATUS_LABELS: Record<string, string> = {
    awaiting_schedule: 'Menunggu Jadwal',
    scheduled: 'Terjadwal',
    completed: 'Selesai',
};

export function OrderItemFulfillmentForm({
    orderId,
    item,
    canEdit,
    assignableStaff = [],
}: {
    orderId: number;
    item: {
        id: number;
        fulfillment_status?: string | null;
        fulfillment_scheduled_at?: string | null;
        fulfillment_meeting_url?: string | null;
        fulfillment_notes?: string | null;
        fulfillment_assigned_to?: number | null;
        assigned_staff?: { id: number; name: string } | null;
    };
    canEdit: boolean;
    assignableStaff?: Array<{ id: number; name: string }>;
}) {
    const initialStatus = item.fulfillment_status || 'awaiting_schedule';

    const { data, setData, transform, patch, processing, errors } = useForm({
        fulfillment_status: initialStatus,
        fulfillment_scheduled_at: toLocalDateTimeInputValue(
            item.fulfillment_scheduled_at,
        ),
        fulfillment_meeting_url: item.fulfillment_meeting_url || '',
        fulfillment_notes: item.fulfillment_notes || '',
        fulfillment_assigned_to: item.fulfillment_assigned_to
            ? String(item.fulfillment_assigned_to)
            : '',
        send_notification: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((formData) => ({
            ...formData,
            fulfillment_scheduled_at: formData.fulfillment_scheduled_at
                ? localDateTimeInputToIso(formData.fulfillment_scheduled_at)
                : null,
        }));
        patch(
            admin.orders.items.fulfillment.url({
                order: orderId,
                item: item.id,
            }),
            { preserveScroll: true },
        );
    };

    const badgeClass =
        initialStatus === 'completed'
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
            : initialStatus === 'scheduled'
              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';

    return (
        <div className="border-border bg-muted/30 mt-2.5 space-y-3 rounded-xl border p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-foreground inline-flex items-center gap-1.5 font-semibold">
                    <Calendar className="text-primary size-3.5" />
                    Status Pengerjaan Jasa
                </span>
                <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                >
                    {STATUS_LABELS[initialStatus] ?? initialStatus}
                </span>
            </div>

            {canEdit ? (
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="grid gap-1">
                            <Label
                                htmlFor={`fulfillment-status-${item.id}`}
                                className="text-[11px]"
                            >
                                Status Layanan
                            </Label>
                            <NativeSelect
                                id={`fulfillment-status-${item.id}`}
                                value={data.fulfillment_status}
                                onChange={(e) =>
                                    setData(
                                        'fulfillment_status',
                                        e.target.value,
                                    )
                                }
                                className="h-8 text-xs"
                            >
                                <option value="awaiting_schedule">
                                    Menunggu Jadwal
                                </option>
                                <option value="scheduled">Terjadwal</option>
                                <option value="completed">Selesai</option>
                            </NativeSelect>
                            <InputError message={errors.fulfillment_status} />
                        </div>

                        <div className="grid gap-1">
                            <Label
                                htmlFor={`fulfillment-scheduled-${item.id}`}
                                className="text-[11px]"
                            >
                                Jadwal Sesi (WIB / Waktu Lokal)
                            </Label>
                            <DateTimeInput
                                id={`fulfillment-scheduled-${item.id}`}
                                value={data.fulfillment_scheduled_at}
                                onChange={(val) =>
                                    setData('fulfillment_scheduled_at', val)
                                }
                                clearable
                                className="h-8 text-xs"
                            />
                            <InputError
                                message={errors.fulfillment_scheduled_at}
                            />
                        </div>

                        <div className="grid gap-1 sm:col-span-2">
                            <Label
                                htmlFor={`fulfillment-meeting-${item.id}`}
                                className="text-[11px]"
                            >
                                Tautan Meeting (Opsional)
                            </Label>
                            <Input
                                id={`fulfillment-meeting-${item.id}`}
                                type="url"
                                value={data.fulfillment_meeting_url}
                                onChange={(e) =>
                                    setData(
                                        'fulfillment_meeting_url',
                                        e.target.value,
                                    )
                                }
                                placeholder="https://meet.google.com/..."
                                className="h-8 text-xs"
                            />
                            <InputError
                                message={errors.fulfillment_meeting_url}
                            />
                        </div>

                        <div className="grid gap-1 sm:col-span-2">
                            <Label
                                htmlFor={`fulfillment-assigned-${item.id}`}
                                className="text-[11px]"
                            >
                                Penanggung Jawab (Opsional)
                            </Label>
                            <NativeSelect
                                id={`fulfillment-assigned-${item.id}`}
                                value={data.fulfillment_assigned_to}
                                onChange={(e) =>
                                    setData(
                                        'fulfillment_assigned_to',
                                        e.target.value,
                                    )
                                }
                                className="h-8 text-xs"
                            >
                                <option value="">Belum Ditugaskan</option>
                                {assignableStaff.map((staff) => (
                                    <option
                                        key={staff.id}
                                        value={String(staff.id)}
                                    >
                                        {staff.name}
                                    </option>
                                ))}
                            </NativeSelect>
                            <InputError
                                message={errors.fulfillment_assigned_to}
                            />
                        </div>

                        <div className="grid gap-1 sm:col-span-2">
                            <Label
                                htmlFor={`fulfillment-notes-${item.id}`}
                                className="text-[11px]"
                            >
                                Catatan untuk Pembeli (Opsional)
                            </Label>
                            <Textarea
                                id={`fulfillment-notes-${item.id}`}
                                rows={2}
                                value={data.fulfillment_notes}
                                onChange={(e) =>
                                    setData('fulfillment_notes', e.target.value)
                                }
                                placeholder="Contoh: Sesi deploy dijadwalkan via Google Meet. Siapkan akun Google Anda (jangan kirim kata sandi)."
                                className="text-xs"
                            />
                            <InputError message={errors.fulfillment_notes} />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <label className="text-muted-foreground inline-flex cursor-pointer items-center gap-2 text-[11px]">
                            <input
                                type="checkbox"
                                checked={Boolean(data.send_notification)}
                                onChange={(e) =>
                                    setData(
                                        'send_notification',
                                        e.target.checked,
                                    )
                                }
                                className="border-border text-primary focus:ring-primary size-3.5 rounded"
                            />
                            <span>
                                Kirim notifikasi email (+ .ics) &amp; WhatsApp
                                jika ada perubahan
                            </span>
                        </label>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={processing}
                            className="h-8 rounded-lg text-xs"
                        >
                            <Save className="size-3.5" />
                            {processing
                                ? 'Menyimpan...'
                                : 'Simpan Status Layanan'}
                        </Button>
                    </div>
                </form>
            ) : (
                <div className="text-muted-foreground space-y-1">
                    {item.assigned_staff?.name && (
                        <p>
                            Penanggung Jawab:{' '}
                            <strong className="text-foreground">
                                {item.assigned_staff.name}
                            </strong>
                        </p>
                    )}
                    {item.fulfillment_scheduled_at && (
                        <p>
                            Jadwal:{' '}
                            <strong className="text-foreground">
                                {toLocalDateTimeInputValue(
                                    item.fulfillment_scheduled_at,
                                )}
                            </strong>
                        </p>
                    )}
                    {item.fulfillment_notes && <p>{item.fulfillment_notes}</p>}
                </div>
            )}
        </div>
    );
}
