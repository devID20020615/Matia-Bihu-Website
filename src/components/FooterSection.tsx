import {
  Facebook,
  Globe,
  Instagram,
  Mail,
  MessageCircle,
  Moon,
  Shield,
  Sun,
  Twitter,
  Youtube,
} from 'lucide-react';
import { Language, UI_COPY, toAssameseDigits } from '../data/festivalData';
import { SiteStateData, SocialIconKey } from '../types/cms';
import { KopouPetalsCanvas } from './AssameseAnimations';

interface FooterSectionProps {
  lang: Language;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDonate: () => void;
  onOpenAdmin?: () => void;
  site: SiteStateData;
  showContactHero?: boolean;
}

function SocialGlyph({ icon }: { icon: SocialIconKey }) {
  switch (icon) {
    case 'instagram':
      return <Instagram className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'whatsapp':
      return <MessageCircle className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'youtube':
      return <Youtube className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'facebook':
      return <Facebook className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'twitter':
      return <Twitter className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'mail':
      return <Mail className="w-5 h-5 text-[#d3a347] shrink-0" />;
    default:
      return <Globe className="w-5 h-5 text-[#d3a347] shrink-0" />;
  }
}

export function FooterSection({
  lang,
  theme,
  onToggleTheme,
  onOpenDonate,
  onOpenAdmin,
  site,
  showContactHero = true,
}: FooterSectionProps) {
  const currentYear = new Date().getFullYear();
  const displayYear =
    lang === 'as' ? toAssameseDigits(currentYear) : String(currentYear);

  const footerPlatforms = site.socialPlatforms.filter((p) => p.visible && p.showInFooter);
  const { features } = site.appearance;

  return (
    <footer
      id={showContactHero ? 'contact' : undefined}
      className="relative bg-[#110807] text-[#efe5ce] overflow-hidden"
      style={{ paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))' }}
    >
      {showContactHero && features.showKopouPetals && <KopouPetalsCanvas density="footer" />}

      <div
        className={`relative z-10 max-w-[1440px] mx-auto px-[4vw] ${
          showContactHero ? 'pt-[clamp(64px,9vw,136px)]' : 'pt-7'
        }`}
      >
        {showContactHero && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7 mb-6">
              <img
                src={site.logoUrl || '/logo.png'}
                alt="Matia Anchalik Rongali Bihu Sanmilani logo"
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith('/logo.png')) {
                    e.currentTarget.src = '/logo.png';
                  }
                }}
                className="h-16 sm:h-24 w-auto object-contain self-start shrink-0 drop-shadow-[0_0_16px_rgba(239,229,206,0.34)]"
              />
              <div className="space-y-1 min-w-0">
                <p className="font-kicker text-[#d3a347] break-words">
                  {site.footer.kicker[lang] || UI_COPY.footer.kicker[lang]}
                </p>
                <p className="font-kicker text-[#efe5ce]/60 break-words">
                  {site.footer.established[lang] || UI_COPY.footer.established[lang]} ·{' '}
                  {site.footer.place[lang] || UI_COPY.footer.place[lang]}
                </p>
              </div>
            </div>

            <h2 className="font-editorial font-medium text-[clamp(36px,9.5vw,168px)] leading-[0.94] tracking-[-0.015em] headline-balance break-words">
              {site.footer.headingPrefix[lang] || UI_COPY.footer.headingPrefix[lang]}
              <em className="italic text-[#d3a347]">
                {site.footer.headingItalic[lang] || UI_COPY.footer.headingItalic[lang]}
              </em>
              {site.footer.headingSuffix[lang] || UI_COPY.footer.headingSuffix[lang]}
            </h2>

            {/* Dynamic Social Platforms & Community Support */}
            <div className="flex flex-wrap items-center gap-x-6 sm:gap-x-10 gap-y-4 mt-10 sm:mt-14 mb-12 sm:mb-16">
              {footerPlatforms.map((plat) => {
                const href =
                  plat.icon === 'whatsapp' && plat.whatsappMessage?.[lang]
                    ? `${plat.url}${plat.url.includes('?') ? '&' : '?'}text=${encodeURIComponent(
                        plat.whatsappMessage[lang]
                      )}`
                    : plat.url;

                return (
                  <a
                    key={plat.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-editorial font-medium text-[clamp(20px,2.4vw,34px)] border-b border-[#d3a347] pb-1 hover:text-[#d3a347] transition-colors whitespace-nowrap"
                  >
                    <SocialGlyph icon={plat.icon} />
                    <span>{plat.name} ↗</span>
                  </a>
                );
              })}

              {features.enableUpiDonations && (
                <button
                  type="button"
                  onClick={onOpenDonate}
                  className="font-editorial font-medium text-[clamp(20px,2.4vw,34px)] border-b border-[#d3a347] pb-1 hover:text-[#d3a347] transition-colors cursor-pointer whitespace-nowrap text-left"
                >
                  {site.donation.ctaLabel[lang] || UI_COPY.footer.donate[lang]}
                </button>
              )}
            </div>
          </>
        )}

        {/* Quiet Bilingual Colophon, Theme Toggle & Subtle Admin Link */}
        <div
          className={`${
            showContactHero ? 'border-t border-[#efe5ce]/20 pt-6' : ''
          } flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-kicker text-[#efe5ce]/65`}
        >
          <span className="break-words">
            © {displayYear} {site.footer.copyright[lang] || UI_COPY.footer.copyright[lang]} ·{' '}
            {site.footer.established[lang] || UI_COPY.footer.established[lang]}
          </span>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>{site.footer.place[lang] || UI_COPY.footer.place[lang]}</span>

            {features.enableThemeToggle && (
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
            )}

            {onOpenAdmin && (
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-1.5 text-[#efe5ce]/45 hover:text-[#d3a347] transition-colors py-1"
                aria-label="Open Administrator Dashboard"
              >
                <Shield className="w-3 h-3" />
                <span>Admin</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
