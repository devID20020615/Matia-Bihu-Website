import { Moon, Sun } from 'lucide-react';
import {
  IMAGES,
  Language,
  SANMILANI_CONTACT,
  UI_COPY,
  toAssameseDigits,
} from '../data/festivalData';
import { KopouPetalsCanvas } from './AssameseAnimations';

interface FooterSectionProps {
  lang: Language;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDonate: () => void;
}

export function FooterSection({
  lang,
  theme,
  onToggleTheme,
  onOpenDonate,
}: FooterSectionProps) {
  const currentYear = new Date().getFullYear();
  const displayYear =
    lang === 'as' ? toAssameseDigits(currentYear) : String(currentYear);

  const whatsappHref = `https://wa.me/${
    SANMILANI_CONTACT.whatsappNumber
  }?text=${encodeURIComponent(SANMILANI_CONTACT.whatsappMessage[lang])}`;

  return (
    <footer
      id="contact"
      className="relative bg-[#110807] text-[#efe5ce] overflow-hidden"
      style={{ paddingBottom: 'calc(36px + env(safe-area-inset-bottom, 0px))' }}
    >
      {/* Drifting Kopou Phul petals over the night footer */}
      <KopouPetalsCanvas density="footer" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-[4vw] pt-[clamp(76px,9vw,136px)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7 mb-6">
          <img
            src={IMAGES.officialLogo}
            alt="51st Matia Anchalik Rongali Bihu Sanmilani official crest (Established 1971)"
            className="h-20 sm:h-24 w-auto object-contain self-start shrink-0 drop-shadow-[0_0_16px_rgba(239,229,206,0.34)]"
          />
          <div className="space-y-1">
            <p className="font-kicker text-[#d3a347]">
              {UI_COPY.footer.kicker[lang]}
            </p>
            <p className="font-kicker text-[#efe5ce]/60">
              {UI_COPY.footer.established[lang]} · {UI_COPY.footer.place[lang]}
            </p>
          </div>
        </div>

        <h2 className="font-editorial font-medium text-[clamp(48px,10vw,168px)] leading-[0.92] tracking-[-0.015em] headline-balance">
          {UI_COPY.footer.headingPrefix[lang]}
          <em className="italic text-[#d3a347]">{UI_COPY.footer.headingItalic[lang]}</em>
          {UI_COPY.footer.headingSuffix[lang]}
        </h2>

        {/* Working Contact & Community Support Links */}
        <div className="flex flex-wrap items-center gap-x-12 gap-y-5 mt-14 mb-16">
          <a
            href={SANMILANI_CONTACT.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-editorial font-medium text-[clamp(24px,2.5vw,36px)] border-b border-[#d3a347] pb-1 hover:text-[#d3a347] transition-colors whitespace-nowrap"
          >
            {UI_COPY.footer.instagram[lang]}
          </a>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-editorial font-medium text-[clamp(24px,2.5vw,36px)] border-b border-[#d3a347] pb-1 hover:text-[#d3a347] transition-colors whitespace-nowrap"
          >
            {UI_COPY.footer.whatsapp[lang]}
          </a>

          <button
            type="button"
            onClick={onOpenDonate}
            className="font-editorial font-medium text-[clamp(24px,2.5vw,36px)] border-b border-[#d3a347] pb-1 hover:text-[#d3a347] transition-colors cursor-pointer whitespace-nowrap"
          >
            {UI_COPY.footer.donate[lang]}
          </button>
        </div>

        {/* Quiet Bilingual Colophon & Theme Toggle */}
        <div className="border-t border-[#efe5ce]/20 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-kicker text-[#efe5ce]/65">
          <span>
            © {displayYear} {UI_COPY.footer.copyright[lang]} ·{' '}
            {UI_COPY.footer.established[lang]}
          </span>

          <div className="flex flex-wrap items-center gap-6">
            <span>{UI_COPY.footer.place[lang]}</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 text-[#efe5ce]/85 hover:text-[#d3a347] transition-colors cursor-pointer py-1"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#d3a347]" />
                  <span>{UI_COPY.footer.lightMode[lang]}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#d3a347]" />
                  <span>{UI_COPY.footer.darkMode[lang]}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
