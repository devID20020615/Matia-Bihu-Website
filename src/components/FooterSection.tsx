import {
  ArrowUpRight,
  Facebook,
  Globe,
  HeartHandshake,
  Instagram,
  Mail,
  MapPin,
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

function OfficialWhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.031 2C6.508 2 2.023 6.478 2.021 11.991c0 1.762.46 3.482 1.334 4.998L2 22l5.137-1.347a9.97 9.97 0 0 0 4.89 1.278h.004c5.522 0 10.007-4.478 10.009-9.991a9.93 9.93 0 0 0-2.928-7.068A9.946 9.946 0 0 0 12.031 2zm0 18.242h-.003a8.29 8.29 0 0 1-4.225-1.157l-.303-.18-3.14.823.838-3.059-.197-.314a8.268 8.268 0 0 1-1.272-4.405c.002-4.562 3.718-8.273 8.305-8.273 2.218 0 4.303.864 5.87 2.431a8.241 8.241 0 0 1 2.432 5.862c-.002 4.563-3.718 8.272-8.305 8.272zm4.545-6.197c-.249-.125-1.473-.727-1.701-.81-.228-.083-.394-.125-.56.125-.166.249-.643.81-.789.976-.145.166-.29.187-.539.062-.249-.125-1.051-.387-2.002-1.235-.74-.659-1.239-1.474-1.384-1.723-.145-.249-.015-.384.11-.508.112-.111.249-.291.373-.436.125-.145.166-.249.249-.415.083-.166.042-.311-.021-.436-.062-.125-.56-1.349-.768-1.847-.202-.485-.407-.419-.56-.427l-.477-.008c-.166 0-.436.062-.664.311-.228.249-.871.851-.871 2.075s.892 2.407 1.017 2.573c.125.166 1.756 2.681 4.254 3.759.594.257 1.058.41 1.42.525.596.189 1.139.162 1.568.098.478-.071 1.473-.602 1.681-1.183.207-.581.207-1.079.145-1.183-.062-.104-.228-.166-.477-.291z" />
    </svg>
  );
}

function SocialGlyph({ icon }: { icon: SocialIconKey }) {
  switch (icon) {
    case 'instagram':
      return <Instagram className="w-5 h-5 text-[#d3a347] shrink-0" />;
    case 'whatsapp':
      return <OfficialWhatsAppIcon className="w-5 h-5 text-[#d3a347] shrink-0" />;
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

function getPlatformMeta(
  plat: SiteStateData['socialPlatforms'][number],
  lang: Language
): { kicker: string; subtext: string } {
  const cleanHandle = (plat.handle || '').trim();
  switch (plat.icon) {
    case 'instagram':
      return {
        kicker: lang === 'as' ? 'অফিচিয়েল ইনষ্টাগ্ৰাম' : 'Official Archive & Reels',
        subtext: cleanHandle || '@matiaanchalikrongalibihu',
      };
    case 'whatsapp':
      return {
        kicker: lang === 'as' ? 'সমিতিৰ হোৱাটছএপ' : 'Committee Helpline',
        subtext:
          cleanHandle ||
          (lang === 'as' ? 'সন্মিলনীৰ সৈতে পোনপটীয়া যোগাযোগ' : 'Direct chat with the organizing desk'),
      };
    case 'youtube':
      return {
        kicker: lang === 'as' ? 'অফিচিয়েল ইউটিউব' : 'Stage Broadcasts',
        subtext: cleanHandle || (lang === 'as' ? 'বিহু মঞ্চৰ ভিডিঅ’ চাওক' : 'Watch full cultural night performances'),
      };
    case 'facebook':
      return {
        kicker: lang === 'as' ? 'ফেচবুক পৃষ্ঠা' : 'Community Updates',
        subtext: cleanHandle || (lang === 'as' ? 'সন্মিলনীৰ ঘোষণা আৰু খবৰ' : 'Festival notices & photo dispatches'),
      };
    case 'mail':
      return {
        kicker: lang === 'as' ? 'ইমেইল যোগাযোগ' : 'Official Correspondence',
        subtext: cleanHandle || plat.url.replace(/^mailto:/i, ''),
      };
    default:
      return {
        kicker: lang === 'as' ? 'অফিচিয়েল চেনেল' : 'Official Channel',
        subtext: cleanHandle || (lang === 'as' ? 'সংযোগ স্থাপন কৰক' : 'Connect with Matia Bihu'),
      };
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
      {/* Subtle warm radial stage glow */}
      {showContactHero && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle clamp(260px, 45vw, 680px) at 16% 24%, rgba(211, 163, 71, 0.11) 0%, rgba(138, 21, 30, 0.06) 45%, transparent 75%)',
          }}
        />
      )}

      {showContactHero && features.showKopouPetals && <KopouPetalsCanvas density="footer" />}

      <div
        className={`relative z-10 max-w-[1440px] mx-auto px-[4vw] ${
          showContactHero ? 'pt-[clamp(64px,8vw,124px)]' : 'pt-7'
        }`}
      >
        {showContactHero && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-end pb-14 sm:pb-16">
            {/* Left Column: Open Sculptural Crest Lockup, Editorial Headline & Venue Identity */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-4 sm:gap-5">
                <img
                  src={site.logoUrl || '/logo.png'}
                  alt="Matia Anchalik Rongali Bihu Sanmilani logo"
                  width={64}
                  height={64}
                  decoding="async"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith('/logo.png')) {
                      e.currentTarget.src = '/logo.png';
                    }
                  }}
                  className="h-14 sm:h-16 w-14 sm:w-16 object-contain shrink-0 drop-shadow-[0_0_14px_rgba(239,229,206,0.34)]"
                />
                <span aria-hidden="true" className="h-9 w-[1px] bg-[#d3a347]/35 shrink-0" />
                <div className="min-w-0 space-y-1">
                  <p className="font-kicker text-[#d3a347] break-words">
                    {site.footer.kicker[lang] || UI_COPY.footer.kicker[lang]}
                  </p>
                  <p className="font-kicker text-[#efe5ce]/60 break-words">
                    {site.footer.established[lang] || UI_COPY.footer.established[lang]} ·{' '}
                    {site.footer.place[lang] || UI_COPY.footer.place[lang]}
                  </p>
                </div>
              </div>

              <h2 className="font-editorial font-medium text-[clamp(36px,5.4vw,80px)] leading-[1.03] tracking-[-0.015em] headline-balance break-words max-w-[16ch]">
                {site.footer.headingPrefix[lang] || UI_COPY.footer.headingPrefix[lang]}
                <em className="italic text-[#d3a347]">
                  {site.footer.headingItalic[lang] || UI_COPY.footer.headingItalic[lang]}
                </em>
                {site.footer.headingSuffix[lang] || UI_COPY.footer.headingSuffix[lang]}
              </h2>

              <p className="inline-flex items-center gap-2 text-sm text-[#efe5ce]/70 leading-relaxed">
                <MapPin className="w-4 h-4 text-[#d3a347] shrink-0" />
                <span>
                  {lang === 'as'
                    ? 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী ক্ষেত্ৰ, মাটিয়া, গোৱালপাৰা, অসম'
                    : 'Matia Anchalik Rongali Bihu Field, Matia, Goalpara, Assam'}
                </span>
              </p>
            </div>

            {/* Right Column: Open Hairline-Divided Editorial Contact & Patronage List */}
            <div className="lg:col-span-5 w-full border-t border-[#efe5ce]/18">
              {footerPlatforms.map((plat) => {
                const href =
                  plat.icon === 'whatsapp' && plat.whatsappMessage?.[lang]
                    ? `${plat.url}${plat.url.includes('?') ? '&' : '?'}text=${encodeURIComponent(
                        plat.whatsappMessage[lang]
                      )}`
                    : plat.url;
                const meta = getPlatformMeta(plat, lang);

                return (
                  <a
                    key={plat.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-4 py-5 border-b border-[#efe5ce]/18 transition-colors duration-200 hover:border-[#d3a347]/70"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-[#d3a347] shrink-0 transition-transform duration-200 group-hover:scale-110">
                        <SocialGlyph icon={plat.icon} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <span className="font-editorial font-medium text-2xl sm:text-[28px] leading-none text-[#efe5ce] group-hover:text-[#d3a347] transition-colors">
                            {plat.name}
                          </span>
                          <span className="font-kicker text-[10px] text-[#d3a347]/85">
                            · {meta.kicker}
                          </span>
                        </div>
                        <span className="block text-xs text-[#efe5ce]/60 truncate mt-1">
                          {meta.subtext}
                        </span>
                      </div>
                    </div>

                    <ArrowUpRight className="w-5 h-5 shrink-0 text-[#efe5ce]/45 group-hover:text-[#d3a347] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                );
              })}

              {features.enableUpiDonations && (
                <button
                  type="button"
                  onClick={onOpenDonate}
                  className="group w-full text-left flex items-center justify-between gap-4 py-5 border-b border-[#efe5ce]/18 transition-colors duration-200 hover:border-[#d3a347]/70 cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="text-[#d3a347] shrink-0 transition-transform duration-200 group-hover:scale-110">
                      <HeartHandshake className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <span className="font-editorial font-medium text-2xl sm:text-[28px] leading-none text-[#efe5ce] group-hover:text-[#d3a347] transition-colors">
                          {site.donation.ctaLabel[lang] || UI_COPY.footer.donate[lang]}
                        </span>
                        <span className="font-kicker text-[10px] text-[#d3a347]/85">
                          · {lang === 'as' ? 'ৰাইজৰ বৰঙণি' : 'Community Patronage'}
                        </span>
                      </div>
                      <span className="block text-xs text-[#efe5ce]/60 truncate mt-1">
                        {lang === 'as'
                          ? 'মুকলি মঞ্চ আৰু সাংস্কৃতিক সন্ধিয়াৰ বাবে সহযোগিতা কৰক'
                          : 'Support the open stage, Husori troupes & cultural nights'}
                      </span>
                    </div>
                  </div>

                  <ArrowUpRight className="w-5 h-5 shrink-0 text-[#efe5ce]/45 group-hover:text-[#d3a347] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quiet Bilingual Colophon, Theme Toggle & Subtle Admin Link */}
        <div
          className={`${
            showContactHero ? 'border-t border-[#efe5ce]/16 pt-6' : ''
          } flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-kicker text-[#efe5ce]/65`}
        >
          <div className="space-y-1.5 min-w-0">
            <p className="break-words">
              © {displayYear} {site.footer.copyright[lang] || UI_COPY.footer.copyright[lang]} ·{' '}
              {site.footer.established[lang] || UI_COPY.footer.established[lang]}
            </p>
            <p className="break-words text-[#efe5ce]/55">
              Designed and developed by:{' '}
              <a
                href="https://www.instagram.com/dev_iddddddd/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d3a347]/90 hover:text-[#e0b356] underline underline-offset-4 decoration-[#d3a347]/45 hover:decoration-[#e0b356] transition-colors"
              >
                Devid Saud
              </a>
            </p>
          </div>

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
