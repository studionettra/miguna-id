import { useState } from 'react';
import { CheckCircle2, Link as LinkIcon } from 'lucide-react';
import { pushDataLayerEvent } from '@/lib/analytics';

type ShareContentType = 'product' | 'article';

type Props = {
    title: string;
    url: string;
    includeThreads?: boolean;
    contentType?: ShareContentType;
    contentSlug?: string;
};

const UTM_PARAMS_TO_STRIP = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
];

function buildTrackedShareUrl(
    baseUrl: string,
    platform: string,
    contentType?: ShareContentType,
    contentSlug?: string,
): string {
    if (!baseUrl) {
        return '';
    }

    try {
        const parsed = new URL(
            baseUrl,
            typeof window !== 'undefined'
                ? window.location.origin
                : 'https://miguna.id',
        );

        UTM_PARAMS_TO_STRIP.forEach((param) =>
            parsed.searchParams.delete(param),
        );

        if (contentType) {
            parsed.searchParams.set('utm_source', platform);
            parsed.searchParams.set(
                'utm_medium',
                contentType === 'article' ? 'article_share' : 'product_share',
            );
            if (contentSlug) {
                parsed.searchParams.set('utm_campaign', contentSlug);
            }
        }

        return parsed.toString();
    } catch {
        return baseUrl;
    }
}

export function SocialShareButtons({
    title,
    url,
    includeThreads = true,
    contentType,
    contentSlug,
}: Props) {
    const [copied, setCopied] = useState(false);

    const encodedTitle = encodeURIComponent(title);

    const urlFor = (platform: string) =>
        buildTrackedShareUrl(url, platform, contentType, contentSlug);

    const waUrl = urlFor('whatsapp');
    const tgUrl = urlFor('telegram');
    const fbUrl = urlFor('facebook');
    const xUrl = urlFor('x');
    const threadsUrl = urlFor('threads');
    const copyUrl = urlFor('copy_link');

    const shareLinks = {
        whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${waUrl}`)}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(tgUrl)}&text=${encodedTitle}`,
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fbUrl)}`,
        x: `https://twitter.com/intent/tweet?url=${encodeURIComponent(xUrl)}&text=${encodedTitle}`,
        threads: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${title} ${threadsUrl}`)}`,
    };

    const recordShareClick = (method: string) => {
        pushDataLayerEvent({
            event: 'share',
            method,
            content_type: contentType ?? 'product',
            item_id: contentSlug ?? '',
        });
    };

    const handleCopy = () => {
        if (typeof window === 'undefined') {
            return;
        }

        recordShareClick('copy_link');

        if (navigator.clipboard?.writeText) {
            navigator.clipboard
                .writeText(copyUrl)
                .then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                })
                .catch(() => {});
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {/* WhatsApp */}
            <a
                href={shareLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordShareClick('whatsapp')}
                aria-label="Bagikan ke WhatsApp"
                title="Bagikan ke WhatsApp"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]/12 text-[#1da851] transition-colors hover:bg-[#25D366]/20 active:scale-95 sm:h-9 sm:w-9 dark:bg-[#25D366]/15 dark:text-[#25D366] dark:hover:bg-[#25D366]/25"
            >
                <svg
                    className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                </svg>
            </a>

            {/* Telegram */}
            <a
                href={shareLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordShareClick('telegram')}
                aria-label="Bagikan ke Telegram"
                title="Bagikan ke Telegram"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#229ED9]/12 text-[#1b86ba] transition-colors hover:bg-[#229ED9]/20 active:scale-95 sm:h-9 sm:w-9 dark:bg-[#229ED9]/15 dark:text-[#3bb3eb] dark:hover:bg-[#229ED9]/25"
            >
                <svg
                    className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M21.944 4.112a1.25 1.25 0 0 0-1.346-.2L2.46 11.127a1.15 1.15 0 0 0 .08 2.164l4.52 1.466 1.75 5.425a.9.9 0 0 0 1.474.382l2.532-2.362 4.692 3.44a1.25 1.25 0 0 0 1.964-.748l2.747-15.46a1.25 1.25 0 0 0-.275-1.322zM9.847 14.375l-.69 3.68-1.18-3.658 10.22-7.018-8.35 6.996z" />
                </svg>
            </a>

            {/* Facebook */}
            <a
                href={shareLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordShareClick('facebook')}
                aria-label="Bagikan ke Facebook"
                title="Bagikan ke Facebook"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1877F2]/12 text-[#1877F2] transition-colors hover:bg-[#1877F2]/20 active:scale-95 sm:h-9 sm:w-9 dark:bg-[#1877F2]/15 dark:text-[#5c9eff] dark:hover:bg-[#1877F2]/25"
            >
                <svg
                    className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
            </a>

            {/* X */}
            <a
                href={shareLinks.x}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordShareClick('x')}
                aria-label="Bagikan ke X"
                title="Bagikan ke X"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900/10 text-zinc-900 transition-colors hover:bg-zinc-900/20 active:scale-95 sm:h-9 sm:w-9 dark:bg-white/10 dark:text-[#f4f7f3] dark:hover:bg-white/20"
            >
                <svg
                    className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
            </a>

            {/* Threads */}
            {includeThreads && (
                <a
                    href={shareLinks.threads}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordShareClick('threads')}
                    aria-label="Bagikan ke Threads"
                    title="Bagikan ke Threads"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900/10 text-zinc-900 transition-colors hover:bg-zinc-900/20 active:scale-95 sm:h-9 sm:w-9 dark:bg-white/10 dark:text-[#f4f7f3] dark:hover:bg-white/20"
                >
                    <svg
                        className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
                    </svg>
                </a>
            )}

            {/* Copy Link */}
            <button
                type="button"
                onClick={handleCopy}
                aria-label="Salin link"
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors active:scale-95 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                    copied
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/15 dark:bg-[#1e281d] dark:text-[#dce6d4] dark:hover:bg-[#273425]'
                }`}
            >
                {copied ? (
                    <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 sm:h-3.5 sm:w-3.5 dark:text-emerald-400" />
                        <span>Tersalin</span>
                    </>
                ) : (
                    <>
                        <LinkIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        <span>Salin Link</span>
                    </>
                )}
            </button>
        </div>
    );
}
