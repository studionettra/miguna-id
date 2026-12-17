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
    const errors = page.props?.errors;

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
        if (flash?.message) {
            toast.info(flash.message);
        }
        if (flash?.status) {
            toast.info(flash.status); // Used by Fortify for things like password reset success
        }

        const toastPayload = (inertiaFlash?.toast ?? flash?.toast) as
            | FlashToastPayload
            | undefined;

        if (toastPayload?.message) {
            if (toastPayload.type === 'error') {
                toast.error(toastPayload.message);
            } else if (toastPayload.type === 'warning') {
                toast.warning(toastPayload.message);
            } else if (toastPayload.type === 'info') {
                toast.info(toastPayload.message);
            } else {
                toast.success(toastPayload.message);
            }
        }

        if (errors && Object.keys(errors).length > 0) {
            if (errors.email) {
                toast.error(errors.email);
            } else {
                toast.error(
                    'Terjadi kesalahan. Silakan periksa kembali form Anda.',
                );
            }
        }
    }, [flash, inertiaFlash, errors]);
}
