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
                className={cn('object-contain', className)}
            />
        );
    }

    return (
        <>
            <img
                src="/asset/miguna-logo/miguna-logo.webp"
                alt={label}
                className={cn('block dark:hidden object-contain', className)}
            />
            <img
                src="/asset/miguna-logo/miguna-logo-dark.webp"
                alt={label}
                className={cn('hidden dark:block object-contain', className)}
            />
        </>
    );
}
