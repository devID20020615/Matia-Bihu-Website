import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ARTISTS,
  IMAGES,
  Language,
  NEXT_BOHAG_ISO,
  UI_COPY,
  toAssameseDigits,
} from '../data/festivalData';
import { KopouPetalsCanvas } from './AssameseAnimations';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  arrived: boolean;
}

function getCountdown(): CountdownParts {
  const diff = new Date(NEXT_BOHAG_ISO).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, arrived: true };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return { days, hours, minutes, arrived: false };
}

export function HeroStage({ lang }: { lang: Language }) {
  const heroRef = useRef<HTMLElement>(null);
  const spotStateRef = useRef({
    x: 0,
    y: 0,
    idleSince: 0,
    initialized: false,
  });
  const prefersReduced = useReducedMotion();
  const [countdown, setCountdown] = useState<CountdownParts>(getCountdown);
  const [imgFailed, setImgFailed] = useState(false);

  // Live countdown ticker every 30s
  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // 1-to-1 cursor-synced golden stage spotlight + smooth idle drift
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;

    const applySpot = (x: number, y: number) => {
      spotStateRef.current.x = x;
      spotStateRef.current.y = y;
      el.style.setProperty('--mx', `${x.toFixed(1)}px`);
      el.style.setProperty('--my', `${y.toFixed(1)}px`);
    };

    const rectInit = el.getBoundingClientRect();
    applySpot(rectInit.width * 0.5, rectInit.height * 0.44);
    spotStateRef.current.initialized = true;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      // Sync whenever cursor is vertically within the hero stage
      if (e.clientY >= rect.top - 40 && e.clientY <= rect.bottom + 40) {
        applySpot(e.clientX - rect.left, e.clientY - rect.top);
        spotStateRef.current.idleSince = performance.now();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let frameId = 0;
    if (!prefersReduced) {
      const tick = (t: number) => {
        if (t - spotStateRef.current.idleSince > 3200) {
          const rect = el.getBoundingClientRect();
          const targetX = rect.width * (0.5 + 0.28 * Math.sin(t / 2800));
          const targetY = rect.height * (0.44 + 0.1 * Math.cos(t / 2000));
          const nextX = spotStateRef.current.x + (targetX - spotStateRef.current.x) * 0.04;
          const nextY = spotStateRef.current.y + (targetY - spotStateRef.current.y) * 0.04;
          applySpot(nextX, nextY);
        }
        frameId = requestAnimationFrame(tick);
      };
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [prefersReduced]);

  const fmt = (n: number) => (lang === 'as' ? toAssameseDigits(n) : String(n));

  return (
    <header
      id="hero"
      ref={heroRef}
      className="relative min-h-[100svh] w-full bg-[#110807] text-[#efe5ce] overflow-hidden flex flex-col justify-end"
    >
      {/* Inline SVG exterior-only silhouette filter: eliminates internal intersecting glyph strokes */}
      <svg
        aria-hidden="true"
        className="absolute w-0 h-0 pointer-events-none"
        focusable="false"
      >
        <defs>
          <filter
            id="bihu-clean-outline"
            x="-6%"
            y="-6%"
            width="112%"
            height="112%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology
              in="SourceAlpha"
              operator="dilate"
              radius="1.15"
              result="dilated"
            />
            <feComposite
              in="dilated"
              in2="SourceAlpha"
              operator="out"
              result="ring"
            />
            <feFlood floodColor="#d3a347" floodOpacity="0.58" result="gold" />
            <feComposite in="gold" in2="ring" operator="in" />
          </filter>
        </defs>
      </svg>

      {/* Generated Night Stage Photography */}
      {!imgFailed && (
        <img
          src={IMAGES.heroStage}
          alt="Matia Anchalik Rongali Bihu evening stage illuminated with warm golden spotlights, woven gamosa arches, and Bihu performers"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-[1.01]"
        />
      )}

      {/* Measured contrast & interactive stage spotlight scrim (same inset-0 box as mask) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle clamp(200px, 34vw, 520px) at var(--mx, 50%) var(--my, 44%), rgba(211, 163, 71, 0.30) 0%, rgba(185, 138, 46, 0.12) 38%, transparent 72%), linear-gradient(180deg, rgba(17, 8, 7, 0.52) 0%, rgba(17, 8, 7, 0.24) 45%, rgba(17, 8, 7, 0.92) 92%, #110807 100%)',
        }}
      />

      {/* Drifting Kopou Phul (Foxtail Orchid) petals */}
      <KopouPetalsCanvas density="hero" />

      {/* Sculptural Assamese 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী' — Clean Exterior Outline */}
      <div className="absolute inset-0 grid place-items-center pb-[8vh] px-[5vw] pointer-events-none select-none z-[3]">
        <h1
          aria-label="Matia Anchalik Rongali Bihu Sanmilani — মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী"
          className="bihu-glyph-outline text-center leading-[1.28] py-6"
          style={{
            fontFamily: '"Noto Serif Bengali", serif',
            fontWeight: 600,
            fontSize: 'clamp(36px, 7.4vw, 118px)',
          }}
        >
          <span className="block">মাটিয়া আঞ্চলিক</span>
          <span className="block">ৰঙালী বিহু সন্মিলনী</span>
        </h1>
      </div>

      {/* Illuminated Golden Layer — Mask applied on full inset-0 box for exact 1:1 cursor sync */}
      <div
        aria-hidden="true"
        className="bihu-spotlight-mask absolute inset-0 grid place-items-center pb-[8vh] px-[5vw] pointer-events-none select-none z-[3]"
      >
        <div
          className="text-center leading-[1.28] py-6 text-[#e0b356]"
          style={{
            fontFamily: '"Noto Serif Bengali", serif',
            fontWeight: 600,
            fontSize: 'clamp(36px, 7.4vw, 118px)',
            filter: 'drop-shadow(0 0 24px rgba(211, 163, 71, 0.45))',
          }}
        >
          <span className="block">মাটিয়া আঞ্চলিক</span>
          <span className="block">ৰঙালী বিহু সন্মিলনী</span>
        </div>
      </div>

      {/* Minimalist Lower Hero Metadata Row */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-[4vw] pb-[44px] pt-24 flex items-end justify-end">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-right text-[#efe5ce]/85 space-y-1.5"
        >
          <p className="font-kicker text-[#efe5ce]">{UI_COPY.hero.location[lang]}</p>
          <p className="font-kicker tabular-nums text-[#efe5ce]/80">
            {countdown.arrived ? (
              <span className="text-[#d3a347]">{UI_COPY.hero.celebrating[lang]}</span>
            ) : (
              <span>
                {UI_COPY.hero.countdownLabel[lang]} ·{' '}
                <strong className="text-[#d3a347] font-semibold">
                  {fmt(countdown.days)}
                  {UI_COPY.hero.daysUnit[lang]} {fmt(countdown.hours)}
                  {UI_COPY.hero.hoursUnit[lang]} {fmt(countdown.minutes)}
                  {UI_COPY.hero.minsUnit[lang]}
                </strong>{' '}
                {UI_COPY.hero.toGo[lang]}
              </span>
            )}
          </p>
        </motion.div>
      </div>

      {/* Seamless Bilingual Artist Roster Marquee */}
      <div
        className="marquee-container relative z-10 w-full border-t border-[#efe5ce]/20 bg-[#110807]/85 backdrop-blur-xs py-3.5 overflow-hidden"
        aria-label="Hosted artists marquee"
      >
        <div className="marquee-track font-kicker text-[#efe5ce]/80 tabular-nums">
          {[0, 1].map((dup) => (
            <div key={dup} className="inline-flex items-center" aria-hidden={dup === 1}>
              {ARTISTS.map((artist) => (
                <span key={`${dup}-${artist.id}`} className="inline-flex items-center mx-7 whitespace-nowrap">
                  <span className="text-[#d3a347] mr-7" aria-hidden="true">
                    ✦
                  </span>
                  <span>
                    {artist.name[lang]} · {lang === 'as' ? toAssameseDigits(artist.year) : artist.year}
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
