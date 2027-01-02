import { Form, Head, router } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import {
    Check,
    Copy,
    KeyRound,
    Lock,
    RefreshCw,
    ShieldAlert,
    ShieldCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import member from '@/routes/member';
import { edit } from '@/routes/security';
import {
    confirm,
    disable,
    enable,
    qrCode,
    recoveryCodes as recoveryCodesRoute,
    regenerateRecoveryCodes,
    secretKey as secretKeyRoute,
} from '@/routes/two-factor';

type Props = {
    canManageTwoFactor?: boolean;
    hasPassword?: boolean;
    twoFactorEnabled?: boolean;
    requiresConfirmation?: boolean;
    twoFactorPendingConfirmation?: boolean;
    passwordRules: string;
};

export default function Security({
    canManageTwoFactor = false,
    hasPassword = true,
    twoFactorEnabled = false,
    requiresConfirmation = true,
    twoFactorPendingConfirmation = false,
    passwordRules,
}: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const [qrSvg, setQrSvg] = useState<string | null>(null);
    const [manualSecret, setManualSecret] = useState<string | null>(null);
    const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
    const [showRecoveryCodes, setShowRecoveryCodes] = useState(false);
    const [setupVisible, setSetupVisible] = useState(
        twoFactorPendingConfirmation,
    );
    const [loadingSetup, setLoadingSetup] = useState(false);
    const [loadingRecovery, setLoadingRecovery] = useState(false);
    const [copiedSecret, setCopiedSecret] = useState(false);
    const [copiedRecovery, setCopiedRecovery] = useState(false);
    const [enabling, setEnabling] = useState(false);
    const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);
    const [confirmRegenerateOpen, setConfirmRegenerateOpen] = useState(false);
    const [disabling, setDisabling] = useState(false);
    const [regenerating, setRegenerating] = useState(false);

    const handleSecurityAxiosError = (error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 423) {
            toast.error(
                'Waktu konfirmasi password sudah habis. Silakan masukkan password lagi.',
            );
            router.visit('/user/confirm-password');
            return;
        }
        toast.error(
            'Gagal memuat pengaturan Verifikasi Dua Langkah. Silakan coba lagi.',
        );
    };

    const loadSetupData = async () => {
        setLoadingSetup(true);
        try {
            const [qrResponse, secretResponse] = await Promise.all([
                axios.get<{ svg: string }>(qrCode.url()),
                axios.get<{ secretKey: string }>(secretKeyRoute.url()),
            ]);
            setQrSvg(qrResponse.data.svg);
            setManualSecret(secretResponse.data.secretKey);
        } catch (error) {
            handleSecurityAxiosError(error);
        } finally {
            setLoadingSetup(false);
        }
    };

    const loadRecoveryCodes = async () => {
        setLoadingRecovery(true);
        try {
            const response = await axios.get<string[]>(
                recoveryCodesRoute.url(),
            );
            setRecoveryCodes(response.data);
            setShowRecoveryCodes(true);
        } catch (error) {
            handleSecurityAxiosError(error);
        } finally {
            setLoadingRecovery(false);
        }
    };

    useEffect(() => {
        if (twoFactorPendingConfirmation && !qrSvg) {
            setSetupVisible(true);
            void loadSetupData();
        }
    }, [twoFactorPendingConfirmation, qrSvg]);

    const handleEnableTwoFactor = () => {
        router.post(
            enable.url(),
            {},
            {
                preserveScroll: true,
                onStart: () => setEnabling(true),
                onFinish: () => setEnabling(false),
                onSuccess: () => {
                    setSetupVisible(true);
                    void loadSetupData();
                    if (!requiresConfirmation) {
                        void loadRecoveryCodes();
                    }
                },
            },
        );
    };

    const handleDisableTwoFactor = () => {
        router.delete(disable.url(), {
            preserveScroll: true,
            onStart: () => setDisabling(true),
            onFinish: () => {
                setDisabling(false);
                setConfirmDisableOpen(false);
            },
            onSuccess: () => {
                setSetupVisible(false);
                setQrSvg(null);
                setManualSecret(null);
                setRecoveryCodes([]);
                setShowRecoveryCodes(false);
            },
        });
    };

    const handleRegenerateRecoveryCodes = () => {
        router.post(
            regenerateRecoveryCodes.url(),
            {},
            {
                preserveScroll: true,
                onStart: () => setRegenerating(true),
                onFinish: () => {
                    setRegenerating(false);
                    setConfirmRegenerateOpen(false);
                },
                onSuccess: () => {
                    void loadRecoveryCodes();
                },
            },
        );
    };

    const copyText = (text: string, type: 'secret' | 'recovery') => {
        void navigator.clipboard?.writeText(text);
        if (type === 'secret') {
            setCopiedSecret(true);
            setTimeout(() => setCopiedSecret(false), 2000);
        } else {
            setCopiedRecovery(true);
            setTimeout(() => setCopiedRecovery(false), 2000);
        }
    };

    return (
        <>
            <Head title="Pengaturan Keamanan" />

            <h1 className="sr-only">Pengaturan Keamanan</h1>

            <div className="space-y-6">
                {/* Password Card */}
                <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                    <div className="border-border mb-6 flex items-center gap-3 border-b pb-4">
                        <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <Lock className="size-4" />
                        </div>
                        <div>
                            <h2 className="text-foreground text-base font-semibold">
                                {hasPassword
                                    ? 'Ubah Password'
                                    : 'Buat Password Akun'}
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                {hasPassword
                                    ? 'Gunakan password yang kuat dan berbeda dari akun lain.'
                                    : 'Akun Anda terdaftar lewat Google. Buat password agar bisa masuk dengan email dan mengaktifkan Verifikasi Dua Langkah.'}
                            </p>
                        </div>
                    </div>

                    <Form
                        {...SecurityController.update.form()}
                        options={{
                            preserveScroll: true,
                        }}
                        resetOnError={[
                            'password',
                            'password_confirmation',
                            'current_password',
                        ]}
                        resetOnSuccess
                        onError={(errors) => {
                            if (errors.password) {
                                passwordInput.current?.focus();
                            }

                            if (errors.current_password) {
                                currentPasswordInput.current?.focus();
                            }
                        }}
                        className="space-y-5"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                                    {hasPassword && (
                                        <div className="flex flex-col gap-2 md:col-span-2">
                                            <Label htmlFor="current_password">
                                                Password Saat Ini
                                            </Label>
                                            <PasswordInput
                                                id="current_password"
                                                ref={currentPasswordInput}
                                                name="current_password"
                                                className="block w-full rounded-xl"
                                                autoComplete="current-password"
                                                placeholder="Password saat ini"
                                            />
                                            <InputError
                                                message={
                                                    errors.current_password
                                                }
                                            />
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="password">
                                            Password Baru
                                        </Label>
                                        <PasswordInput
                                            id="password"
                                            ref={passwordInput}
                                            name="password"
                                            className="block w-full rounded-xl"
                                            autoComplete="new-password"
                                            placeholder="Password baru"
                                            passwordrules={passwordRules}
                                        />
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                            Minimal 8 karakter dengan kombinasi
                                            huruf dan angka.
                                        </p>
                                        <InputError message={errors.password} />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="password_confirmation">
                                            Konfirmasi Password Baru
                                        </Label>
                                        <PasswordInput
                                            id="password_confirmation"
                                            name="password_confirmation"
                                            className="block w-full rounded-xl"
                                            autoComplete="new-password"
                                            placeholder="Ulangi password baru"
                                            passwordrules={passwordRules}
                                        />
                                        <InputError
                                            message={
                                                errors.password_confirmation
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="border-border flex items-center justify-end border-t pt-4">
                                    <Button
                                        disabled={processing}
                                        data-test="update-password-button"
                                        className="cursor-pointer rounded-xl bg-[#ED2144] px-5 text-white hover:bg-[#d4193b] dark:bg-[#ED2144] dark:text-white dark:hover:bg-[#d4193b]"
                                    >
                                        Simpan Password
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                </section>

                {/* Two-Factor Auth Card */}
                {canManageTwoFactor && (
                    <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                        <div className="border-border mb-5 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                                    <ShieldCheck className="size-4" />
                                </div>
                                <div>
                                    <h2 className="text-foreground text-base font-semibold">
                                        Verifikasi Dua Langkah
                                    </h2>
                                    <p className="text-muted-foreground text-xs">
                                        Tambahkan lapisan keamanan ekstra dengan
                                        aplikasi autentikator.
                                    </p>
                                </div>
                            </div>

                            {twoFactorEnabled ? (
                                <Badge
                                    variant="default"
                                    className="gap-1 rounded-full bg-emerald-600 text-white hover:bg-emerald-600"
                                >
                                    <ShieldCheck className="size-3.5" />
                                    Aktif
                                </Badge>
                            ) : (
                                <Badge
                                    variant="secondary"
                                    className="gap-1 rounded-full"
                                >
                                    <ShieldAlert className="size-3.5" />
                                    Nonaktif
                                </Badge>
                            )}
                        </div>

                        {!twoFactorEnabled && !setupVisible && (
                            <div className="space-y-4">
                                <p className="text-muted-foreground text-sm leading-relaxed">
                                    Saat aktif, Anda perlu memasukkan Kode
                                    Verifikasi 6 digit dari aplikasi seperti
                                    Google Authenticator atau Authy setiap kali
                                    masuk.
                                </p>
                                {!hasPassword && (
                                    <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        Buat password akun terlebih dahulu di
                                        atas sebelum mengaktifkan Verifikasi Dua
                                        Langkah.
                                    </p>
                                )}
                                <Button
                                    type="button"
                                    disabled={enabling || !hasPassword}
                                    onClick={handleEnableTwoFactor}
                                    className="h-auto min-h-9 cursor-pointer rounded-xl bg-[#ED2144] px-5 py-2 text-center whitespace-normal text-white hover:bg-[#d4193b] dark:bg-[#ED2144] dark:text-white dark:hover:bg-[#d4193b]"
                                >
                                    {enabling && <Spinner />}
                                    Aktifkan Verifikasi Dua Langkah
                                </Button>
                            </div>
                        )}

                        {!twoFactorEnabled && setupVisible && (
                            <div className="border-border bg-muted/40 space-y-5 rounded-xl border p-4 sm:p-5">
                                <div className="space-y-1">
                                    <h3 className="text-foreground text-sm font-semibold">
                                        Selesaikan Aktivasi
                                    </h3>
                                    <p className="text-muted-foreground text-xs leading-relaxed">
                                        Scan QR code di bawah dengan aplikasi
                                        autentikator Anda, lalu masukkan 6 digit
                                        Kode Verifikasi.
                                    </p>
                                </div>

                                {loadingSetup ? (
                                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                        <Spinner />
                                        Memuat QR code...
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {qrSvg && (
                                            <div
                                                className="inline-block max-w-full rounded-xl border border-zinc-200 bg-white p-3 [&_svg]:h-auto [&_svg]:max-w-full"
                                                dangerouslySetInnerHTML={{
                                                    __html: qrSvg,
                                                }}
                                            />
                                        )}

                                        {manualSecret && (
                                            <div className="space-y-1.5">
                                                <Label className="text-muted-foreground text-xs">
                                                    Atau masukkan kode manual
                                                    ini:
                                                </Label>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <code className="border-border bg-card text-card-foreground rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold break-all">
                                                        {manualSecret}
                                                    </code>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="cursor-pointer rounded-xl"
                                                        onClick={() =>
                                                            copyText(
                                                                manualSecret,
                                                                'secret',
                                                            )
                                                        }
                                                    >
                                                        {copiedSecret ? (
                                                            <Check className="size-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                        {copiedSecret
                                                            ? 'Tersalin'
                                                            : 'Salin'}
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <Form
                                    {...confirm.form()}
                                    errorBag="confirmTwoFactorAuthentication"
                                    options={{ preserveScroll: true }}
                                    onSuccess={() => {
                                        setSetupVisible(false);
                                        void loadRecoveryCodes();
                                    }}
                                    className="space-y-4"
                                >
                                    {({ errors, processing }) => (
                                        <>
                                            <div className="grid max-w-xs gap-2">
                                                <Label htmlFor="totp_code">
                                                    Kode Verifikasi
                                                </Label>
                                                <Input
                                                    id="totp_code"
                                                    name="code"
                                                    type="text"
                                                    inputMode="numeric"
                                                    maxLength={6}
                                                    autoComplete="one-time-code"
                                                    placeholder="123456"
                                                    className="rounded-xl"
                                                />
                                                <InputError
                                                    message={errors.code}
                                                />
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3">
                                                <Button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="cursor-pointer rounded-xl bg-[#ED2144] text-white hover:bg-[#d4193b] dark:bg-[#ED2144] dark:text-white dark:hover:bg-[#d4193b]"
                                                >
                                                    {processing && <Spinner />}
                                                    Konfirmasi &amp; Aktifkan
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    disabled={disabling}
                                                    className="cursor-pointer rounded-xl"
                                                    onClick={
                                                        handleDisableTwoFactor
                                                    }
                                                >
                                                    Batal
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </Form>
                            </div>
                        )}

                        {twoFactorEnabled && (
                            <div className="space-y-5">
                                <p className="text-muted-foreground text-sm leading-relaxed">
                                    Verifikasi Dua Langkah sedang aktif. Simpan
                                    Kode Cadangan di tempat aman untuk
                                    berjaga-jaga jika Anda tidak bisa membuka
                                    aplikasi autentikator.
                                </p>

                                <div className="flex flex-wrap items-center gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={loadingRecovery}
                                        className="cursor-pointer rounded-xl"
                                        onClick={() => {
                                            if (showRecoveryCodes) {
                                                setShowRecoveryCodes(false);
                                            } else {
                                                void loadRecoveryCodes();
                                            }
                                        }}
                                    >
                                        <KeyRound className="size-4" />
                                        {showRecoveryCodes
                                            ? 'Sembunyikan Kode Cadangan'
                                            : 'Lihat Kode Cadangan'}
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="destructive"
                                        disabled={disabling}
                                        className="cursor-pointer rounded-xl"
                                        onClick={() =>
                                            setConfirmDisableOpen(true)
                                        }
                                    >
                                        {disabling && <Spinner />}
                                        Nonaktifkan
                                    </Button>
                                </div>

                                {showRecoveryCodes &&
                                    recoveryCodes.length > 0 && (
                                        <div className="border-border bg-muted/40 space-y-3 rounded-xl border p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h4 className="text-foreground text-sm font-semibold">
                                                    Kode Cadangan
                                                </h4>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="cursor-pointer rounded-xl"
                                                        onClick={() =>
                                                            copyText(
                                                                recoveryCodes.join(
                                                                    '\n',
                                                                ),
                                                                'recovery',
                                                            )
                                                        }
                                                    >
                                                        {copiedRecovery ? (
                                                            <Check className="size-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                        {copiedRecovery
                                                            ? 'Semua Tersalin'
                                                            : 'Salin Semua'}
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        className="cursor-pointer rounded-xl"
                                                        disabled={regenerating}
                                                        onClick={() =>
                                                            setConfirmRegenerateOpen(
                                                                true,
                                                            )
                                                        }
                                                    >
                                                        <RefreshCw
                                                            className={`size-3.5 ${regenerating ? 'animate-spin' : ''}`}
                                                        />
                                                        Buat Ulang Kode
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className="border-border bg-background grid grid-cols-1 gap-2 rounded-xl border p-3 font-mono text-xs sm:grid-cols-2 dark:bg-[#0b130a]/80">
                                                {recoveryCodes.map((code) => (
                                                    <div
                                                        key={code}
                                                        className="break-all"
                                                    >
                                                        {code}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        )}
                    </section>
                )}
            </div>

            <ConfirmDialog
                open={confirmDisableOpen}
                onOpenChange={setConfirmDisableOpen}
                title="Nonaktifkan Verifikasi Dua Langkah?"
                description="Setelah dinonaktifkan, masuk ke akun hanya memerlukan email dan password tanpa Kode Verifikasi."
                confirmLabel="Ya, Nonaktifkan"
                processing={disabling}
                onConfirm={handleDisableTwoFactor}
            />

            <ConfirmDialog
                open={confirmRegenerateOpen}
                onOpenChange={setConfirmRegenerateOpen}
                title="Buat Ulang Kode Cadangan?"
                description="Seluruh Kode Cadangan lama tidak akan berlaku lagi setelah kode baru dibuat."
                confirmLabel="Ya, Buat Ulang"
                variant="primary"
                processing={regenerating}
                onConfirm={handleRegenerateRecoveryCodes}
            />
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Pengaturan Keamanan',
            href: edit(),
        },
    ],
};
