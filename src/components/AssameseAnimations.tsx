import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';

/**
 * Scroll-woven Assamese Phulam Gamosa divider.
 * Animates crimson selvedge threads and traditional diamond loom motifs
 * using GPU-composited transforms and stroke pathLength.
 */
export function GamosaWeaveDivider({ className = '' }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  const motifCount = 24;

  return (
    <div
      className={`relative w-full overflow-hidden select-none bg-[#f5efe0] dark:bg-[#1b120f] border-y border-[var(--line)] ${className}`}
      aria-hidden="true"
    >
      <motion.div
        initial={prefersReduced ? { scaleX: 1, opacity: 1 } : { scaleX: 0.15, opacity: 0.35 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'center center' }}
        className="w-full"
      >
        <svg
          viewBox="0 0 1200 28"
          preserveAspectRatio="xMidYMid slice"
          className="block w-full h-[26px]"
        >
          {/* Top & bottom crimson selvedge bands */}
          <rect x="0" y="0" width="1200" height="3.5" fill="#8A151E" />
          <rect x="0" y="24.5" width="1200" height="3.5" fill="#8A151E" />

          {/* Fine Muga gold guide threads */}
          <motion.line
            x1="0"
            y1="6"
            x2="1200"
            y2="6"
            stroke="#B98A2E"
            strokeWidth="0.9"
            strokeDasharray="6 6"
            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.line
            x1="0"
            y1="22"
            x2="1200"
            y2="22"
            stroke="#B98A2E"
            strokeWidth="0.9"
            strokeDasharray="6 6"
            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Repeating traditional Phulam diamond loom motifs */}
          {Array.from({ length: motifCount }).map((_, idx) => {
            const cx = idx * 50 + 25;
            return (
              <g key={idx}>
                {/* Connecting gold shuttle thread */}
                <rect x={cx - 24} y="13.2" width="9" height="1.6" fill="#B98A2E" opacity="0.85" />
                <rect x={cx + 15} y="13.2" width="9" height="1.6" fill="#B98A2E" opacity="0.85" />
                {/* Outer crimson diamond */}
                <motion.path
                  d={`M ${cx} 7.5 L ${cx + 9.5} 14 L ${cx} 20.5 L ${cx - 9.5} 14 Z`}
                  fill="#8A151E"
                  initial={prefersReduced ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{
                    duration: 0.45,
                    delay: prefersReduced ? 0 : Math.abs(idx - motifCount / 2) * 0.028,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ transformOrigin: `${cx}px 14px` }}
                />
                {/* Inner Muga ivory eye */}
                <path
                  d={`M ${cx} 10.6 L ${cx + 4.4} 14 L ${cx} 17.4 L ${cx - 4.4} 14 Z`}
                  fill="#F5EFE0"
                />
                {/* Center gold seed */}
                <circle cx={cx} cy="14" r="1.4" fill="#B98A2E" />
              </g>
            );
          })}
        </svg>
      </motion.div>
    </div>
  );
}

/**
 * Geometric Assamese Jaapi (জাপি) ceremonial medallion.
 * Gently rotates in sync with page scroll or sits softly animated in modal headers.
 */
export function JaapiMedallion({
  size = 56,
  scrollLinked = true,
  className = '',
}: {
  size?: number;
  scrollLinked?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const scrollRotate = useTransform(scrollYProgress, [0, 1], [-24, 36]);

  const petals = Array.from({ length: 8 }).map((_, i) => i * 45);

  return (
    <div
      ref={ref}
      className={`inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <motion.svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        style={scrollLinked && !prefersReduced ? { rotate: scrollRotate } : undefined}
        animate={
          !scrollLinked && !prefersReduced
            ? { rotate: 360 }
            : undefined
        }
        transition={
          !scrollLinked && !prefersReduced
            ? { duration: 48, repeat: Infinity, ease: 'linear' }
            : undefined
        }
      >
        {/* Outer bamboo rim */}
        <circle
          cx="60"
          cy="60"
          r="55"
          fill="none"
          stroke="var(--crimson)"
          strokeWidth="2.5"
          opacity="0.85"
        />
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          stroke="var(--gold)"
          strokeWidth="1"
          strokeDasharray="3 4"
          opacity="0.75"
        />
        {/* Woven radial bamboo spokes */}
        {petals.map((deg) => (
          <g key={deg} transform={`rotate(${deg} 60 60)`}>
            <line
              x1="60"
              y1="14"
              x2="60"
              y2="46"
              stroke="var(--gold)"
              strokeWidth="0.9"
              opacity="0.5"
            />
            {/* Ceremonial crimson triangular Jaapi phul */}
            <path
              d="M 60 11 L 67 28 L 60 24 L 53 28 Z"
              fill="var(--crimson)"
              opacity="0.9"
            />
            {/* Small gold eyelet */}
            <circle cx="60" cy="21" r="1.6" fill="var(--gold)" />
          </g>
        ))}
        {/* Mid-band diamond dots */}
        {petals.map((deg) => (
          <g key={`m-${deg}`} transform={`rotate(${deg + 22.5} 60 60)`}>
            <path
              d="M 60 28 L 63 34 L 60 40 L 57 34 Z"
              fill="var(--gold)"
              opacity="0.75"
            />
          </g>
        ))}
        {/* Inner crown */}
        <circle
          cx="60"
          cy="60"
          r="19"
          fill="none"
          stroke="var(--crimson)"
          strokeWidth="1.5"
          opacity="0.8"
        />
        <circle cx="60" cy="60" r="12" fill="none" stroke="var(--gold)" strokeWidth="1" />
        <circle cx="60" cy="60" r="4.5" fill="var(--crimson)" />
        <circle cx="60" cy="60" r="1.8" fill="var(--gold)" />
      </motion.svg>
    </div>
  );
}

interface PetalSpec {
  id: number;
  leftPct: string;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  rotateStart: number;
  rotateEnd: number;
  tint: string;
}

const PETAL_SPECS: PetalSpec[] = [
  { id: 1, leftPct: '10%', size: 18, duration: 15, delay: 0, driftX: 46, rotateStart: -15, rotateEnd: 140, tint: '#d9a4c7' },
  { id: 2, leftPct: '24%', size: 13, duration: 18, delay: 3.2, driftX: -38, rotateStart: 20, rotateEnd: 210, tint: '#ebd4df' },
  { id: 3, leftPct: '41%', size: 16, duration: 16.5, delay: 6.4, driftX: 52, rotateStart: 0, rotateEnd: 180, tint: '#d4a34a' },
  { id: 4, leftPct: '59%', size: 14, duration: 19, delay: 1.8, driftX: -44, rotateStart: 35, rotateEnd: 240, tint: '#d9a4c7' },
  { id: 5, leftPct: '74%', size: 19, duration: 15.5, delay: 5.1, driftX: 36, rotateStart: -25, rotateEnd: 160, tint: '#efe0e8' },
  { id: 6, leftPct: '88%', size: 15, duration: 17.5, delay: 8.2, driftX: -50, rotateStart: 12, rotateEnd: 195, tint: '#cfa0c1' },
];

/**
 * Sparse drifting Kopou Phul (কপৌ ফুল — Foxtail Orchid) petals.
 * Layered unobtrusively over dark stage canvases using GPU-composited transforms only.
 */
export function KopouPetalsCanvas({ density = 'hero' }: { density?: 'hero' | 'footer' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return null;

  const petals = density === 'footer' ? PETAL_SPECS.slice(0, 4) : PETAL_SPECS;

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[2]"
      aria-hidden="true"
    >
      {petals.map((petal) => (
        <motion.div
          key={petal.id}
          style={{ left: petal.leftPct, top: '-28px' }}
          className="absolute"
          initial={{ y: '-5vh', x: 0, opacity: 0, rotate: petal.rotateStart }}
          animate={{
            y: ['0vh', '105vh'],
            x: [0, petal.driftX, petal.driftX * 0.4, petal.driftX * 1.15],
            opacity: [0, 0.52, 0.45, 0],
            rotate: [petal.rotateStart, petal.rotateEnd],
          }}
          transition={{
            duration: petal.duration,
            delay: petal.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <svg
            width={petal.size}
            height={petal.size * 1.25}
            viewBox="0 0 24 30"
            fill="none"
          >
            {/* Foxtail orchid petal silhouette */}
            <path
              d="M12 1C16.8 5.2 21 11.4 19.8 18.2C18.8 23.6 15.2 27.6 12 29C8.8 27.6 5.2 23.6 4.2 18.2C3 11.4 7.2 5.2 12 1Z"
              fill={petal.tint}
              fillOpacity="0.62"
            />
            <path
              d="M12 6C13.6 11 13.6 18 12 24"
              stroke="#fff4e0"
              strokeWidth="0.8"
              strokeOpacity="0.45"
            />
          </svg>
        </motion.div>
      ))}
    </div>
  );
}

/**
 * Subtle rhythmic Dhol tala wave indicator beside the Bohag Bihu countdown.
 */
export function DholRhythmBar() {
  const prefersReduced = useReducedMotion();
  const bars = [
    { h: 0.45, dur: 0.72, delay: 0 },
    { h: 0.95, dur: 0.58, delay: 0.12 },
    { h: 0.65, dur: 0.84, delay: 0.24 },
    { h: 1, dur: 0.64, delay: 0.08 },
    { h: 0.5, dur: 0.76, delay: 0.18 },
  ];

  return (
    <span
      className="inline-flex items-end gap-[3px] h-3.5 align-middle"
      aria-hidden="true"
    >
      {bars.map((bar, i) => (
        <motion.span
          key={i}
          className="w-[2px] h-full bg-[#d3a347]/80 origin-bottom rounded-full"
          initial={{ scaleY: bar.h }}
          animate={
            prefersReduced
              ? { scaleY: bar.h }
              : { scaleY: [0.3, bar.h, 0.35, bar.h * 0.8, 0.3] }
          }
          transition={{
            duration: bar.dur * 2.1,
            delay: bar.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </span>
  );
}

/**
 * Curated Assamese archival vector plate (Xorai / Jaapi / Dhol / Kopou).
 * Serves both as intentional museum-edition gallery plates and as a resilient image fallback.
 */
export function CulturalArchivalPlate({
  motif = 'xorai',
  tone = 'muga',
  title,
  subtitle,
  className = '',
}: {
  motif?: 'dhol' | 'jaapi' | 'kopou' | 'xorai';
  tone?: 'muga' | 'crimson' | 'stage';
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  const palette =
    tone === 'crimson'
      ? {
          bg: 'bg-[#7a1219]',
          fg: 'text-[#f3ead6]',
          stroke: '#d3a347',
          accent: '#f3ead6',
          border: 'border-[#d3a347]/30',
        }
      : tone === 'stage'
      ? {
          bg: 'bg-[#180d0a]',
          fg: 'text-[#efe5ce]',
          stroke: '#d3a347',
          accent: '#da5b63',
          border: 'border-[#d3a347]/25',
        }
      : {
          bg: 'bg-[#e6dac0] dark:bg-[#241814]',
          fg: 'text-[#1c100c] dark:text-[#efe5ce]',
          stroke: '#8a151e',
          accent: '#b98a2e',
          border: 'border-[#8a151e]/25 dark:border-[#d3a347]/25',
        };

  return (
    <div
      className={`relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden ${palette.bg} ${palette.fg} ${className}`}
    >
      {/* Fine archival inner frame */}
      <div className={`absolute inset-3.5 border pointer-events-none ${palette.border}`} />

      {/* Top corner phulam diamond mark */}
      <div className="relative z-10 flex items-center justify-between font-kicker opacity-75">
        <span>MARBS · ARCHIVE</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1L14 8L8 15L2 8Z" fill="none" stroke={palette.stroke} strokeWidth="1.2" />
          <circle cx="8" cy="8" r="2" fill={palette.accent} />
        </svg>
      </div>

      {/* Central heritage line illustration */}
      <div className="relative z-10 flex items-center justify-center my-auto py-4">
        {motif === 'xorai' && (
          <svg width="148" height="118" viewBox="0 0 160 128" fill="none" aria-hidden="true">
            {/* Traditional Assamese Brass Xorai (শৰাই) silhouette */}
            <path d="M80 12L86 24H74L80 12Z" stroke={palette.stroke} strokeWidth="1.6" />
            <path d="M52 46C52 32 64 24 80 24C96 24 108 32 108 46" stroke={palette.stroke} strokeWidth="1.6" />
            <path d="M26 56H134C128 70 112 76 80 76C48 76 32 70 26 56Z" stroke={palette.stroke} strokeWidth="1.8" />
            <path d="M36 56C44 48 60 46 80 46C100 46 116 48 124 56" stroke={palette.accent} strokeWidth="1.2" strokeDasharray="3 3" />
            <path d="M70 76L64 102H96L90 76" stroke={palette.stroke} strokeWidth="1.6" />
            <path d="M48 112C54 104 64 102 80 102C96 102 106 104 112 112H48Z" stroke={palette.stroke} strokeWidth="1.8" />
            <circle cx="80" cy="64" r="3" fill={palette.accent} />
          </svg>
        )}

        {motif === 'jaapi' && (
          <svg width="144" height="144" viewBox="0 0 144 144" fill="none" aria-hidden="true">
            <circle cx="72" cy="72" r="56" stroke={palette.stroke} strokeWidth="1.8" />
            <circle cx="72" cy="72" r="46" stroke={palette.accent} strokeWidth="1" strokeDasharray="4 4" />
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 45} 72 72)`}>
                <path d="M72 18L79 38L72 33L65 38Z" fill={palette.stroke} fillOpacity="0.85" />
                <line x1="72" y1="36" x2="72" y2="54" stroke={palette.accent} strokeWidth="1" />
              </g>
            ))}
            <circle cx="72" cy="72" r="18" stroke={palette.stroke} strokeWidth="1.6" />
            <circle cx="72" cy="72" r="6" fill={palette.accent} />
          </svg>
        )}

        {motif === 'dhol' && (
          <svg width="150" height="106" viewBox="0 0 156 110" fill="none" aria-hidden="true">
            {/* Traditional Assamese Dhol */}
            <ellipse cx="32" cy="55" rx="14" ry="30" stroke={palette.stroke} strokeWidth="1.8" />
            <ellipse cx="124" cy="55" rx="14" ry="30" stroke={palette.stroke} strokeWidth="1.8" />
            <path d="M32 25C60 18 96 18 124 25" stroke={palette.stroke} strokeWidth="1.8" />
            <path d="M32 85C60 92 96 92 124 85" stroke={palette.stroke} strokeWidth="1.8" />
            <path d="M40 30L64 82L88 26L114 82" stroke={palette.accent} strokeWidth="1.3" />
            <path d="M40 80L64 26L88 82L114 30" stroke={palette.accent} strokeWidth="1.3" opacity="0.65" />
          </svg>
        )}

        {motif === 'kopou' && (
          <svg width="136" height="136" viewBox="0 0 140 140" fill="none" aria-hidden="true">
            {/* Foxtail Orchid cascade */}
            <path d="M42 22C66 44 82 72 96 116" stroke={palette.accent} strokeWidth="1.5" />
            {[
              [52, 34],
              [62, 48],
              [70, 62],
              [78, 76],
              [84, 90],
              [90, 104],
            ].map(([cx, cy], idx) => (
              <g key={idx} transform={`translate(${cx} ${cy})`}>
                <ellipse cx="-8" cy="2" rx="7" ry="4" transform="rotate(-20 -8 2)" stroke={palette.stroke} strokeWidth="1.3" />
                <ellipse cx="8" cy="-2" rx="7" ry="4" transform="rotate(20 8 -2)" stroke={palette.stroke} strokeWidth="1.3" />
                <circle cx="0" cy="0" r="2.2" fill={palette.accent} />
              </g>
            ))}
          </svg>
        )}
      </div>

      {/* Bottom archival caption */}
      <div className="relative z-10 flex items-end justify-between gap-4 border-t border-current/15 pt-3">
        <div className="min-w-0">
          {title && (
            <p className="font-editorial text-lg leading-snug truncate">{title}</p>
          )}
          {subtitle && (
            <p className="font-kicker opacity-70 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}
