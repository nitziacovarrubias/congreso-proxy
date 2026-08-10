/* eslint-disable react-refresh/only-export-components */
export type CountdownValue = {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

export const getCountdown = (eventDate: Date): CountdownValue => {
    const now = Date.now();
    const diff = Math.max(0, eventDate.getTime() - now);

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds };
};

type Props = {
    variant: "board" | "mobile";
    countdown: CountdownValue;
    title?: string;
    ctaHref?: string;
    ctaLabel?: string;
};

const Countdown = ({ variant, countdown, title, ctaHref, ctaLabel }: Props) => {
    if (variant === "mobile") {
        return (
            <>
                {title && <div className="mc-title">{title}</div>}

                <div className="mc-row">
                    <div className="mc-item">
                        <div className="mc-num">{countdown.days}</div>
                        <div className="mc-label">días</div>
                    </div>

                    <span className="mc-sep">:</span>

                    <div className="mc-item">
                        <div className="mc-num">{pad2(countdown.hours)}</div>
                        <div className="mc-label">horas</div>
                    </div>

                    <span className="mc-sep">:</span>

                    <div className="mc-item">
                        <div className="mc-num">{pad2(countdown.minutes)}</div>
                        <div className="mc-label">minutos</div>
                    </div>

                    <span className="mc-sep">:</span>

                    <div className="mc-item">
                        <div className="mc-num">{pad2(countdown.seconds)}</div>
                        <div className="mc-label">segundos</div>
                    </div>
                </div>

                {ctaHref && ctaLabel && (
                    <a className="mc-cta" href={ctaHref}>
                        {ctaLabel}
                    </a>
                )}
            </>
        );
    }

    // board (letrero)
    return (
        <>
            {title && <div className="board-eyebrow">{title}</div>}

            <div className="countdown">
                <div className="cd-item">
                    <div className="cd-num">{countdown.days}</div>
                    <div className="cd-label">días</div>
                </div>

                <span className="cd-sep">:</span>

                <div className="cd-item">
                    <div className="cd-num">{pad2(countdown.hours)}</div>
                    <div className="cd-label">horas</div>
                </div>

                <span className="cd-sep">:</span>

                <div className="cd-item">
                    <div className="cd-num">{pad2(countdown.minutes)}</div>
                    <div className="cd-label">minutos</div>
                </div>

                <span className="cd-sep">:</span>

                <div className="cd-item">
                    <div className="cd-num">{pad2(countdown.seconds)}</div>
                    <div className="cd-label">segundos</div>
                </div>
            </div>

            {ctaHref && ctaLabel && (
                <a className="board-cta" href={ctaHref}>
                    {ctaLabel}
                </a>
            )}
        </>
    );
};

export default Countdown;