import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { Language, UI_COPY, toAssameseDigits } from '../data/festivalData';
import { SiteStateData } from '../types/cms';

interface FaqSectionProps {
  lang: Language;
  site: SiteStateData;
  chapterNum?: string;
}

export function FaqSection({ lang, site, chapterNum }: FaqSectionProps) {
  const prefersReduced = useReducedMotion();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const faqConfig = site.footer.faq;
  const chapterLabel =
    faqConfig?.chapterLabel?.[lang] ||
    faqConfig?.chapterLabel?.en ||
    UI_COPY.faq.chapterLabel[lang];
  const headingPrefix =
    faqConfig?.headingPrefix?.[lang] ||
    faqConfig?.headingPrefix?.en ||
    UI_COPY.faq.headingPrefix[lang];
  const headingItalic =
    faqConfig?.headingItalic?.[lang] ||
    faqConfig?.headingItalic?.en ||
    UI_COPY.faq.headingItalic[lang];

  const items = (
    faqConfig?.items && faqConfig.items.length > 0
      ? faqConfig.items
      : UI_COPY.faq.items.map((item) => ({ ...item, visible: true }))
  ).filter((item) => item.visible !== false);

  if (items.length === 0) return null;

  const formatIdx = (i: number) => {
    const raw = String(i + 1).padStart(2, '0');
    return lang === 'as' ? toAssameseDigits(raw) : raw;
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(64px,7.5vw,112px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      {/* Chapter Rail */}
      <div className="lg:sticky lg:top-24 self-start text-[var(--mute)] transform-gpu">
        <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
          {chapterNum || UI_COPY.faq.chapterNum[lang]}
        </span>
        <span className="font-kicker block">{chapterLabel}</span>
      </div>

      {/* Interactive Click-to-Expand FAQ Accordion */}
      <div>
        <motion.h2
          id="faq-heading"
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="font-editorial font-medium text-[clamp(34px,4.6vw,68px)] leading-[1.02] tracking-[-0.01em] mb-10 headline-balance"
        >
          {headingPrefix.trimEnd()}{' '}
          <em className="italic text-[var(--crimson)]">{headingItalic.trimStart()}</em>
        </motion.h2>

        <div className="border-t border-[var(--line-strong)]">
          {items.map((item, idx) => {
            const isExpanded = expandedId === item.id;
            const questionText = item.question[lang] || item.question.en;
            const answerText = item.answer[lang] || item.answer.en;

            return (
              <div key={item.id} className="border-b border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  aria-expanded={isExpanded}
                  className="group w-full text-left py-4 sm:py-5 md:py-6 grid grid-cols-[28px_1fr_auto] sm:grid-cols-[38px_1fr_auto] md:grid-cols-[52px_1fr_auto] items-baseline gap-2.5 sm:gap-4 cursor-pointer focus-visible:outline-offset-[-2px]"
                >
                  <span className="font-editorial italic font-medium text-base md:text-lg text-[var(--crimson)] tabular-nums">
                    {formatIdx(idx)}
                  </span>

                  <span
                    className={`font-editorial font-medium text-[clamp(20px,2.5vw,34px)] leading-snug transition-colors duration-200 break-words ${
                      isExpanded
                        ? 'text-[var(--crimson)] italic'
                        : 'text-[var(--ink)] group-hover:text-[var(--crimson)]'
                    }`}
                  >
                    {questionText}
                  </span>

                  <span className="inline-flex items-center justify-center w-8 h-8 border border-[var(--line)] text-[var(--mute)] group-hover:border-[var(--crimson)] group-hover:text-[var(--crimson)] transition-colors shrink-0 self-center">
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-[var(--crimson)]' : ''
                      }`}
                    />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-6 pt-1 pl-[28px] sm:pl-[38px] md:pl-[52px] pr-2 sm:pr-6 max-w-3xl">
                        <p className="text-[var(--mute)] text-base md:text-[17px] leading-[1.75]">
                          {answerText}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
