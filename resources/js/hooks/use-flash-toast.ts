import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';

type FlashToastPayload = {
    type?: 'success' | 'error' | 'info' | 'warning';
    message?: string;
};

export function useFlashToast(): void {
    const page = usePage() as any;
    const flash = page.props?.flash;
    const inertiaFlash = page.flash;

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success, {
                id: `flash-success:${flash.success}`,
            });
        }
        if (flash?.error) {
            toast.error(flash.error, {
                id: `flash-error:${flash.error}`,
            });
        }
        if (flash?.message) {
            toast.info(flash.message, {
                id: `flash-message:${flash.message}`,
            });
        }
        if (flash?.status) {
            toast.info(flash.status, {
                id: `flash-status:${flash.status}`,
            }); // Used by Fortify for things like password reset success
        }

        const toastPayload = (inertiaFlash?.toast ?? flash?.toast) as
            | FlashToastPayload
            | undefined;

        if (toastPayload?.message) {
            const toastOptions = {
                id: `flash-toast:${toastPayload.type ?? 'success'}:${toastPayload.message}`,
            };

            if (toastPayload.type === 'error') {
                toast.error(toastPayload.message, toastOptions);
            } else if (toastPayload.type === 'warning') {
                toast.warning(toastPayload.message, toastOptions);
            } else if (toastPayload.type === 'info') {
                toast.info(toastPayload.message, toastOptions);
            } else {
                toast.success(toastPayload.message, toastOptions);
            }
        }
    }, [flash, inertiaFlash]);
}
