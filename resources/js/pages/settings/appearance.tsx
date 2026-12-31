import { Head } from '@inertiajs/react';
import { Palette } from 'lucide-react';
import AppearanceTabs from '@/components/appearance-tabs';
import member from '@/routes/member';
import { edit as editAppearance } from '@/routes/appearance';

export default function Appearance() {
    return (
        <>
            <Head title="Pengaturan Tampilan" />

            <h1 className="sr-only">Pengaturan Tampilan</h1>

            <section className="border-border bg-card text-card-foreground rounded-2xl border p-5 shadow-2xs sm:p-6">
                <div className="border-border mb-6 flex items-center gap-3 border-b pb-4">
                    <div className="rounded-xl bg-rose-50 p-2 text-[#ED2144] dark:bg-rose-950/40 dark:text-[#F85A89]">
                        <Palette className="size-4" />
                    </div>
                    <div>
                        <h2 className="text-foreground text-base font-semibold">
                            Tema
                        </h2>
                        <p className="text-muted-foreground text-xs">
                            Pilih tampilan terang, gelap, atau ikuti pengaturan
                            perangkat.
                        </p>
                    </div>
                </div>

                <AppearanceTabs />
            </section>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard Member',
            href: member.dashboard(),
        },
        {
            title: 'Pengaturan Tampilan',
            href: editAppearance(),
        },
    ],
};
