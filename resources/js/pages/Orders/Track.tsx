import { FormEvent, useRef } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { ArrowLeft, Mail, Search, ShieldCheck } from 'lucide-react';
import GuestLayout from '@/layouts/GuestLayout';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function TrackOrder() {
    const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
    const { data, setData, post, processing, errors, reset } = useForm({
        order_number: '',
        email: '',
        'cf-turnstile-response': '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/track-order', {
            preserveScroll: true,
            onSuccess: () => {
                reset('order_number', 'cf-turnstile-response');
                turnstileRef.current?.reset();
            },
            onError: () => {
                setData('cf-turnstile-response', '');
                turnstileRef.current?.reset();
            },
        });
    };

    return (
        <GuestLayout>
            <Head title="Lacak Pesanan" />

            <div className="mx-auto max-w-2xl px-4 pt-10 pb-16 sm:px-6 md:pt-14 md:pb-20">
                <div className="mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center text-sm font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Kembali ke Beranda
                    </Link>
                </div>

                <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#141c13]">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-2xl bg-rose-50 p-3 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                            <Search className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                                Lacak Pesanan
                            </h1>
                            <p className="mt-1 text-sm text-zinc-500 dark:text-[#a1ae9e]">
                                Kehilangan link akses produk atau invoice PDF?
                                Masukkan nomor pesanan dan email pembelian Anda.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid gap-2">
                            <Label htmlFor="order_number">
                                Nomor Pesanan *
                            </Label>
                            <Input
                                id="order_number"
                                value={data.order_number}
                                onChange={(e) =>
                                    setData(
                                        'order_number',
                                        e.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="Contoh: ORD-65F1A2B3C4"
                                className="font-mono uppercase"
                                required
                            />
                            <InputError message={errors.order_number} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="email">
                                Email Saat Pembelian *
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                placeholder="budi@gmail.com"
                                required
                            />
                            <InputError message={errors.email} />
                        </div>

                        {Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY) && (
                            <div className="flex w-full flex-col items-center overflow-hidden rounded-xl pt-1">
                                <Turnstile
                                    ref={turnstileRef}
                                    siteKey={
                                        import.meta.env
                                            .VITE_TURNSTILE_SITE_KEY || ''
                                    }
                                    options={{ size: 'flexible' }}
                                    className="w-full"
                                    onSuccess={(token) =>
                                        setData('cf-turnstile-response', token)
                                    }
                                    onExpire={() =>
                                        setData('cf-turnstile-response', '')
                                    }
                                    onError={() =>
                                        setData('cf-turnstile-response', '')
                                    }
                                />
                                <InputError
                                    message={errors['cf-turnstile-response']}
                                    className="mt-2"
                                />
                            </div>
                        )}

                        <Button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-full bg-[#ED2144] py-6 text-sm font-semibold text-white hover:bg-[#d4193b]"
                        >
                            <Mail className="mr-2 h-4 w-4" />
                            {processing
                                ? 'Memproses...'
                                : 'Kirim Link Akses ke Email'}
                        </Button>
                    </form>

                    <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-zinc-200/70 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600 dark:border-white/10 dark:bg-[#1e281d] dark:text-[#a1ae9e]">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <p>
                            Demi keamanan, link akses produk hanya dikirimkan ke
                            alamat email yang terdaftar pada pesanan. Jika Anda
                            membuat akun dengan email yang sama dan
                            memverifikasinya, semua riwayat pesanan otomatis
                            tersimpan permanen di Dashboard Member.
                        </p>
                    </div>
                </div>
            </div>
        </GuestLayout>
    );
}
