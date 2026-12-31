import { router } from '@inertiajs/react';
import axios from 'axios';
import { Calendar, Clock, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface AvailableSlot {
    starts_at: string;
    ends_at: string;
    label: string;
    duration_minutes: number;
}

const formatDateShortWib = (dateStr: string): string => {
    try {
        const date = new Date(`${dateStr}T12:00:00+07:00`);
        return new Intl.DateTimeFormat('id-ID', {
            weekday: 'short',
            day: '2-digit',
            month: 'short',
            timeZone: 'Asia/Jakarta',
        }).format(date);
    } catch {
        return dateStr;
    }
};

export function BookingSlotPicker({
    slotsUrl,
    reserveUrl,
    initialNote = '',
    onSuccess,
}: {
    slotsUrl: string;
    reserveUrl: string;
    initialNote?: string;
    onSuccess?: () => void;
}) {
    const [loadingDates, setLoadingDates] = useState(true);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [dates, setDates] = useState<string[]>([]);
    const [selectedDate, setSelectedDate] = useState<string>('');
    const [slots, setSlots] = useState<AvailableSlot[]>([]);
    const [selectedSlot, setSelectedSlot] = useState<string>('');
    const [note, setNote] = useState(initialNote);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        setLoadingDates(true);
        setErrorMessage(null);

        axios
            .get<{
                dates: string[];
                selected_date: string | null;
                slots: AvailableSlot[];
            }>(slotsUrl)
            .then((res) => {
                if (!mounted) return;
                setDates(res.data.dates ?? []);
                setSelectedDate(res.data.selected_date ?? '');
                setSlots(res.data.slots ?? []);
                setSelectedSlot('');
            })
            .catch(() => {
                if (!mounted) return;
                setErrorMessage(
                    'Gagal memuat daftar slot jadwal yang tersedia.',
                );
            })
            .finally(() => {
                if (mounted) setLoadingDates(false);
            });

        return () => {
            mounted = false;
        };
    }, [slotsUrl]);

    const handleSelectDate = (date: string) => {
        setSelectedDate(date);
        setSelectedSlot('');
        setLoadingSlots(true);
        setErrorMessage(null);

        const separator = slotsUrl.includes('?') ? '&' : '?';
        axios
            .get<{ slots: AvailableSlot[] }>(
                `${slotsUrl}${separator}date=${encodeURIComponent(date)}`,
            )
            .then((res) => {
                setSlots(res.data.slots ?? []);
            })
            .catch(() => {
                setErrorMessage(
                    'Gagal memuat slot jam untuk tanggal tersebut.',
                );
            })
            .finally(() => {
                setLoadingSlots(false);
            });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSlot) return;

        setSubmitting(true);
        setErrorMessage(null);

        router.post(
            reserveUrl,
            {
                starts_at: selectedSlot,
                customer_note: note,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onSuccess?.();
                },
                onError: (errors) => {
                    const firstError = Object.values(errors)[0];
                    setErrorMessage(
                        typeof firstError === 'string'
                            ? firstError
                            : 'Slot tidak dapat dipesan. Silakan coba slot lain.',
                    );
                },
                onFinish: () => {
                    setSubmitting(false);
                },
            },
        );
    };

    if (loadingDates) {
        return (
            <div className="text-muted-foreground flex items-center gap-2 py-2 text-xs">
                <Loader2 className="size-3.5 animate-spin" />
                <span>Memuat slot jadwal tersedia...</span>
            </div>
        );
    }

    if (dates.length === 0) {
        return (
            <div className="rounded-lg border border-dashed border-current/25 px-3 py-2.5 text-xs">
                Belum ada slot kosong yang tersedia dalam beberapa hari ke
                depan. Silakan hubungi tim kami melalui WhatsApp atau tiket
                bantuan.
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3 pt-1">
            <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <Calendar className="size-3.5" />
                    Pilih Tanggal Sesi (WIB)
                </p>
                <div className="flex flex-wrap gap-1.5">
                    {dates.map((date) => {
                        const active = date === selectedDate;
                        return (
                            <button
                                key={date}
                                type="button"
                                onClick={() => handleSelectDate(date)}
                                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                                    active
                                        ? 'border-[#ED2144] bg-[#ED2144] text-white'
                                        : 'border-zinc-300/80 bg-white/80 text-zinc-800 hover:bg-white dark:border-white/15 dark:bg-black/25 dark:text-zinc-200 dark:hover:bg-black/40'
                                }`}
                            >
                                {formatDateShortWib(date)}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <Clock className="size-3.5" />
                    Pilih Jam Sesi (WIB)
                </p>
                {loadingSlots ? (
                    <div className="flex items-center gap-1.5 py-1 text-[11px] opacity-80">
                        <Loader2 className="size-3 animate-spin" />
                        Memuat jam...
                    </div>
                ) : slots.length === 0 ? (
                    <p className="text-[11px] opacity-80">
                        Tidak ada slot tersisa di tanggal ini.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {slots.map((slot) => {
                            const active = slot.starts_at === selectedSlot;
                            return (
                                <button
                                    key={slot.starts_at}
                                    type="button"
                                    onClick={() =>
                                        setSelectedSlot(slot.starts_at)
                                    }
                                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                                        active
                                            ? 'border-[#313A2E] bg-[#313A2E] text-white dark:border-white dark:bg-white dark:text-[#081007]'
                                            : 'border-zinc-300/80 bg-white/80 text-zinc-800 hover:bg-white dark:border-white/15 dark:bg-black/25 dark:text-zinc-200 dark:hover:bg-black/40'
                                    }`}
                                >
                                    {slot.label}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="space-y-1">
                <Textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Catatan singkat (opsional, mis. nama usaha/kendala awal). Jangan tuliskan kata sandi akun Google Anda."
                    className="bg-white/90 text-xs text-zinc-900 dark:bg-black/30 dark:text-zinc-100"
                />
            </div>

            {errorMessage && (
                <p className="rounded-lg bg-rose-600/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    {errorMessage}
                </p>
            )}

            <Button
                type="submit"
                size="sm"
                disabled={!selectedSlot || submitting}
                className="h-8 rounded-lg bg-[#ED2144] text-xs font-semibold text-white hover:bg-[#d4193b]"
            >
                {submitting ? 'Menyimpan Jadwal...' : 'Konfirmasi Jadwal Sesi'}
            </Button>
        </form>
    );
}
