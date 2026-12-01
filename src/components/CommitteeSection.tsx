import { motion, useReducedMotion } from 'motion/react';
import { COMMITTEE, Language, UI_COPY } from '../data/festivalData';
import { JaapiMedallion } from './AssameseAnimations';

export function CommitteeSection({ lang }: { lang: Language }) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="team"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Chapter Rail with Scroll-Linked Jaapi Medallion */}
      <div className="lg:sticky lg:top-24 self-start flex lg:flex-col items-center lg:items-start justify-between gap-4 text-[var(--mute)]">
        <div>
          <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
            {UI_COPY.committee.chapterNum[lang]}
          </span>
          <span className="font-kicker block">
            {UI_COPY.committee.chapterLabel[lang]}
          </span>
        </div>
        <JaapiMedallion size={52} scrollLinked className="opacity-75 lg:mt-4" />
      </div>

      {/* Committee Roster */}
      <div>
        <motion.h2
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(38px,5.8vw,90px)] leading-[0.98] tracking-[-0.01em] mb-4 headline-balance"
        >
          {UI_COPY.committee.headingPrefix[lang]}
          <em className="italic text-[var(--crimson)]">
            {UI_COPY.committee.headingItalic[lang]}
          </em>
        </motion.h2>

        <p className="text-[var(--mute)] max-w-xl mb-12">
          {UI_COPY.committee.subtitle[lang]}
        </p>

        <div className="border-t border-[var(--line-strong)]">
          {COMMITTEE.map((member, idx) => (
            <motion.div
              key={member.id}
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.55,
                delay: prefersReduced ? 0 : idx * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="py-5 md:py-6 border-b border-[var(--line)] grid grid-cols-1 sm:grid-cols-2 items-baseline gap-2 sm:gap-6"
            >
              <h3 className="font-editorial font-medium text-[clamp(24px,2.9vw,40px)] leading-tight text-[var(--ink)]">
                {member.name[lang]}
              </h3>

              <div className="sm:text-right space-y-1">
                <p className="font-kicker text-[var(--crimson)]">
                  {member.role[lang]}
                </p>
                <p className="text-xs text-[var(--mute)]">{member.wing[lang]}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
