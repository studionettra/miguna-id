import { Form, Head, Link, usePage } from '@inertiajs/react';
import { User } from 'lucide-react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import member from '@/routes/member';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
    canDeleteAccount = false,
    hasPassword = true,
}: {
    mustVerifyEmail: boolean;
    status?: string;
    canDeleteAccount?: boolean;
    hasPassword?: boolean;
}) {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Pengaturan Profil" />

            <h1 className="sr-only">Pengaturan Profil</h1>

            <div className="space-y-6">
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                    <div className="border-border mb-6 flex items-center gap-3 border-b pb-4">
                        <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <User className="size-4" />
                        </div>
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                Informasi Profil
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Perbarui nama lengkap, alamat email, dan nomor
                                WhatsApp Anda.
                            </p>
                        </div>
                    </div>

                    <Form
                        {...ProfileController.update.form()}
                        options={{
                            preserveScroll: true,
                        }}
                        className="space-y-5"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="name">
                                            Nama Lengkap
                                        </Label>
                                        <Input
                                            id="name"
                                            className="block w-full rounded-xl"
                                            defaultValue={auth.user?.name ?? ''}
                                            name="name"
                                            required
                                            autoComplete="name"
                                            placeholder="Nama lengkap"
                                        />
                                        <InputError message={errors.name} />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="phone">
                                            Nomor WhatsApp
                                        </Label>
                                        <Input
                                            id="phone"
                                            type="text"
                                            className="block w-full rounded-xl"
                                            defaultValue={
                                                auth.user?.phone || ''
                                            }
                                            name="phone"
                                            autoComplete="tel"
                                            placeholder="Contoh: 081234567890"
                                        />
                                        <InputError message={errors.phone} />
                                    </div>

                                    <div className="grid gap-2 md:col-span-2">
                                        <Label htmlFor="email">
                                            Alamat Email
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            className="block w-full rounded-xl"
                                            defaultValue={
                                                auth.user?.email ?? ''
                                            }
                                            name="email"
                                            required
                                            autoComplete="username"
                                            placeholder="email@example.com"
                                        />
                                        <InputError message={errors.email} />
                                    </div>
                                </div>

                                {mustVerifyEmail &&
                                    auth.user?.email_verified_at === null && (
                                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                            <p>
                                                Alamat email Anda belum
                                                terverifikasi.{' '}
                                                <Link
                                                    href={send()}
                                                    as="button"
                                                    className="cursor-pointer font-semibold underline underline-offset-4 transition-colors hover:opacity-80"
                                                >
                                                    Klik di sini untuk mengirim
                                                    ulang email verifikasi.
                                                </Link>
                                            </p>

                                            {status ===
                                                'verification-link-sent' && (
                                                <div className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                                    Tautan verifikasi baru telah
                                                    dikirim ke alamat email
                                                    Anda.
                                                </div>
                                            )}
                                        </div>
                                    )}

                                <div className="border-border flex items-center justify-end border-t pt-4">
                                    <Button
                                        disabled={processing}
                                        data-test="update-profile-button"
                                        className="cursor-pointer rounded-xl bg-[#ED2144] px-5 text-white hover:bg-[#d4193b] dark:bg-[#ED2144] dark:text-white dark:hover:bg-[#d4193b]"
                                    >
                                        Simpan Perubahan
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </section>

                {canDeleteAccount && (
                    <DeleteUser
                        hasPassword={hasPassword}
                        userEmail={auth.user?.email ?? ''}
                    />
                )}
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Dasbor Member',
            href: member.dashboard(),
        },
        {
            title: 'Pengaturan Profil',
            href: edit(),
        },
    ],
};
