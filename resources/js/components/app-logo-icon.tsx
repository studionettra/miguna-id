import type { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon(
    props: ImgHTMLAttributes<HTMLImageElement>,
) {
    return (
        <img
            {...props}
            src="/asset/miguna-logo/miguna-icon.webp"
            alt="Miguna Logo"
        />
    );
}
