import { useForm } from '@inertiajs/react';
import { Save, X } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { DateTimeInput } from '@/components/ui/datetime-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { localDateTimeInputToIso, toLocalDateTimeInputValue } from '@/lib/date';
import admin from '@/routes/admin';

export function BookingQuickEditModal({
    item,
    assignableStaff = [],
    onClose,
}: {
    item: any;
    assignableStaff?: Array<{ id: number; name: string }>;
    onClose: () => void;
}) {
    const { data, setData, transform, patch, processing, errors } = useForm({
        fulfillment_status: item.fulfillment_status || 'awaiting_schedule',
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
                order: item.order_id,
                item: item.id,
            }),
            {
                preserveScroll: true,
                onSuccess: () => onClose(),
            },
        );
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="border-border bg-card text-card-foreground w-full max-w-lg rounded-2xl border p-5 shadow-xl sm:p-6"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="border-border/70 mb-4 flex items-start justify-between gap-3 border-b pb-3">
                    <div>
                        <h3 className="text-foreground text-base font-semibold">
                            Aksi Cepat Sesi — #
                            {item.order?.order_number || item.order_id}
                        </h3>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                            {item.product?.title || 'Produk'} ·{' '}
                            {item.product_variation?.name || 'Layanan'} ·{' '}
                            {item.order?.customer_name || '-'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-muted-foreground hover:bg-accent rounded-lg p-1.5"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label className="text-xs">Status Layanan</Label>
                            <NativeSelect
                                value={data.fulfillment_status}
                                onChange={(e) =>
                                    setData(
                                        'fulfillment_status',
                                        e.target.value,
                                    )
                                }
                            >
                                <option value="awaiting_schedule">
                                    Menunggu Jadwal
                                </option>
                                <option value="scheduled">Terjadwal</option>
                                <option value="completed">Selesai</option>
                            </NativeSelect>
                            <InputError message={errors.fulfillment_status} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label className="text-xs">Jadwal Sesi (WIB)</Label>
                            <DateTimeInput
                                value={data.fulfillment_scheduled_at}
                                onChange={(val) =>
                                    setData('fulfillment_scheduled_at', val)
                                }
                                clearable
                            />
                            <InputError
                                message={errors.fulfillment_scheduled_at}
                            />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label className="text-xs">
                            Penanggung Jawab (Opsional)
                        </Label>
                        <NativeSelect
                            value={data.fulfillment_assigned_to}
                            onChange={(e) =>
                                setData(
                                    'fulfillment_assigned_to',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="">Belum Ditugaskan</option>
                            {assignableStaff.map((staff) => (
                                <option key={staff.id} value={String(staff.id)}>
                                    {staff.name}
                                </option>
                            ))}
                        </NativeSelect>
                        <InputError message={errors.fulfillment_assigned_to} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label className="text-xs">Link Google Meet</Label>
                        <Input
                            type="url"
                            value={data.fulfillment_meeting_url}
                            onChange={(e) =>
                                setData(
                                    'fulfillment_meeting_url',
                                    e.target.value,
                                )
                            }
                            placeholder="https://meet.google.com/..."
                        />
                        <InputError message={errors.fulfillment_meeting_url} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label className="text-xs">Catatan untuk Pembeli</Label>
                        <Textarea
                            rows={3}
                            value={data.fulfillment_notes}
                            onChange={(e) =>
                                setData('fulfillment_notes', e.target.value)
                            }
                            placeholder="Catatan singkat persiapan sesi..."
                        />
                        <InputError message={errors.fulfillment_notes} />
                    </div>

                    <label className="text-muted-foreground flex cursor-pointer items-center gap-2 text-xs">
                        <input
                            type="checkbox"
                            checked={Boolean(data.send_notification)}
                            onChange={(e) =>
                                setData('send_notification', e.target.checked)
                            }
                            className="border-border text-primary size-3.5 rounded"
                        />
                        <span>
                            Kirim notifikasi email (+ .ics) &amp; WhatsApp jika
                            ada perubahan
                        </span>
                    </label>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="rounded-xl"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="rounded-xl"
                        >
                            <Save className="size-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
