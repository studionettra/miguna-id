import type { ReactNode } from 'react';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
    section: string;
    processing: boolean;
    onResetSuccess?: () => void;
    title?: string;
    description?: string;
    submitLabel?: string;
    children?: ReactNode;
};

export function SectionFormActions({
    section,
    processing,
    onResetSuccess,
    title = 'Publikasi & Aksi',
    description = 'Simpan perubahan bagian ini atau kembalikan ke pengaturan bawaan.',
    submitLabel = 'Simpan Bagian Ini',
    children,
}: Props) {
    const [confirmReset, setConfirmReset] = useState(false);
    const [resetting, setResetting] = useState(false);

    const handleReset = () => {
        setResetting(true);
        router.post(
            `/admin/home-content/${section}/reset`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConfirmReset(false);
                    onResetSuccess?.();
                },
                onFinish: () => setResetting(false),
            },
        );
    };

    return (
        <section className="border-border bg-card text-card-foreground rounded-2xl border p-6 shadow-2xs">
            <div className="border-border/70 mb-5 border-b pb-4">
                <h2 className="text-foreground text-base font-semibold">
                    {title}
                </h2>
                <p className="text-muted-foreground mt-0.5 text-xs">
                    {description}
                </p>
            </div>

            {children && <div className="mb-5 space-y-4">{children}</div>}

            <Button
                type="submit"
                variant="primary"
                disabled={processing}
                className="w-full"
            >
                <Save className="size-4" />
                {processing ? 'Menyimpan...' : submitLabel}
            </Button>

            <div className="border-border/70 mt-4 border-t pt-4">
                {confirmReset ? (
                    <div className="space-y-3 rounded-xl border border-amber-300/70 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
                        <p className="text-xs leading-relaxed font-medium text-amber-900 dark:text-amber-200">
                            Kembalikan bagian ini ke teks bawaan? Perubahan yang
                            belum disimpan akan hilang.
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={resetting}
                                onClick={handleReset}
                                className="flex-1"
                            >
                                {resetting
                                    ? 'Mengembalikan...'
                                    : 'Ya, Kembalikan'}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={resetting}
                                onClick={() => setConfirmReset(false)}
                                className="flex-1"
                            >
                                Batal
                            </Button>
                        </div>
                    </div>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmReset(true)}
                        className="w-full"
                    >
                        <RotateCcw className="size-3.5" />
                        Kembalikan ke Bawaan
                    </Button>
                )}
            </div>
        </section>
    );
}
