import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const [showRecoveryInput, setShowRecoveryInput] = useState(false);

    return (
        <>
            <Head title="Verifikasi Dua Langkah" />

            <Form
                {...store.form()}
                resetOnError
                className="flex flex-col gap-6"
            >
                {({ processing, errors, clearErrors }) => (
                    <>
                        <div className="space-y-4">
                            {showRecoveryInput ? (
                                <div className="grid gap-2">
                                    <Label htmlFor="recovery_code">
                                        Kode Cadangan
                                    </Label>
                                    <Input
                                        id="recovery_code"
                                        type="text"
                                        name="recovery_code"
                                        required
                                        autoFocus
                                        autoComplete="off"
                                        placeholder="Masukkan salah satu Kode Cadangan"
                                    />
                                    <InputError
                                        message={errors.recovery_code}
                                    />
                                </div>
                            ) : (
                                <div className="grid gap-2">
                                    <Label htmlFor="code">
                                        Kode Verifikasi
                                    </Label>
                                    <Input
                                        id="code"
                                        type="text"
                                        inputMode="numeric"
                                        name="code"
                                        required
                                        autoFocus
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        placeholder="6 digit dari Google Authenticator"
                                    />
                                    <InputError message={errors.code} />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="w-full rounded-full py-6 text-base"
                                disabled={processing}
                            >
                                {processing && <Spinner />}
                                Verifikasi & Masuk
                            </Button>
                        </div>

                        <div className="text-muted-foreground text-center text-sm">
                            <span>Atau Anda dapat </span>
                            <button
                                type="button"
                                className="text-foreground hover:text-foreground/80 cursor-pointer font-medium underline underline-offset-4"
                                onClick={() => {
                                    clearErrors();
                                    setShowRecoveryInput((prev) => !prev);
                                }}
                            >
                                {showRecoveryInput
                                    ? 'gunakan Kode Verifikasi'
                                    : 'gunakan Kode Cadangan'}
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

TwoFactorChallenge.layout = {
    title: 'Verifikasi Dua Langkah',
    description:
        'Masukkan Kode Verifikasi dari aplikasi autentikator (seperti Google Authenticator) atau gunakan Kode Cadangan.',
};
