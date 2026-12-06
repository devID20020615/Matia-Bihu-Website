import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Language, UI_COPY, formatNumberForLang } from '../data/festivalData';
import { SiteStateData, extractYouTubeEmbedUrl } from '../types/cms';
import { CulturalArchivalPlate, JaapiMedallion } from './AssameseAnimations';

function buildYouTubePlayerSrc(baseEmbedUrl: string, shouldAutoplay: boolean): string {
  try {
    const url = new URL(baseEmbedUrl);
    url.searchParams.set('controls', '1');
    url.searchParams.set('playsinline', '1');
    url.searchParams.set('rel', '0');
    url.searchParams.set('modestbranding', '1');
    if (shouldAutoplay) {
      url.searchParams.set('autoplay', '1');
      url.searchParams.set('mute', '1');
    }
    return url.toString();
  } catch {
    const sep = baseEmbedUrl.includes('?') ? '&' : '?';
    return shouldAutoplay
      ? `${baseEmbedUrl}${sep}autoplay=1&mute=1&controls=1&playsinline=1&rel=0`
      : `${baseEmbedUrl}${sep}controls=1&playsinline=1&rel=0`;
  }
}

function AnimatedCounter({
  target,
  lang,
  suffix = '+',
}: {
  target: number;
  lang: Language;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [done, setDone] = useState(() => Boolean(prefersReduced));

  useEffect(() => {
    const valNode = valueRef.current;
    if (!valNode) return;

    if (!inView) {
      valNode.textContent = formatNumberForLang(0, lang);
      return;
    }

    if (prefersReduced) {
      valNode.textContent = formatNumberForLang(target, lang);
      setDone(true);
      return;
    }

    let start: number | null = null;
    let rafId = 0;
    let lastFormatted = '';

    // Write directly to the text node during rAF so counting triggers zero React re-renders during scroll
    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / 1500, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentVal = progress < 1 ? Math.floor(target * eased) : target;
      const formatted = formatNumberForLang(currentVal, lang);
      if (formatted !== lastFormatted) {
        lastFormatted = formatted;
        valNode.textContent = formatted;
      }
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDone(true);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target, lang, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums inline-flex items-baseline">
      <span ref={valueRef}>{formatNumberForLang(prefersReduced ? target : 0, lang)}</span>
      {suffix ? (
        suffix === 'st' ? (
          <sup
            className={`text-[0.42em] font-editorial italic ml-0.5 align-super transition-opacity duration-200 ${
              done ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {suffix}
          </sup>
        ) : (
          <span className={`transition-opacity duration-200 ${done ? 'opacity-100' : 'opacity-0'}`}>
            {suffix}
          </span>
        )
      ) : null}
    </span>
  );
}

export function StorySection({
  lang,
  site,
  chapterNum,
}: {
  lang: Language;
  site: SiteStateData;
  chapterNum?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const figureInView = useInView(figureRef, { once: true, amount: 0.2 });

  useEffect(() => {
    setImgFailed(false);
  }, [site.story.featuredImage]);

  const youtubeEmbedBase = useMemo(
    () => extractYouTubeEmbedUrl(site.story.featuredImage),
    [site.story.featuredImage]
  );

  const youtubeIframeSrc = useMemo(() => {
    if (!youtubeEmbedBase) return null;
    return buildYouTubePlayerSrc(youtubeEmbedBase, true);
  }, [youtubeEmbedBase]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] border-t border-[var(--line)] first:border-t-0 grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Sticky Chapter Rail with Scroll-Linked Jaapi Medallion */}
      <div className="lg:sticky lg:top-24 self-start flex lg:flex-col items-center lg:items-start justify-between gap-4 text-[var(--mute)] transform-gpu">
        <div>
          <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
            {chapterNum || UI_COPY.story.chapterNum[lang]}
          </span>
          <span className="font-kicker">
            {site.story.chapterLabel[lang] || UI_COPY.story.chapterLabel[lang]}
          </span>
        </div>
        {site.appearance.features.showJaapiMedallions && (
          <JaapiMedallion
            size={54}
            scrollLinked
            scrollTargetRef={sectionRef}
            className="opacity-80 lg:mt-4"
          />
        )}
      </div>

      {/* Main Story Column */}
      <div>
        <motion.h2
          initial={prefersReduced ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(26px,3.1vw,46px)] leading-[1.22] max-w-[26em] headline-balance"
        >
          {(site.story.leadStart[lang] || site.story.leadStart.en).trimEnd()}{' '}
          <em className="italic text-[var(--crimson)]">
            {(site.story.leadItalic[lang] || site.story.leadItalic.en).trimStart()}
          </em>
        </motion.h2>

        <motion.p
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 text-[var(--mute)] max-w-2xl leading-[1.75]"
        >
          {site.story.secondaryNote[lang] || site.story.secondaryNote.en}
        </motion.p>

        {/* Quantitative Heritage Strip */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 sm:grid-cols-3 mt-14 border-t border-b border-[var(--line)]"
        >
          {site.story.stats.map((stat, idx) => (
            <div
              key={stat.id}
              className={`py-7 sm:py-8 ${
                idx > 0
                  ? 'border-t sm:border-t-0 sm:border-l border-[var(--line)] sm:pl-7'
                  : 'sm:pr-6'
              } ${idx === 1 ? 'sm:pr-6' : ''}`}
            >
              <b className="block font-editorial font-medium text-[clamp(44px,5.8vw,88px)] leading-none text-[var(--ink)]">
                <AnimatedCounter
                  target={stat.value}
                  lang={lang}
                  suffix={stat.suffix ? stat.suffix[lang] : '+'}
                />
              </b>
              <span className="block font-kicker text-[var(--crimson)] mt-3">
                {stat.label[lang] || stat.label.en}
              </span>
              <span className="block text-sm text-[var(--mute)] mt-1">
                {stat.detail[lang] || stat.detail.en}
              </span>
            </div>
          ))}
        </motion.div>

        {/* Fig. 01 Main Stage Video Embed or Photograph */}
        <motion.figure
          ref={figureRef}
          initial={prefersReduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--surface)] border border-[var(--line)]">
            {youtubeIframeSrc ? (
              figureInView ? (
                <iframe
                  src={youtubeIframeSrc}
                  title="YouTube video player"
                  loading="lazy"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full bg-[#110807]" aria-hidden="true" />
              )
            ) : !imgFailed && site.story.featuredImage ? (
              <img
                src={site.story.featuredImage}
                alt="Bihu dancers and dholiyas performing on the Matia open-air stage"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
              />
            ) : (
              <CulturalArchivalPlate
                motif="dhol"
                tone="crimson"
                title={site.story.chapterLabel[lang]}
                subtitle={site.hero.location[lang]}
              />
            )}
          </div>
          <figcaption className="mt-3 font-kicker text-[var(--mute)]">
            {site.story.figCaption[lang] || site.story.figCaption.en}
          </figcaption>
        </motion.figure>
      </div>
    </section>
  );
}
