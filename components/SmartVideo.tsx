"use client";

import { useEffect, useRef, useState } from "react";

type SmartVideoProps = {
    src: string;
    caption?: string;
    viewsLabel?: string;
    onClick?: () => void;
    aspectRatio?: string;
};

function derivePoster(src: string): string | undefined {
    if (!src.endsWith(".mp4")) return undefined;

    if (src.startsWith("/videos/")) {
        const parts = src.split("/");
        const file = parts.pop();
        const basePath = parts.join("/");
        if (!file) return undefined;
        return `${basePath}/posters/${file.replace(".mp4", ".jpg")}`;
    }

    if (src.startsWith("/creative-management/")) {
        const parts = src.split("/");
        const file = parts.pop();
        const basePath = parts.join("/");
        if (!file) return undefined;
        return `${basePath}/posters/${file.replace(".mp4", ".jpg")}`;
    }

    return undefined;
}

export function SmartVideo({
    src,
    caption,
    viewsLabel,
    onClick,
    aspectRatio = "9/16",
}: SmartVideoProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isInView, setIsInView] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const poster = derivePoster(src);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.disconnect();
                }
            },
            { rootMargin: "200px" }
        );

        if (videoRef.current) observer.observe(videoRef.current);
        return () => observer.disconnect();
    }, [src]);

    useEffect(() => {
        if (!isInView) return;
        const v = videoRef.current;
        if (!v) return;

        const tryPlay = () => {
            v.muted = true;
            v.play().catch(() => { });
        };

        if (v.readyState >= 1) {
            setIsLoading(false);
            tryPlay();
        } else {
            v.addEventListener(
                "loadedmetadata",
                () => {
                    setIsLoading(false);
                    tryPlay();
                },
                { once: true }
            );
        }
    }, [isInView]);

    const handleMouseEnter = () => {
        const v = videoRef.current;
        if (!v) return;
        v.muted = false;
    };

    const handleMouseLeave = () => {
        const v = videoRef.current;
        if (!v) return;
        v.muted = true;
    };

    return (
        <div className="h-full">
            <div
                className="relative h-full overflow-hidden rounded-xl cursor-zoom-in bg-white/5"
                style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.25)" }}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onClick={onClick}
            >
                <video
                    ref={videoRef}
                    src={isInView ? src : undefined}
                    poster={poster}
                    muted
                    loop
                    playsInline
                    preload={isInView ? "metadata" : "none"}
                    className="w-full block transition-opacity duration-500"
                    style={{
                        aspectRatio,
                        objectFit: "cover",
                        opacity: isLoading ? 0.2 : 1,
                    }}
                />
                {isLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                        <div
                            className="w-9 h-9 rounded-full border-2 border-white/35 border-t-white/90 animate-spin"
                            aria-hidden="true"
                        />
                        <span className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                            Loading video…
                        </span>
                    </div>
                )}
                {viewsLabel && (
                    <div
                        className="absolute top-4 right-4 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider"
                        style={{
                            background: "rgba(0,0,0,0.5)",
                            backdropFilter: "blur(8px)",
                            color: "white",
                        }}
                    >
                        {viewsLabel}
                    </div>
                )}
            </div>
            {caption && (
                <p className="mt-2 text-[11px] md:text-xs text-white/60 leading-snug">
                    {caption}
                </p>
            )}
        </div>
    );
}

