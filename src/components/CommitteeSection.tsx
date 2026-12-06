import { useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Language, UI_COPY } from '../data/festivalData';
import { CmsCommitteeRecord, SiteStateData } from '../types/cms';
import { JaapiMedallion } from './AssameseAnimations';

interface CommitteeSectionProps {
  lang: Language;
  site: SiteStateData;
  committee: CmsCommitteeRecord[];
  chapterNum?: string;
}

export function CommitteeSection({
  lang,
  site,
  committee,
  chapterNum,
}: CommitteeSectionProps) {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section
      id="team"
      ref={sectionRef}
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(72px,9vw,140px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Chapter Rail with Scroll-Linked Jaapi Medallion */}
      <div className="lg:sticky lg:top-24 self-start flex lg:flex-col items-center lg:items-start justify-between gap-4 text-[var(--mute)] transform-gpu">
        <div>
          <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
            {chapterNum || UI_COPY.committee.chapterNum[lang]}
          </span>
          <span className="font-kicker block">
            {site.committeeSection.chapterLabel[lang] || UI_COPY.committee.chapterLabel[lang]}
          </span>
        </div>
        {site.appearance.features.showJaapiMedallions && (
          <JaapiMedallion
            size={52}
            scrollLinked
            scrollTargetRef={sectionRef}
            className="opacity-75 lg:mt-4"
          />
        )}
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
          {(site.committeeSection.headingPrefix[lang] || UI_COPY.committee.headingPrefix[lang]).trimEnd()}{' '}
          <em className="italic text-[var(--crimson)]">
            {(site.committeeSection.headingItalic[lang] || UI_COPY.committee.headingItalic[lang]).trimStart()}
          </em>
        </motion.h2>

        <p className="text-[var(--mute)] max-w-xl mb-12">
          {site.committeeSection.subtitle[lang] || UI_COPY.committee.subtitle[lang]}
        </p>

        <div className="border-t border-[var(--line-strong)] min-h-[240px]">
          {committee.map((member, idx) => (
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
                {member.name[lang] || member.name.en}
              </h3>

              <div className="sm:text-right space-y-1">
                <p className="font-kicker text-[var(--crimson)]">
                  {member.role[lang] || member.role.en}
                </p>
                <p className="text-xs text-[var(--mute)]">
                  {member.wing[lang] || member.wing.en}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
