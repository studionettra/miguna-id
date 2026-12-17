import { router } from '@inertiajs/react';
import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
    section: string;
    processing: boolean;
    onResetSuccess?: () => void;
};

export function SectionFormActions({
    section,
    processing,
    onResetSuccess,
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
        <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <div>
                {confirmReset ? (
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                            Kembalikan bagian ini ke teks bawaan?
                        </span>
                        <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={resetting}
                            onClick={handleReset}
                        >
                            {resetting ? 'Mereset...' : 'Ya, Reset'}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={resetting}
                            onClick={() => setConfirmReset(false)}
                        >
                            Batal
                        </Button>
                    </div>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmReset(true)}
                    >
                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                        Reset ke Bawaan
                    </Button>
                )}
            </div>

            <Button type="submit" disabled={processing}>
                <Save className="mr-1.5 h-4 w-4" />
                {processing ? 'Menyimpan...' : 'Simpan Bagian Ini'}
            </Button>
        </div>
    );
}
