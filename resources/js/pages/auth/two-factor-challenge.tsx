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
            <Head title="Autentikasi Dua Faktor" />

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
                                        Kode Pemulihan
                                    </Label>
                                    <Input
                                        id="recovery_code"
                                        type="text"
                                        name="recovery_code"
                                        required
                                        autoFocus
                                        autoComplete="off"
                                        placeholder="Masukkan salah satu kode pemulihan"
                                    />
                                    <InputError
                                        message={errors.recovery_code}
                                    />
                                </div>
                            ) : (
                                <div className="grid gap-2">
                                    <Label htmlFor="code">
                                        Kode Autentikator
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
                                        placeholder="Masukkan 6 digit kode dari aplikasi autentikator"
                                    />
                                    <InputError message={errors.code} />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="w-full"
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
                                    ? 'masuk menggunakan kode autentikator'
                                    : 'masuk menggunakan kode pemulihan'}
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

TwoFactorChallenge.layout = {
    title: 'Autentikasi Dua Faktor',
    description:
        'Masukkan kode verifikasi dari aplikasi autentikator atau gunakan kode pemulihan Anda.',
};
