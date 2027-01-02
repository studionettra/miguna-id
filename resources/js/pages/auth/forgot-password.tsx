import { Form, Head } from '@inertiajs/react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { useRef } from 'react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);

    return (
        <>
            <Head title="Lupa Password" />

            {status && (
                <div
                    className="mb-6 rounded-2xl border border-emerald-300/80 bg-emerald-50/90 px-4 py-3 text-center text-sm leading-relaxed font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200"
                    data-test="forgot-password-status"
                >
                    {status}
                </div>
            )}

            <Form
                {...email.form()}
                onSuccess={() => turnstileRef.current?.reset()}
                onError={() => turnstileRef.current?.reset()}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-zinc-700 dark:text-zinc-300"
                                >
                                    Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="nama@email.com"
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />

                                <InputError message={errors.email} />
                            </div>

                            {Boolean(
                                import.meta.env.VITE_TURNSTILE_SITE_KEY,
                            ) && (
                                <div className="mt-2 flex w-full flex-col items-center overflow-hidden rounded-xl">
                                    <Turnstile
                                        ref={turnstileRef}
                                        siteKey={
                                            import.meta.env
                                                .VITE_TURNSTILE_SITE_KEY || ''
                                        }
                                        options={{ size: 'flexible' }}
                                        className="w-full"
                                    />
                                    <InputError
                                        message={
                                            errors['cf-turnstile-response']
                                        }
                                        className="mt-2"
                                    />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="mt-2 w-full rounded-full py-6 text-base"
                                disabled={processing}
                                data-test="email-password-reset-link-button"
                            >
                                {processing && <Spinner />}
                                Kirim Link Reset Password
                            </Button>
                        </div>

                        <div className="mt-4 text-center text-sm text-zinc-500">
                            Atau kembali ke halaman{' '}
                            <TextLink
                                href={login()}
                                className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
                            >
                                masuk
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Lupa Password',
    description: 'Masukkan email akun Anda untuk menerima link reset password.',
};
