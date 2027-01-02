import { Form, Head, usePage } from '@inertiajs/react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { useRef } from 'react';
import GoogleIcon from '@/components/google-icon';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
    const { auth, is_maintenance_mode } = usePage<any>().props;
    const isMaintenanceMode = Boolean(is_maintenance_mode);
    const googleOAuthEnabled =
        Boolean(auth?.google_oauth_enabled) && !isMaintenanceMode;

    return (
        <>
            <Head title="Masuk" />

            {status && (
                <div className="mb-6 rounded-2xl border border-emerald-300/80 bg-emerald-50/90 px-4 py-3 text-center text-sm leading-relaxed font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {status}
                </div>
            )}

            {isMaintenanceMode && (
                <div
                    className="mb-6 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-center text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-200"
                    data-test="login-maintenance-notice"
                >
                    Toko sedang ditutup sementara untuk persiapan. Halaman ini
                    hanya dapat digunakan oleh tim pengelola.
                </div>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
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
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="nama@email.com"
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="password"
                                        className="text-zinc-700 dark:text-zinc-300"
                                    >
                                        Password
                                    </Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                                            tabIndex={5}
                                        >
                                            Lupa password?
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Masukkan password"
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="mt-1 flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                    className="rounded-[4px] border-zinc-300 dark:border-zinc-700"
                                />
                                <Label
                                    htmlFor="remember"
                                    className="cursor-pointer text-sm font-normal text-zinc-600 dark:text-zinc-400"
                                >
                                    Ingat saya
                                </Label>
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
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Masuk
                            </Button>

                            {googleOAuthEnabled && (
                                <>
                                    <div className="relative flex items-center py-1">
                                        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
                                        <span className="mx-3 shrink text-xs text-zinc-400">
                                            atau
                                        </span>
                                        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
                                    </div>
                                    <a
                                        href="/auth/google/redirect"
                                        className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 shadow-2xs transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
                                    >
                                        <GoogleIcon className="h-[18px] w-[18px] shrink-0" />
                                        Masuk dengan Google
                                    </a>
                                </>
                            )}
                        </div>

                        {!isMaintenanceMode && (
                            <div className="mt-4 text-center text-sm text-zinc-500">
                                Belum punya akun?{' '}
                                <TextLink
                                    href={register()}
                                    tabIndex={5}
                                    className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
                                >
                                    Daftar sekarang
                                </TextLink>
                            </div>
                        )}
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Masuk ke Akun',
    description: 'Masukkan email dan password Anda.',
};
