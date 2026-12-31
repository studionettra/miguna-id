import { useState, useEffect, useRef } from 'react';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
    targetDate: string | Date;
    variant?: 'compact' | 'banner' | 'card';
    className?: string;
    onExpire?: () => void;
}

interface TimeLeft {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
}

function calculateTimeLeft(target: Date): TimeLeft {
    const difference = target.getTime() - new Date().getTime();

    if (Number.isNaN(difference) || difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
    }

    return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
        isExpired: false,
    };
}

export default function CountdownTimer({
    targetDate,
    variant = 'banner',
    className = '',
    onExpire,
}: CountdownTimerProps) {
    const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
        calculateTimeLeft(new Date(targetDate)),
    );
    const onExpireRef = useRef(onExpire);
    onExpireRef.current = onExpire;

    useEffect(() => {
        const target = new Date(targetDate);
        const initialTime = calculateTimeLeft(target);
        setTimeLeft(initialTime);

        if (initialTime.isExpired) {
            onExpireRef.current?.();
            return;
        }

        const interval = setInterval(() => {
            const nextTime = calculateTimeLeft(target);
            setTimeLeft(nextTime);
            if (nextTime.isExpired) {
                clearInterval(interval);
                onExpireRef.current?.();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [targetDate]);

    if (timeLeft.isExpired) {
        return (
            <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    variant === 'banner' ? 'text-white/90' : 'text-rose-500'
                } ${className}`}
            >
                <Clock className="h-3.5 w-3.5" />
                Promo Berakhir
            </span>
        );
    }

    const pad = (n: number) => String(n).padStart(2, '0');

    if (variant === 'compact') {
        return (
            <div
                className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-500 dark:text-amber-400 ${className}`}
            >
                <Clock className="h-3.5 w-3.5 animate-pulse text-amber-500" />
                {timeLeft.days > 0 && <span>{timeLeft.days} hr : </span>}
                <span>{pad(timeLeft.hours)}</span>
                <span className="animate-pulse">:</span>
                <span>{pad(timeLeft.minutes)}</span>
                <span className="animate-pulse">:</span>
                <span>{pad(timeLeft.seconds)}</span>
            </div>
        );
    }

    if (variant === 'card') {
        return (
            <div className={`flex items-center gap-1.5 ${className}`}>
                {timeLeft.days > 0 && (
                    <div className="flex min-w-[44px] flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 text-white shadow-xs dark:bg-zinc-800">
                        <span className="font-mono text-xs leading-none font-bold">
                            {pad(timeLeft.days)}
                        </span>
                        <span className="mt-0.5 text-[9px] tracking-wider text-zinc-400 uppercase">
                            Hari
                        </span>
                    </div>
                )}
                <div className="flex min-w-[44px] flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 text-white shadow-xs dark:bg-zinc-800">
                    <span className="font-mono text-xs leading-none font-bold">
                        {pad(timeLeft.hours)}
                    </span>
                    <span className="mt-0.5 text-[9px] tracking-wider text-zinc-400 uppercase">
                        Jam
                    </span>
                </div>
                <span className="animate-pulse text-xs font-bold text-zinc-400">
                    :
                </span>
                <div className="flex min-w-[44px] flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 text-white shadow-xs dark:bg-zinc-800">
                    <span className="font-mono text-xs leading-none font-bold">
                        {pad(timeLeft.minutes)}
                    </span>
                    <span className="mt-0.5 text-[9px] tracking-wider text-zinc-400 uppercase">
                        Menit
                    </span>
                </div>
                <span className="animate-pulse text-xs font-bold text-zinc-400">
                    :
                </span>
                <div className="flex min-w-[44px] flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 p-1.5 text-white shadow-xs dark:bg-zinc-800">
                    <span className="font-mono text-xs leading-none font-bold text-amber-400">
                        {pad(timeLeft.seconds)}
                    </span>
                    <span className="mt-0.5 text-[9px] tracking-wider text-zinc-400 uppercase">
                        Detik
                    </span>
                </div>
            </div>
        );
    }

    // Default 'banner' variant
    return (
        <div
            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-bold ${className}`}
        >
            <Clock className="h-3.5 w-3.5 shrink-0 animate-pulse text-amber-300" />
            <span className="mr-0.5 font-sans text-[10px] tracking-wider uppercase opacity-80">
                Sisa:
            </span>
            {timeLeft.days > 0 && (
                <>
                    <span className="rounded bg-black/25 px-1.5 py-0.5 text-white shadow-inner">
                        {pad(timeLeft.days)} hr
                    </span>
                    <span>:</span>
                </>
            )}
            <span className="rounded bg-black/25 px-1.5 py-0.5 text-white shadow-inner">
                {pad(timeLeft.hours)}j
            </span>
            <span className="animate-pulse">:</span>
            <span className="rounded bg-black/25 px-1.5 py-0.5 text-white shadow-inner">
                {pad(timeLeft.minutes)}m
            </span>
            <span className="animate-pulse">:</span>
            <span className="rounded bg-black/35 px-1.5 py-0.5 text-amber-300 shadow-inner">
                {pad(timeLeft.seconds)}d
            </span>
        </div>
    );
}
