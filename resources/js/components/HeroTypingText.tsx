import { useEffect, useMemo, useState } from 'react';

type Props = {
    phrases: string[];
    enabled: boolean;
    fallback: string;
    className?: string;
};

const PAUSE_AFTER_TYPE_MS = 2400;
const PAUSE_BEFORE_NEXT_MS = 350;
const TYPE_SPEED_MS = 58;
const DELETE_SPEED_MS = 34;

export function HeroTypingText({
    phrases,
    enabled,
    fallback,
    className = '',
}: Props) {
    const phrasesKey = phrases.join('\u0000');

    const cleanPhrases = useMemo(() => {
        const filtered = phrasesKey
            .split('\u0000')
            .map((item) => item.trim())
            .filter((item) => item.length > 0);

        if (filtered.length > 0) {
            return filtered;
        }

        return [fallback.trim() || 'keluarga, UMKM, dan kreator.'];
    }, [phrasesKey, fallback]);

    const firstPhrase = cleanPhrases[0];
    const [phraseIndex, setPhraseIndex] = useState(0);
    const [displayedText, setDisplayedText] = useState(firstPhrase);
    const [phase, setPhase] = useState<'pausing' | 'deleting' | 'typing'>(
        'pausing',
    );
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) {
            return;
        }

        const mediaQuery = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        );
        setPrefersReducedMotion(mediaQuery.matches);

        const handleChange = (event: MediaQueryListEvent) => {
            setPrefersReducedMotion(event.matches);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    useEffect(() => {
        setPhraseIndex(0);
        setDisplayedText(firstPhrase);
        setPhase('pausing');
    }, [firstPhrase, cleanPhrases.length, enabled]);

    const shouldAnimate =
        enabled && cleanPhrases.length > 1 && !prefersReducedMotion;

    useEffect(() => {
        if (!shouldAnimate) {
            return;
        }

        const targetPhrase = cleanPhrases[phraseIndex % cleanPhrases.length];
        let timeoutId: ReturnType<typeof setTimeout>;

        if (phase === 'pausing') {
            timeoutId = setTimeout(() => {
                setPhase('deleting');
            }, PAUSE_AFTER_TYPE_MS);
        } else if (phase === 'deleting') {
            if (displayedText.length > 0) {
                timeoutId = setTimeout(() => {
                    setDisplayedText((prev) => prev.slice(0, -1));
                }, DELETE_SPEED_MS);
            } else {
                timeoutId = setTimeout(() => {
                    setPhraseIndex((prev) => (prev + 1) % cleanPhrases.length);
                    setPhase('typing');
                }, PAUSE_BEFORE_NEXT_MS);
            }
        } else {
            if (displayedText.length < targetPhrase.length) {
                timeoutId = setTimeout(() => {
                    setDisplayedText(
                        targetPhrase.slice(0, displayedText.length + 1),
                    );
                }, TYPE_SPEED_MS);
            } else {
                setPhase('pausing');
            }
        }

        return () => clearTimeout(timeoutId);
    }, [shouldAnimate, cleanPhrases, phraseIndex, displayedText, phase]);

    const visibleText = shouldAnimate ? displayedText : firstPhrase;

    return (
        <span className={`grid ${className}`}>
            {/* Invisible height-lock layer: reserves the tallest phrase height across all breakpoints to prevent CLS */}
            {cleanPhrases.map((phrase, idx) => (
                <span
                    key={idx}
                    aria-hidden="true"
                    className="pointer-events-none invisible col-start-1 row-start-1 select-none"
                >
                    {phrase}
                    <span className="ml-1 inline-block w-[3px]" />
                </span>
            ))}

            {/* Visible animated typing layer */}
            <span className="col-start-1 row-start-1">
                <span className="bg-gradient-to-r from-[#ED2144] to-[#F85A89] bg-clip-text text-transparent">
                    {visibleText}
                </span>
                {shouldAnimate && (
                    <span
                        aria-hidden="true"
                        className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] animate-pulse rounded-full bg-[#ED2144] dark:bg-[#F85A89]"
                    />
                )}
            </span>
        </span>
    );
}
