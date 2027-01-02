import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

export interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'destructive' | 'primary';
    processing?: boolean;
    onConfirm: () => void;
}

export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel = 'Ya, Lanjutkan',
    cancelLabel = 'Batal',
    variant = 'destructive',
    processing = false,
    onConfirm,
}: ConfirmDialogProps) {
    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!processing) {
                    onOpenChange(next);
                }
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="pr-8">
                    <div className="flex items-start gap-3">
                        <div
                            className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${
                                variant === 'destructive'
                                    ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                                    : 'bg-rose-50 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]'
                            }`}
                        >
                            <AlertTriangle className="size-4" />
                        </div>
                        <div className="min-w-0 space-y-1 text-left">
                            <DialogTitle className="text-base leading-snug">
                                {title}
                            </DialogTitle>
                            <DialogDescription className="text-xs leading-relaxed break-words">
                                {description}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                <DialogFooter className="gap-2 pt-2 sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={processing}
                        onClick={() => onOpenChange(false)}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        type="button"
                        disabled={processing}
                        variant={
                            variant === 'destructive'
                                ? 'destructive'
                                : 'default'
                        }
                        className={
                            variant === 'primary'
                                ? 'bg-[#ED2144] text-white hover:bg-[#d4193b]'
                                : undefined
                        }
                        onClick={onConfirm}
                    >
                        {processing && <Spinner />}
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
