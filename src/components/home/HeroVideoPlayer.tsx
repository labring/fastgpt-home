'use client';

import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeLocale } from '@/lib/locales';

interface HeroVideoPlayerProps {
  src: string;
  poster: string;
  title: string;
  locale: string;
}

type FullscreenVideoElement = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
};

const CONTROL_LABELS = {
  zh: {
    play: '播放视频',
    pause: '暂停视频',
    unmute: '开启声音',
    mute: '静音',
    fullscreen: '全屏观看',
    soundOnShort: '开启声音'
  },
  'zh-hant': {
    play: '播放影片',
    pause: '暫停影片',
    unmute: '開啟聲音',
    mute: '靜音',
    fullscreen: '全螢幕觀看',
    soundOnShort: '開啟聲音'
  }
} as const;

export default function HeroVideoPlayer({ src, poster, title, locale }: HeroVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<FullscreenVideoElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const userPausedRef = useRef(false);
  const pausedByScrollRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const normalizedLocale = normalizeLocale(locale);
  const labels = normalizedLocale === 'zh-hant' ? CONTROL_LABELS['zh-hant'] : CONTROL_LABELS.zh;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Ensure DOM muted flags stay aligned after React hydration so browsers allow autoplay.
    video.defaultMuted = true;
    video.muted = true;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      userPausedRef.current = true;
      video.pause();
      queueMicrotask(() => setIsPlaying(false));
      return;
    }

    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, [src]);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video || typeof IntersectionObserver === 'undefined') return;

    // Pause playback while scrolled completely off-screen to avoid unnecessary decoding work.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          if (!video.paused) {
            pausedByScrollRef.current = true;
            video.pause();
          }
        } else if (pausedByScrollRef.current && !userPausedRef.current) {
          pausedByScrollRef.current = false;
          const playPromise = video.play();
          if (playPromise) {
            playPromise.catch(() => {});
          }
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const video = videoRef.current;
      const container = containerRef.current;
      const activeElement = document.fullscreenElement;
      setIsFullscreen(
        Boolean(activeElement && (activeElement === video || activeElement === container))
      );
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      userPausedRef.current = false;
      pausedByScrollRef.current = false;
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => {});
      }
    } else {
      userPausedRef.current = true;
      pausedByScrollRef.current = false;
      video.pause();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);

    // If the visitor enables sound while paused, start playing immediately.
    if (!nextMuted && video.paused) {
      userPausedRef.current = false;
      pausedByScrollRef.current = false;
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => {});
      }
    }
  }, []);

  const handleFullscreen = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }

    if (typeof video.requestFullscreen === 'function') {
      video.requestFullscreen().catch(() => {});
    } else if (typeof video.webkitEnterFullscreen === 'function') {
      video.webkitEnterFullscreen();
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    const progressBar = progressBarRef.current;
    if (!video || !progressBar || !Number.isFinite(video.duration) || video.duration <= 0) return;

    const ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
    progressBar.style.transform = `scaleX(${ratio})`;
  }, []);

  return (
    <div
      ref={containerRef}
      className="group relative w-full aspect-video overflow-hidden rounded-[12px] md:rounded-[20px] bg-[#f8fafc] border border-slate-200/90 shadow-[0_24px_70px_-24px_rgba(15,23,42,0.18),0_2px_10px_-2px_rgba(15,23,42,0.06)]"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        controls={isFullscreen}
        preload="metadata"
        disableRemotePlayback
        aria-label={title}
        onClick={handleTogglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
        onTimeUpdate={handleTimeUpdate}
        className="block h-full w-full cursor-pointer object-cover"
      />

      {!isPlaying && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={labels.play}
          className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/10 transition-colors hover:bg-slate-950/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          <span className="inline-flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-md border border-white/20 shadow-lg transition-transform duration-200 hover:scale-105">
            <Play size={22} className="translate-x-[1px] fill-current" />
          </span>
        </button>
      )}

      <div
        className="absolute bottom-3 right-3 md:bottom-4 md:right-4 z-20 inline-flex items-center gap-1 rounded-full bg-slate-950/65 p-1 text-white backdrop-blur-md border border-white/15 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.45)] opacity-90 transition-opacity duration-200 group-hover:opacity-100"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? labels.pause : labels.play}
          aria-pressed={!isPlaying}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} className="translate-x-[0.5px]" />}
        </button>

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? labels.unmute : labels.mute}
          aria-pressed={!isMuted}
          className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
            isMuted ? 'px-2.5 sm:px-3' : 'w-8'
          }`}
        >
          {isMuted ? (
            <>
              <VolumeX size={15} />
              <span className="hidden sm:inline text-[12px] font-medium leading-none tracking-[0.01em]">
                {labels.soundOnShort}
              </span>
            </>
          ) : (
            <Volume2 size={15} />
          )}
        </button>

        <button
          type="button"
          onClick={handleFullscreen}
          aria-label={labels.fullscreen}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <Maximize2 size={14} />
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] bg-slate-900/10"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-primary/80 transition-transform duration-150 ease-linear"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
    </div>
  );
}
