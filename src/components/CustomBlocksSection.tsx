import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Language } from '../data/festivalData';
import { CmsCustomBlockRecord } from '../types/cms';
import { sanitizeSafeHref, sanitizeSafeMediaUrl } from '../utils/locationSanitizer';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { CulturalArchivalPlate } from './AssameseAnimations';

interface CustomBlocksSectionProps {
  lang: Language;
  blocks: CmsCustomBlockRecord[];
}

export function CustomBlocksSection({ lang, blocks }: CustomBlocksSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const { scrollToTarget } = useSmoothScroll();

  if (!blocks || blocks.length === 0) return null;

  return (
    <section
      id="notices"
      className="max-w-[1440px] mx-auto px-[4vw] py-[clamp(64px,8vw,120px)] border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-[1fr_4fr] gap-10 lg:gap-[3vw]"
    >
      <div className="lg:sticky lg:top-24 self-start text-[var(--mute)] transform-gpu">
        <span className="block font-editorial italic font-medium text-[42px] leading-none text-[var(--crimson)] mb-2">
          ✦
        </span>
        <span className="font-kicker block">
          {lang === 'as' ? 'বিশেষ জাননী' : 'Festival Notices'}
        </span>
      </div>

      <div className="space-y-12">
        {blocks.map((block) => {
          const safeHref = sanitizeSafeHref(block.ctaUrl, '#');
          const safeImage = sanitizeSafeMediaUrl(block.image);
          const isExternal = /^https?:\/\//i.test(safeHref);
          const isHashLink = safeHref.startsWith('#') || safeHref.startsWith('/#');
          const imageFailed = Boolean(failedImages[block.id]);

          return (
            <article
              key={block.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center border-b border-[var(--line)] pb-12 last:border-b-0 last:pb-0"
            >
              <div className={safeImage ? 'md:col-span-7 space-y-4' : 'md:col-span-12 space-y-4'}>
                {(block.kicker[lang] || block.kicker.en) && (
                  <p className="font-kicker text-[var(--crimson)]">
                    {block.kicker[lang] || block.kicker.en}
                  </p>
                )}
                <h2 className="font-editorial font-medium text-[clamp(30px,4vw,56px)] leading-[1.05] headline-balance">
                  {block.title[lang] || block.title.en}
                </h2>
                {(block.body[lang] || block.body.en) && (
                  <p className="text-[var(--mute)] leading-[1.75] max-w-2xl whitespace-pre-line">
                    {block.body[lang] || block.body.en}
                  </p>
                )}
                {safeHref && (block.ctaLabel[lang] || block.ctaLabel.en) && (
                  <div className="pt-2">
                    <a
                      href={safeHref}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={
                        isHashLink
                          ? (e) => {
                              e.preventDefault();
                              scrollToTarget(safeHref, { offset: -60 });
                            }
                          : undefined
                      }
                      className="inline-flex items-center gap-2 font-editorial text-xl border-b border-[var(--crimson)] pb-1 text-[var(--ink)] hover:text-[var(--crimson)] transition-colors"
                    >
                      <span>{block.ctaLabel[lang] || block.ctaLabel.en}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>

              {safeImage && (
                <div className="md:col-span-5 aspect-[4/3] overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
                  {!imageFailed ? (
                    <img
                      src={safeImage}
                      alt={block.title.en || 'Festival notice'}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [block.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CulturalArchivalPlate
                      motif="jaapi"
                      tone="muga"
                      title={block.title[lang] || block.title.en}
                      subtitle={block.kicker[lang] || block.kicker.en}
                    />
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
