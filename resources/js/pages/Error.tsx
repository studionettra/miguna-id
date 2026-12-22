import { Head, Link, usePage } from '@inertiajs/react';
import BrandLogo from '@/components/brand-logo';
import {
    AlertCircle,
    ShieldAlert,
    Lock,
    Ghost,
    Clock,
    ServerCrash,
    Network,
    CloudOff,
    TimerOff,
    ArrowLeft,
    Home,
} from 'lucide-react';

interface ErrorProps {
    status: number;
}

export default function ErrorPage({ status }: ErrorProps) {
    const { site_settings } = usePage<{
        site_settings?: {
            site_name?: string | null;
            logo_url?: string | null;
        };
    }>().props;
    const siteName = site_settings?.site_name || 'Miguna';

    const getErrorContent = (code: number) => {
        switch (code) {
            case 400:
                return {
                    title: 'Permintaan Tidak Valid',
                    description:
                        'Sistem tidak dapat memproses permintaan Anda karena format yang salah atau data yang tidak sesuai.',
                    icon: AlertCircle,
                    color: 'text-amber-500',
                    bg: 'bg-amber-500/10',
                };
            case 401:
                return {
                    title: 'Akses Ditolak',
                    description:
                        'Anda harus masuk terlebih dahulu untuk mengakses halaman ini.',
                    icon: ShieldAlert,
                    color: 'text-rose-500',
                    bg: 'bg-rose-500/10',
                };
            case 403:
                return {
                    title: 'Akses Terlarang',
                    description:
                        'Anda tidak memiliki izin yang cukup untuk melihat halaman ini atau melakukan tindakan tersebut.',
                    icon: Lock,
                    color: 'text-rose-500',
                    bg: 'bg-rose-500/10',
                };
            case 404:
                return {
                    title: 'Halaman Tidak Ditemukan',
                    description:
                        'Halaman yang Anda cari tidak tersedia atau telah dipindahkan.',
                    icon: Ghost,
                    color: 'text-zinc-500 dark:text-[#a1ae9e]',
                    bg: 'bg-zinc-100 dark:bg-[#1e281d]',
                };
            case 408:
                return {
                    title: 'Waktu Habis',
                    description:
                        'Permintaan membutuhkan waktu terlalu lama untuk diselesaikan. Silakan coba beberapa saat lagi.',
                    icon: Clock,
                    color: 'text-amber-500',
                    bg: 'bg-amber-500/10',
                };
            case 500:
                return {
                    title: 'Kesalahan Server Terjadi',
                    description:
                        'Terjadi kesalahan pada server. Silakan muat ulang halaman atau coba kembali beberapa saat lagi.',
                    icon: ServerCrash,
                    color: 'text-rose-500',
                    bg: 'bg-rose-500/10',
                };
            case 502:
                return {
                    title: 'Gangguan Koneksi Sementara',
                    description:
                        'Koneksi ke layanan sedang mengalami gangguan sementara. Silakan muat ulang halaman atau coba beberapa saat lagi.',
                    icon: Network,
                    color: 'text-indigo-500',
                    bg: 'bg-indigo-500/10',
                };
            case 503:
                return {
                    title: 'Layanan Sedang Perbaikan',
                    description:
                        'Sistem sedang dalam pemeliharaan atau mengalami lonjakan trafik. Silakan coba kembali beberapa saat lagi.',
                    icon: CloudOff,
                    color: 'text-indigo-500',
                    bg: 'bg-indigo-500/10',
                };
            case 504:
                return {
                    title: 'Batas Waktu Koneksi Habis',
                    description:
                        'Server tidak dapat terhubung ke layanan yang diperlukan tepat waktu.',
                    icon: TimerOff,
                    color: 'text-amber-500',
                    bg: 'bg-amber-500/10',
                };
            default:
                return {
                    title: 'Terjadi Kesalahan',
                    description:
                        'Maaf, terjadi kesalahan yang tidak terduga pada sistem kami.',
                    icon: AlertCircle,
                    color: 'text-zinc-500 dark:text-[#a1ae9e]',
                    bg: 'bg-zinc-100 dark:bg-[#1e281d]',
                };
        }
    };

    const content = getErrorContent(status);
    const Icon = content.icon;

    return (
        <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-zinc-50 selection:bg-[#ED2144] selection:text-white dark:bg-gradient-to-br dark:from-[#081007] dark:via-[#141c13] dark:to-[#1e281d]">
            <Head title={`${content.title} - ${status}`} />

            {/* Background Decorations */}
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                <div className="absolute -top-[20%] -left-[10%] h-[50%] w-[50%] rounded-full bg-[#ED2144]/10 blur-[120px]" />
                <div className="absolute top-[40%] -right-[10%] h-[60%] w-[40%] rounded-full bg-[#F85A89]/10 blur-[120px]" />
            </div>

            <main className="z-10 flex flex-1 flex-col items-center justify-center p-6">
                {/* Brand Logo */}
                <Link
                    href="/"
                    className="mb-8 block transition-transform hover:scale-105"
                >
                    <BrandLogo
                        logoUrl={site_settings?.logo_url}
                        siteName={siteName}
                        className="h-9 w-auto opacity-90 transition-opacity hover:opacity-100"
                    />
                </Link>

                {/* Glassmorphism Card */}
                <div className="group relative w-full max-w-md overflow-hidden rounded-3xl border border-zinc-200/50 bg-white/70 p-8 text-center shadow-2xl shadow-zinc-200/50 backdrop-blur-xl sm:p-12 dark:border-white/10 dark:bg-[#141c13]/75 dark:shadow-black/50">
                    {/* Status Code Watermark */}
                    <div className="pointer-events-none absolute -top-8 -right-8 z-0 transform text-[120px] font-extrabold text-zinc-100 opacity-50 transition-transform duration-500 select-none group-hover:scale-105 dark:text-[#1e281d]">
                        {status}
                    </div>

                    <div className="relative z-10 flex flex-col items-center">
                        <div
                            className={`rounded-2xl p-4 ${content.bg} mb-6 ring-1 ring-zinc-900/5 ring-inset dark:ring-white/5`}
                        >
                            <Icon
                                className={`h-10 w-10 ${content.color}`}
                                strokeWidth={1.5}
                            />
                        </div>

                        <h1 className="mb-3 text-2xl font-bold tracking-tight text-zinc-900 dark:text-[#f4f7f3]">
                            {content.title}
                        </h1>

                        <p className="mb-8 leading-relaxed text-zinc-600 dark:text-[#a1ae9e]">
                            {content.description}
                        </p>

                        <div className="flex w-full flex-col items-center gap-4 sm:flex-row">
                            <button
                                onClick={() => window.history.back()}
                                className="inline-flex w-full items-center justify-center rounded-full border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 focus:ring-2 focus:ring-zinc-950 focus:outline-none dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425] dark:focus:ring-zinc-300"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Kembali
                            </button>
                            <Link
                                href="/"
                                className="inline-flex w-full items-center justify-center rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 focus:ring-2 focus:ring-zinc-950 focus:outline-none dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus:ring-zinc-300"
                            >
                                <Home className="mr-2 h-4 w-4" />
                                Beranda
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Minimal Footer */}
                <p className="mt-12 text-sm font-medium tracking-wide text-zinc-500 dark:text-[#a1ae9e]">
                    {status} · {siteName}
                </p>
            </main>
        </div>
    );
}
