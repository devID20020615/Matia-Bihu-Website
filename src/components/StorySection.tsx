import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import {
  IMAGES,
  Language,
  STATS,
  UI_COPY,
  formatNumberForLang,
} from '../data/festivalData';
import { CulturalArchivalPlate, JaapiMedallion } from './AssameseAnimations';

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
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!inView) return;
    if (prefersReduced) {
      setDisplayValue(target);
      setDone(true);
      return;
    }

    let start: number | null = null;
    let rafId = 0;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / 1500, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
        setDone(true);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target, prefersReduced]);

  return (
    <span ref={ref} className="tabular-nums">
      {formatNumberForLang(displayValue, lang)}
      {done && suffix ? (
        suffix === 'st' ? (
          <sup className="text-[0.42em] font-editorial italic ml-0.5 align-super">
            {suffix}
          </sup>
        ) : (
          suffix
        )
      ) : (
        ''
      )}
    </span>
  );
}

export function StorySection({ lang }: { lang: Language }) {
  const prefersReduced = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="about"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Sticky Chapter Rail with Scroll-Linked Jaapi Medallion */}
      <div className="lg:sticky lg:top-24 self-start flex lg:flex-col items-center lg:items-start justify-between gap-4 text-[var(--mute)]">
        <div>
          <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
            {UI_COPY.story.chapterNum[lang]}
          </span>
          <span className="font-kicker">{UI_COPY.story.chapterLabel[lang]}</span>
        </div>
        <JaapiMedallion size={54} scrollLinked className="opacity-80 lg:mt-4" />
      </div>

      {/* Main Story Column */}
      <div>
        <motion.p
          initial={prefersReduced ? false : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(26px,3.1vw,46px)] leading-[1.22] max-w-[26em] headline-balance"
        >
          {UI_COPY.story.leadStart[lang]}
          <em className="italic text-[var(--crimson)]">
            {UI_COPY.story.leadItalic[lang]}
          </em>
        </motion.p>

        <motion.p
          initial={prefersReduced ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-6 text-[var(--mute)] max-w-2xl leading-[1.75]"
        >
          {UI_COPY.story.secondaryNote[lang]}
        </motion.p>

        {/* Quantitative Heritage Strip */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 sm:grid-cols-3 mt-14 border-t border-b border-[var(--line)]"
        >
          {STATS.map((stat, idx) => (
            <div
              key={stat.label.en}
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
                {stat.label[lang]}
              </span>
              <span className="block text-sm text-[var(--mute)] mt-1">
                {stat.detail[lang]}
              </span>
            </div>
          ))}
        </motion.div>

        {/* Fig. 01 Main Stage Photograph */}
        <motion.figure
          initial={prefersReduced ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14"
        >
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--surface)] border border-[var(--line)]">
            {!imgFailed ? (
              <img
                src={IMAGES.mainStageCrowd}
                alt="Bihu dancers in Muga silk mekhela sador and dholiyas performing on the Matia open-air stage before an evening crowd"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
              />
            ) : (
              <CulturalArchivalPlate
                motif="dhol"
                tone="crimson"
                title={UI_COPY.story.chapterLabel[lang]}
                subtitle={UI_COPY.hero.location[lang]}
              />
            )}
          </div>
          <figcaption className="mt-3 font-kicker text-[var(--mute)]">
            {UI_COPY.story.figCaption[lang]}
          </figcaption>
        </motion.figure>
      </div>
    </section>
  );
}
