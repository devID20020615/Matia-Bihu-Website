export type Language = 'en' | 'as';

export interface LocalizedText {
  en: string;
  as: string;
}

export interface ArtistEntry {
  id: string;
  name: LocalizedText;
  year: number;
  role: LocalizedText;
  highlight: LocalizedText;
  image?: string;
  motif: 'dhol' | 'jaapi' | 'kopou' | 'xorai';
  tone: 'muga' | 'crimson' | 'stage';
}

export interface MomentEntry {
  id: string;
  frameNo: string;
  caption: LocalizedText;
  location: LocalizedText;
  year: number;
  aspectRatio: string;
  layoutSpan: string;
  image?: string;
  motif?: 'dhol' | 'jaapi' | 'kopou' | 'xorai';
  tone: 'muga' | 'crimson' | 'stage';
}

export interface CommitteeMember {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  wing: LocalizedText;
}

export interface StatItem {
  value: number;
  label: LocalizedText;
  detail: LocalizedText;
}

/**
 * ===== EDIT YOUR COMMITTEE CONTENT HERE =====
 * Swap in your own photos, artist names, committee roster,
 * UPI handle, or WhatsApp number in one single place.
 */

export const IMAGES = {
  heroStage: '/src/assets/images/bihu_hero_stage_1796118594624.jpg',
  mainStageCrowd: '/src/assets/images/bihu_main_stage_crowd_1796118597181.jpg',
  husoriDholPepa: '/src/assets/images/bihu_husori_dhol_pepa_1796118595586.jpg',
  dancerMugaKopou: '/src/assets/images/bihu_dancer_muga_kopou_1796118598776.jpg',
  singerStageNight: '/src/assets/images/bihu_singer_stage_night_1796118597422.jpg',
  communityBackstage: '/src/assets/images/bihu_community_backstage_1796118600186.jpg',
} as const;

export const NEXT_BOHAG_ISO = '2027-04-14T18:00:00+05:30';

export const SANMILANI_CONTACT = {
  upiId: 'marbs.matia@upi',
  payeeName: 'Matia Anchalik Rongali Bihu Sanmilani',
  whatsappNumber: '919854001414',
  instagramUrl: 'https://www.instagram.com/matiaanchalikrongalibihu/',
  suggestedAmounts: [101, 501, 1101, 2501],
  whatsappMessage: {
    en: 'Namaskar! I would like to connect with the Matia Anchalik Rongali Bihu Sanmilani committee regarding Bohag Bihu.',
    as: 'নমস্কাৰ! বহাগ বিহু সম্পৰ্কে মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনীৰ সৈতে যোগাযোগ কৰিব বিচাৰিছোঁ।',
  },
} as const;

export const STATS: StatItem[] = [
  {
    value: 20,
    label: { en: 'Years of Bihu', as: 'বছৰৰ ঐতিহ্য' },
    detail: { en: 'Annual Bohag editions in Matia', as: 'মাটিয়াত বাৰ্ষিক বহাগ বিহু' },
  },
  {
    value: 40,
    label: { en: 'Artists hosted', as: 'নিমন্ত্ৰিত শিল্পী' },
    detail: { en: 'Folk, Husori & vocal icons', as: 'লোকশিল্পী, হুঁচৰি আৰু কণ্ঠশিল্পী' },
  },
  {
    value: 10000,
    label: { en: 'Crowd each night', as: 'প্ৰতি নিশাৰ দৰ্শক' },
    detail: { en: 'Families across Goalpara district', as: 'গোৱালপাৰা জিলাৰ ৰাইজ' },
  },
];

export const ARTISTS: ArtistEntry[] = [
  {
    id: 'artist-1',
    name: { en: 'Angarag Mahanta', as: 'অংগৰাগ মহন্ত' },
    year: 2025,
    role: { en: 'Headline Cultural Night', as: 'মুখ্য সাংস্কৃতিক সন্ধিয়া' },
    highlight: {
      en: 'An unforgettable Bohag evening of Borgeet-infused ballads and Bihu choruses that kept the Matia field singing well past midnight.',
      as: 'বৰগীতৰ সুৰ আৰু বিহুনামৰ ধ্বনিৰে মাটিয়াৰ খেলপথাৰ মাজনিশালৈকে মুখৰিত কৰি তোলা এক অবিস্মৰণীয় বহাগ সন্ধিয়া।',
    },
    image: IMAGES.singerStageNight,
    motif: 'dhol',
    tone: 'stage',
  },
  {
    id: 'artist-2',
    name: { en: 'Bornali Kalita', as: 'বৰ্ণালী কলিতা' },
    year: 2025,
    role: { en: 'Bihu Vocalist & Stage Performer', as: 'বিহুগীতৰ কণ্ঠশিল্পী' },
    highlight: {
      en: 'Traditional Bihu-naam and vibrant folk rhythms accompanied by local Goalpara dholiyas and pepa players.',
      as: 'গোৱালপাৰাৰ স্থানীয় ঢুলীয়া আৰু পেঁপাবাদ্যযন্ত্ৰীৰ সৈতে পৰম্পৰাগত বিহুনাম আৰু লোকসংগীতৰ মনমোহা পৰিৱেশন।',
    },
    image: IMAGES.dancerMugaKopou,
    motif: 'kopou',
    tone: 'crimson',
  },
  {
    id: 'artist-3',
    name: { en: 'Neel Akash', as: 'নীল আকাশ' },
    year: 2024,
    role: { en: 'Contemporary Assamese Voice', as: 'আধুনিক অসমীয়া কণ্ঠশিল্পী' },
    highlight: {
      en: 'High-energy youth night uniting thousands across Matia, Dudhnoi, and Krishnai under warm bamboo stage arches.',
      as: 'মাটিয়া, দুধনৈ আৰু কৃষ্ণাইৰ হাজাৰ হাজাৰ যুৱক-যুৱতীক একত্ৰিত কৰা প্ৰাণচঞ্চল সাংস্কৃতিক নিশা।',
    },
    image: IMAGES.mainStageCrowd,
    motif: 'jaapi',
    tone: 'muga',
  },
  {
    id: 'artist-4',
    name: { en: 'Matia Bor-Husori Dal', as: 'মাটিয়া বৰ-হুঁচৰি দল' },
    year: 2023,
    role: { en: 'Traditional Husori & Dhol Ensemble', as: 'পৰম্পৰাগত হুঁচৰি আৰু ঢোল বাদন' },
    highlight: {
      en: 'Opening blessings in the classic Assamese Husori tradition—dhol, taal, pepa, and gogona resonating across the open maidan.',
      as: 'ঢোল, তাল, পেঁপা আৰু গগনাৰ ছন্দেৰে মুকলি পথাৰত অসমীয়া পৰম্পৰাগত হুঁচৰিৰ আশীৰ্বাদ।',
    },
    image: IMAGES.husoriDholPepa,
    motif: 'dhol',
    tone: 'stage',
  },
  {
    id: 'artist-5',
    name: { en: 'Subasana Dutta', as: 'সুবাসনা দত্ত' },
    year: 2022,
    role: { en: 'Folk & Modern Melody', as: 'লোক আৰু আধুনিক সংগীত' },
    highlight: {
      en: 'Soulful Goalpariya Lokageet tributes paired with spring Bohag compositions that resonated across generations.',
      as: 'গোৱালপৰীয়া লোকগীতৰ শ্ৰদ্ধাঞ্জলি আৰু বহাগী সুৰৰ সংমিশ্ৰণেৰে সকলো প্ৰজন্মৰ মন জয় কৰা সন্ধিয়া।',
    },
    image: IMAGES.dancerMugaKopou,
    motif: 'kopou',
    tone: 'crimson',
  },
  {
    id: 'artist-6',
    name: { en: 'Babu Baruah', as: 'বাবু বৰুৱা' },
    year: 2019,
    role: { en: 'Bihu & Folk Percussion Night', as: 'বিহু আৰু লোকবাদ্য সন্ধিয়া' },
    highlight: {
      en: 'Classic Bihu hits and exuberant audience call-and-response that anchored our pre-jubilee celebration.',
      as: 'জনপ্ৰিয় বিহুগীত আৰু দৰ্শকৰ বিপুল সহাঁৰিৰে জীপাল হৈ উঠা এক ঐতিহাসিক বহাগ নিশা।',
    },
    image: IMAGES.heroStage,
    motif: 'xorai',
    tone: 'muga',
  },
];

export const MOMENTS: MomentEntry[] = [
  {
    id: 'moment-1',
    frameNo: '01',
    caption: {
      en: 'Opening evening under the bamboo-and-gamosa stage arch',
      as: 'বাঁহ আৰু গামোচাৰ মঞ্চ তোৰণৰ তলত উদ্বোধনী সন্ধিয়া',
    },
    location: { en: 'Matia Central Maidan', as: 'মাটিয়া কেন্দ্ৰীয় খেলপথাৰ' },
    year: 2025,
    aspectRatio: '16/10',
    layoutSpan: 'md:col-span-7',
    image: IMAGES.heroStage,
    tone: 'stage',
  },
  {
    id: 'moment-2',
    frameNo: '02',
    caption: {
      en: 'Muga mekhela sador, Kopou Phul & ceremonial Jaapi on stage',
      as: 'মুগাৰ মেখেলা চাদৰ, কপৌ ফুল আৰু জাপিৰে বিহু নৃত্য',
    },
    location: { en: 'Bihu Kunwori Competition', as: 'বিহু কুঁৱৰী প্ৰতিযোগিতা' },
    year: 2025,
    aspectRatio: '3/4',
    layoutSpan: 'md:col-span-5 md:mt-20',
    image: IMAGES.dancerMugaKopou,
    tone: 'crimson',
  },
  {
    id: 'moment-3',
    frameNo: '03',
    caption: {
      en: 'Acoustic ballad & crimson gamosa in golden concert spotlights',
      as: 'সোনালী পোহৰৰ মাজত ফুলাম গামোচা পিন্ধি সাংস্কৃতিক পৰিৱেশন',
    },
    location: { en: 'Star Cultural Night', as: 'সাংস্কৃতিক নিশা' },
    year: 2024,
    aspectRatio: '3/4',
    layoutSpan: 'md:col-span-4',
    image: IMAGES.singerStageNight,
    tone: 'stage',
  },
  {
    id: 'moment-4',
    frameNo: '04',
    caption: {
      en: 'Committee elders preparing Jaapi, brass Xorai & woven Gamosa backstage',
      as: 'মঞ্চৰ নেপথ্যত জাপি, শৰাই আৰু ফুলাম গামোচা সজাই থকা সমিতিৰ সদস্যসকল',
    },
    location: { en: 'Reception Pavilion, Matia', as: 'আদৰণি কক্ষ, মাটিয়া' },
    year: 2024,
    aspectRatio: '4/3',
    layoutSpan: 'md:col-span-8 md:mt-10',
    image: IMAGES.communityBackstage,
    tone: 'muga',
  },
  {
    id: 'moment-5',
    frameNo: '05',
    caption: {
      en: 'Dholiya and Pepa players leading the Bor-Husori chorus',
      as: 'ঢুলীয়া আৰু পেঁপাবাদ্যযন্ত্ৰীৰ নেতৃত্বত বৰ-হুঁচৰি দল',
    },
    location: { en: 'Manuh Bihu Morning', as: 'মানুহ বিহুৰ পুৱা' },
    year: 2023,
    aspectRatio: '4/3',
    layoutSpan: 'md:col-span-6',
    image: IMAGES.husoriDholPepa,
    tone: 'crimson',
  },
  {
    id: 'moment-6',
    frameNo: '06',
    caption: {
      en: 'Full open-sky twilight crowd welcoming the Rongali troupe',
      as: 'মুকলি আকাশৰ তলত গধূলিৰ হাজাৰ হাজাৰ দৰ্শকৰ মাজত বিহু দল',
    },
    location: { en: 'Matia Anchalik Field', as: 'মাটিয়া আঞ্চলিক খেলপথাৰ' },
    year: 2022,
    aspectRatio: '16/10',
    layoutSpan: 'md:col-span-6 md:mt-14',
    image: IMAGES.mainStageCrowd,
    tone: 'muga',
  },
  {
    id: 'moment-7',
    frameNo: '07',
    caption: {
      en: 'Archival Plate — Brass Xorai felicitation for guest artists',
      as: 'সংগ্ৰহালয় প্লেট — নিমন্ত্ৰিত শিল্পীক শৰাইৰে সম্বৰ্ধনা',
    },
    location: { en: 'Sanmilani Archive, 2022', as: 'সন্মিলনী সংগ্ৰহ, ২০২২' },
    year: 2022,
    aspectRatio: '4/3',
    layoutSpan: 'md:col-span-5',
    motif: 'xorai',
    tone: 'muga',
  },
  {
    id: 'moment-8',
    frameNo: '08',
    caption: {
      en: 'Archival Plate — Traditional Husori & Jaapi procession of 2019',
      as: 'সংগ্ৰহালয় প্লেট — ২০১৯ চনৰ পৰম্পৰাগত হুঁচৰি আৰু জাপি শোভাযাত্ৰা',
    },
    location: { en: 'Matia Bazar Road, Goalpara', as: 'মাটিয়া বজাৰ পথ, গোৱালপাৰা' },
    year: 2019,
    aspectRatio: '16/10',
    layoutSpan: 'md:col-span-7',
    motif: 'jaapi',
    tone: 'crimson',
  },
];

export const COMMITTEE: CommitteeMember[] = [
  {
    id: 'tm-1',
    name: { en: 'Sri Hemanta Kumar Rabha', as: 'শ্ৰী হেমন্ত কুমাৰ ৰাভা' },
    role: { en: 'President', as: 'সভাপতি' },
    wing: { en: 'Executive Board', as: 'কাৰ্যনিৰ্বাহক সমিতি' },
  },
  {
    id: 'tm-2',
    name: { en: 'Sri Pranab Jyoti Kalita', as: 'শ্ৰী প্ৰণৱ জ্যোতি কলিতা' },
    role: { en: 'General Secretary', as: 'সাধাৰণ সম্পাদক' },
    wing: { en: 'Executive Board', as: 'কাৰ্যনিৰ্বাহক সমিতি' },
  },
  {
    id: 'tm-3',
    name: { en: 'Sri Diganta Das', as: 'শ্ৰী দিগন্ত দাস' },
    role: { en: 'Treasurer', as: 'কোষাধ্যক্ষ' },
    wing: { en: 'Finance & Community Support', as: 'বিত্ত আৰু ৰাইজৰ সহযোগিতা' },
  },
  {
    id: 'tm-4',
    name: { en: 'Smt. Mousumi Nath', as: 'শ্ৰীমতী মৌচুমী নাথ' },
    role: { en: 'Cultural Secretary', as: 'সাংস্কৃতিক সম্পাদক' },
    wing: { en: 'Stage, Husori & Competitions', as: 'মঞ্চ, হুঁচৰি আৰু প্ৰতিযোগিতা' },
  },
  {
    id: 'tm-5',
    name: { en: 'Sri Bhaskar Choudhury', as: 'শ্ৰী ভাস্কৰ চৌধুৰী' },
    role: { en: 'Stage & Sound Convener', as: 'মঞ্চ আৰু ধ্বনি আহ্বায়ক' },
    wing: { en: 'Production & Lighting', as: 'মঞ্চ সজ্জা আৰু আলোকসজ্জা' },
  },
  {
    id: 'tm-6',
    name: { en: 'Smt. Anamika Medhi', as: 'শ্ৰীমতী অনামিকা মেধি' },
    role: { en: 'Hospitality & Artist Liaison', as: 'আতিথ্য আৰু শিল্পী সমন্বয়ক' },
    wing: { en: 'Reception Wing', as: 'আদৰণি সমিতি' },
  },
];

export const UI_COPY = {
  brand: { en: 'Matia · MARBS', as: 'মাটিয়া · মাআৰবিস' },
  nav: {
    story: { en: 'Story', as: 'কথা' },
    artists: { en: 'Artists', as: 'শিল্পী' },
    moments: { en: 'Moments', as: 'মুহূৰ্ত' },
    committee: { en: 'Committee', as: 'সমিতি' },
    contact: { en: 'Contact', as: 'যোগাযোগ' },
    langButton: { en: 'অসমীয়া', as: 'English' },
    openMenu: { en: 'Menu', as: 'মেনু' },
    closeMenu: { en: 'Close', as: 'বন্ধ কৰক' },
  },
  hero: {
    titlePrefix: { en: 'Matia Anchalik ', as: 'মাটিয়া আঞ্চলিক ' },
    titleItalic: { en: 'Rongali Bihu', as: 'ৰঙালী বিহু' },
    titleSuffix: { en: ' Sanmilani', as: ' সন্মিলনী' },
    location: { en: 'Matia, Goalpara, Assam', as: 'মাটিয়া, গোৱালপাৰা, অসম' },
    countdownLabel: { en: 'Bohag Bihu 2027', as: 'ৰঙালী বিহু ২০২৭' },
    daysUnit: { en: 'd', as: 'দিন' },
    hoursUnit: { en: 'h', as: 'ঘণ্টা' },
    minsUnit: { en: 'm', as: 'মিনিট' },
    toGo: { en: 'to go', as: 'বাকী' },
    celebrating: { en: 'Bohag has arrived', as: 'বহাগ আহিল' },
  },
  story: {
    chapterNum: { en: 'i.', as: '১.' },
    chapterLabel: { en: 'The Story', as: 'আমাৰ কথা' },
    leadStart: {
      en: 'Every Bohag, Matia gathers under the open sky. Dhol, pepa and gogona rise first, then the voices of Assam. ',
      as: 'প্ৰতি বহাগত মাটিয়া মুকলি আকাশৰ তলত গোট খায়। প্ৰথমে বাজি উঠে ঢোল, পেঁপা আৰু গগনা, তাৰ পিছত অসমৰ সুৰীয়া কণ্ঠ। ',
    },
    leadItalic: {
      en: 'This is our stage.',
      as: 'এয়াই আমাৰ মঞ্চ।',
    },
    secondaryNote: {
      en: 'Rooted in Matia near Dudhnoi in Goalpara district, the Sanmilani brings together elders, Husori troupes, Bihu dancers, and celebrated voices of Assam in a shared spring celebration.',
      as: 'গোৱালপাৰা জিলাৰ দুধনৈৰ কাষৰীয়া মাটিয়াত প্ৰতিষ্ঠিত এই সন্মিলনীয়ে বয়োজ্যেষ্ঠ, হুঁচৰি দল, বিহুৱা-বিহুৱতী আৰু অসমৰ প্ৰখ্যাত শিল্পীসকলক বহাগৰ আনন্দত একত্ৰিত কৰে।',
    },
    figCaption: {
      en: 'Fig. 01 — Open-sky Bohag evening at the Matia Anchalik main stage, Goalpara',
      as: 'চিত্ৰ ০১ — গোৱালপাৰাৰ মাটিয়া আঞ্চলিক মুখ্য মঞ্চত মুকলি আকাশৰ তলত বহাগ সন্ধিয়া',
    },
  },
  artists: {
    chapterNum: { en: 'ii.', as: '২.' },
    chapterLabel: { en: 'On Our Stage', as: 'আমাৰ মঞ্চত' },
    headingPrefix: { en: 'The voices ', as: 'আমি আদৰা ' },
    headingItalic: { en: 'we have hosted', as: 'কণ্ঠসমূহ' },
    hint: {
      en: 'Select any artist to read stage notes',
      as: 'মঞ্চৰ স্মৃতি পঢ়িবলৈ যিকোনো শিল্পী বাছনি কৰক',
    },
    editionLabel: { en: 'Edition', as: 'বৰ্ষ' },
  },
  moments: {
    chapterNum: { en: 'iii.', as: '৩.' },
    chapterLabel: { en: 'Archive', as: 'সংগ্ৰহালয়' },
    headingPrefix: { en: 'Moments ', as: 'তাৰকাৰ সৈতে ' },
    headingItalic: { en: 'with the stars', as: 'মুহূৰ্তসমূহ' },
    allFilter: { en: 'All', as: 'সকলো' },
    framesWord: { en: 'frames', as: 'খন ছবি' },
    framePrefix: { en: 'Fr.', as: 'ছবি' },
    closeLightbox: { en: 'Close', as: 'বন্ধ কৰক' },
    previousPhoto: { en: 'Previous photograph', as: 'পূৰ্বৰ ছবি' },
    nextPhoto: { en: 'Next photograph', as: 'পৰৱৰ্তী ছবি' },
  },
  committee: {
    chapterNum: { en: 'iv.', as: '৪.' },
    chapterLabel: { en: 'Committee', as: 'সমিতি' },
    headingPrefix: { en: 'The people ', as: 'বিহুৰ আঁতত থকা ' },
    headingItalic: { en: 'behind Bihu', as: 'মানুহখিনি' },
    subtitle: {
      en: 'Organizing office-bearers stewarding Matia Anchalik Rongali Bihu Sanmilani.',
      as: 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী পৰিচালনা কৰা বিষয়ববীয়াসকল।',
    },
  },
  footer: {
    kicker: { en: 'See you this Bohag', as: 'এই বহাগত লগ পাম' },
    headingPrefix: { en: 'Come ', as: 'আহক ' },
    headingItalic: { en: 'dance', as: 'নাচক' },
    headingSuffix: { en: ' with us.', as: ' আমাৰ লগত।' },
    instagram: { en: 'Instagram', as: 'ইনষ্টাগ্ৰাম' },
    whatsapp: { en: 'WhatsApp', as: 'হোৱাটছএপ' },
    donate: { en: 'Donate (UPI)', as: 'বৰঙণি (UPI)' },
    copyright: {
      en: 'Matia Anchalik Rongali Bihu Sanmilani',
      as: 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী',
    },
    place: { en: 'Matia, Goalpara, Assam', as: 'মাটিয়া, গোৱালপাৰা, অসম' },
    lightMode: { en: 'Muga Paper', as: 'মুগা পোহৰ' },
    darkMode: { en: 'Night Stage', as: 'নিশাৰ মঞ্চ' },
  },
  donation: {
    title: { en: 'Support Matia Rongali Bihu', as: 'মাটিয়া ৰঙালী বিহুলৈ বৰঙণি' },
    subtitle: {
      en: 'Every contribution sustains the open stage, Husori troupes, and community hospitality in Matia.',
      as: 'আপোনাৰ প্ৰতিটো বৰঙণিয়ে মাটিয়াৰ মুকলি মঞ্চ, হুঁচৰি দল আৰু সাংস্কৃতিক সন্ধিয়াক সমৃদ্ধ কৰে।',
    },
    selectAmount: { en: 'Select amount (INR)', as: 'বৰঙণিৰ পৰিমাণ বাছনি কৰক (₹)' },
    customAmountLabel: { en: 'Custom amount', as: 'অন্য পৰিমাণ' },
    customPlaceholder: { en: 'Enter ₹ amount', as: 'পৰিমাণ লিখক' },
    amountError: {
      en: 'Enter an amount between ₹1 and ₹1,00,000',
      as: 'অনুগ্ৰহ কৰি ₹১ ৰ পৰা ₹১,০০,০০০ ৰ ভিতৰত লিখক',
    },
    scanPrompt: {
      en: 'Scan with GPay, PhonePe, Paytm or BHIM',
      as: 'GPay, PhonePe, Paytm বা BHIM ৰে স্কেন কৰক',
    },
    upiIdLabel: { en: 'Official UPI ID', as: 'ইউপিআই আইডি' },
    copyUpi: { en: 'Copy UPI ID', as: 'কপি কৰক' },
    copied: { en: 'Copied', as: 'কপি হ’ল' },
    openUpiApp: { en: 'Pay in UPI App', as: 'UPI এপত পৰিশোধ কৰক' },
    close: { en: 'Close', as: 'বন্ধ কৰক' },
  },
} as const;

export function toAssameseDigits(value: string | number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

export function formatNumberForLang(value: number, lang: Language): string {
  const formatted = value.toLocaleString('en-IN');
  return lang === 'as' ? toAssameseDigits(formatted) : formatted;
}
