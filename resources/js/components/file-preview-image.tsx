import { useEffect, useState } from 'react';

export function FilePreviewImage({
    file,
    alt,
    className,
}: {
    file: File;
    alt: string;
    className?: string;
}) {
    const [objectUrl, setObjectUrl] = useState<string>('');

    useEffect(() => {
        const nextUrl = URL.createObjectURL(file);
        setObjectUrl(nextUrl);

        return () => {
            URL.revokeObjectURL(nextUrl);
        };
    }, [file]);

    if (!objectUrl) {
        return null;
    }

    return <img src={objectUrl} alt={alt} className={className} />;
}
