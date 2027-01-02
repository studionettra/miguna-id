import { Form, Head, router } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verifikasi Email" />

            {status === 'verification-link-sent' && (
                <div className="mb-6 rounded-2xl border border-emerald-300/80 bg-emerald-50/90 px-4 py-3 text-center text-sm leading-relaxed font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200">
                    Link verifikasi baru telah dikirim ke email yang Anda
                    gunakan saat mendaftar.
                </div>
            )}

            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <Button
                            disabled={processing}
                            className="w-full rounded-full py-6 text-base"
                        >
                            {processing && <Spinner />}
                            Kirim Ulang Link Verifikasi
                        </Button>

                        <TextLink
                            href={logout()}
                            as="button"
                            onClick={() => router.flushAll()}
                            className="mx-auto block cursor-pointer text-sm"
                        >
                            Keluar
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verifikasi Email',
    description:
        'Klik link verifikasi yang kami kirim ke email Anda untuk mengaktifkan akun.',
};
