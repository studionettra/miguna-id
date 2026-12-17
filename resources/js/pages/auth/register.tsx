import { Form, Head } from '@inertiajs/react';
import { Turnstile } from '@marsidev/react-turnstile';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <>
            <Head title="Daftar Akun" />
            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label
                                    htmlFor="name"
                                    className="text-zinc-700 dark:text-zinc-300"
                                >
                                    Nama Lengkap
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Nama lengkap Anda"
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="email"
                                    className="text-zinc-700 dark:text-zinc-300"
                                >
                                    Alamat Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="email@example.com"
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="password"
                                    className="text-zinc-700 dark:text-zinc-300"
                                >
                                    Kata Sandi
                                </Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder="Buat kata sandi"
                                    passwordrules={passwordRules}
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label
                                    htmlFor="password_confirmation"
                                    className="text-zinc-700 dark:text-zinc-300"
                                >
                                    Konfirmasi Kata Sandi
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder="Ulangi kata sandi"
                                    passwordrules={passwordRules}
                                    className="bg-white/50 dark:bg-zinc-900/50"
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            {Boolean(
                                import.meta.env.VITE_TURNSTILE_SITE_KEY,
                            ) && (
                                <div className="mt-2 flex w-full flex-col items-center overflow-hidden rounded-xl">
                                    <Turnstile
                                        siteKey={
                                            import.meta.env
                                                .VITE_TURNSTILE_SITE_KEY || ''
                                        }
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
                                tabIndex={5}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}
                                Buat Akun
                            </Button>

                            <p className="text-center text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                Dengan membuat akun, Anda menyetujui{' '}
                                <TextLink
                                    href="/terms"
                                    className="underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
                                >
                                    Syarat & Ketentuan
                                </TextLink>{' '}
                                dan{' '}
                                <TextLink
                                    href="/privacy-policy"
                                    className="underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
                                >
                                    Kebijakan Privasi
                                </TextLink>
                                .
                            </p>
                        </div>

                        <div className="mt-4 text-center text-sm text-zinc-500">
                            Sudah punya akun?{' '}
                            <TextLink
                                href={login()}
                                tabIndex={6}
                                className="font-semibold text-zinc-900 underline-offset-4 hover:underline dark:text-zinc-100"
                            >
                                Masuk
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Buat Akun Baru',
    description: 'Lengkapi data di bawah ini untuk mendaftar akun member',
};
