import { Form } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function DeleteUser({
    hasPassword = true,
    userEmail = '',
}: {
    hasPassword?: boolean;
    userEmail?: string;
}) {
    const confirmInput = useRef<HTMLInputElement>(null);

    return (
        <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
            <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                    <AlertTriangle className="size-4" />
                </div>
                <div>
                    <h2 className="text-foreground text-base font-semibold">
                        Hapus Akun
                    </h2>
                    <p className="text-muted-foreground text-xs">
                        Hapus akun dan seluruh akses Dashboard Anda.
                    </p>
                </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-rose-200/80 bg-rose-50/70 p-4 sm:flex-row sm:items-center dark:border-rose-900/50 dark:bg-rose-950/25">
                <div className="space-y-0.5 text-rose-700 dark:text-rose-200">
                    <p className="text-sm font-semibold">Peringatan</p>
                    <p className="text-xs leading-relaxed text-rose-600 dark:text-rose-300">
                        Akun dan seluruh akses produk digital akan dihapus
                        permanen.
                    </p>
                </div>

                <Dialog>
                    <DialogTrigger asChild>
                        <Button
                            variant="destructive"
                            data-test="delete-user-button"
                            className="shrink-0 cursor-pointer rounded-xl"
                        >
                            Hapus Akun
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader className="pr-8">
                            <DialogTitle>
                                Yakin ingin menghapus akun Anda?
                            </DialogTitle>
                            <DialogDescription className="break-words">
                                {hasPassword ? (
                                    'Setelah akun dihapus, akses Dashboard Member dan izin Google Drive akan dicabut. Masukkan password Anda untuk konfirmasi.'
                                ) : (
                                    <>
                                        Setelah akun dihapus, akses Dashboard
                                        Member dan izin Google Drive akan
                                        dicabut. Ketik ulang email akun Anda (
                                        <span className="font-mono break-all">
                                            {userEmail}
                                        </span>
                                        ) untuk konfirmasi.
                                    </>
                                )}
                            </DialogDescription>
                        </DialogHeader>

                        <Form
                            {...ProfileController.destroy.form()}
                            options={{
                                preserveScroll: true,
                            }}
                            onError={() => confirmInput.current?.focus()}
                            resetOnSuccess
                            className="space-y-6"
                        >
                            {({ resetAndClearErrors, processing, errors }) => (
                                <>
                                    {hasPassword ? (
                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor="password"
                                                className="sr-only"
                                            >
                                                Password
                                            </Label>

                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                ref={confirmInput}
                                                placeholder="Masukkan password"
                                                autoComplete="current-password"
                                                className="rounded-xl"
                                            />

                                            <InputError
                                                message={errors.password}
                                            />
                                        </div>
                                    ) : (
                                        <div className="grid gap-2">
                                            <Label
                                                htmlFor="confirm_email"
                                                className="sr-only"
                                            >
                                                Konfirmasi Email
                                            </Label>

                                            <Input
                                                id="confirm_email"
                                                type="email"
                                                name="confirm_email"
                                                ref={confirmInput}
                                                placeholder={
                                                    userEmail ||
                                                    'Masukkan email akun Anda'
                                                }
                                                autoComplete="email"
                                                className="rounded-xl"
                                            />

                                            <InputError
                                                message={errors.confirm_email}
                                            />
                                        </div>
                                    )}

                                    <DialogFooter className="gap-2">
                                        <DialogClose asChild>
                                            <Button
                                                variant="secondary"
                                                className="cursor-pointer rounded-xl"
                                                onClick={() =>
                                                    resetAndClearErrors()
                                                }
                                            >
                                                Batal
                                            </Button>
                                        </DialogClose>

                                        <Button
                                            variant="destructive"
                                            disabled={processing}
                                            className="cursor-pointer rounded-xl"
                                            asChild
                                        >
                                            <button
                                                type="submit"
                                                data-test="confirm-delete-user-button"
                                            >
                                                {processing
                                                    ? 'Menghapus...'
                                                    : 'Hapus Akun'}
                                            </button>
                                        </Button>
                                    </DialogFooter>
                                </>
                            )}
                        </Form>
                    </DialogContent>
                </Dialog>
            </div>
        </section>
    );
}
