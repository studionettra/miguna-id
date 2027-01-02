import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() =>
                updateAppearance(
                    resolvedAppearance === 'dark' ? 'light' : 'dark',
                )
            }
            className="border-border/60 size-9 rounded-lg border bg-white text-zinc-600 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-white/10 dark:bg-[#141c13] dark:text-[#a1ae9e] dark:hover:bg-[#1e281d] dark:hover:text-[#f4f7f3]"
            title={`Ganti ke mode ${resolvedAppearance === 'dark' ? 'terang' : 'gelap'}`}
        >
            <Sun className="hidden size-4 dark:block" />
            <Moon className="block size-4 dark:hidden" />
            <span className="sr-only">Ubah mode tampilan</span>
        </Button>
    );
}
