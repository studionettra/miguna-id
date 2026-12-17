import { cn } from '@/lib/utils';

interface BrandLogoProps {
    logoUrl?: string | null;
    siteName?: string | null;
    className?: string;
}

/**
 * Renders custom uploaded brand logo or adaptive light/dark horizontal Miguna logo.
 */
export default function BrandLogo({
    logoUrl,
    siteName = 'Miguna',
    className = 'h-8 w-auto',
}: BrandLogoProps) {
    const label = siteName || 'Miguna';

    if (logoUrl) {
        return (
            <img
                src={logoUrl}
                alt={label}
                className={cn('shrink-0 object-contain', className)}
            />
        );
    }

    return (
        <span className={cn('inline-flex shrink-0 items-center', className)}>
            <img
                src="/asset/miguna-logo/miguna-logo.webp"
                alt={label}
                className="block h-full w-auto object-contain dark:hidden"
            />
            <img
                src="/asset/miguna-logo/miguna-logo-dark.webp"
                alt={label}
                className="hidden h-full w-auto object-contain dark:block"
            />
        </span>
    );
}
