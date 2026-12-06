export type Language = 'en' | 'as';

export interface LocalizedText {
  en: string;
  as: string;
}

export interface ArtistEntry {
  id: string;
  name: LocalizedText;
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

export interface InstagramReelEntry {
  id: string;
  shortcode: string;
  url: string;
  videoUrl?: string;
  caption: LocalizedText;
  fallbackImage: string;
}

export interface CommitteeMember {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  wing: LocalizedText;
}

export interface StatItem {
  value: number;
  suffix?: LocalizedText;
  label: LocalizedText;
  detail: LocalizedText;
}

/**
 * ===== EDIT YOUR COMMITTEE CONTENT HERE =====
 * Swap in your own photos, artist names, committee roster,
 * UPI handle, or WhatsApp number in one single place.
 */

export const IMAGES = {
  officialLogo: '/logo.webp',
  heroStage: '/src/assets/images/bihu_hero_stage_1796118594624.webp',
  mainStageCrowd: '/src/assets/images/bihu_main_stage_crowd_1796118597181.webp',
  husoriDholPepa: '/src/assets/images/bihu_husori_dhol_pepa_1796118595586.webp',
  dancerMugaKopou: '/src/assets/images/bihu_dancer_muga_kopou_1796118598776.webp',
  singerStageNight: '/src/assets/images/bihu_singer_stage_night_1796118597422.webp',
  communityBackstage: '/src/assets/images/bihu_community_backstage_1796118600186.webp',
} as const;

export const DEFAULT_STORY_YOUTUBE_EMBED =
  'https://www.youtube.com/embed/jkfx-_Pn9Ec?si=jrvLaUIdE5wwq4gL';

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
    value: 51,
    suffix: { en: 'st', as: '' },
    label: { en: 'Rongali Bihu Edition', as: 'সংখ্যক ৰঙালী বিহু' },
    detail: { en: 'Established 1971 in Matia', as: 'স্থাপিত : ১৯৭১, মাটিয়া' },
  },
  {
    value: 40,
    suffix: { en: '+', as: '+' },
    label: { en: 'Artists hosted', as: 'নিমন্ত্ৰিত শিল্পী' },
    detail: { en: 'Folk, Husori & vocal icons', as: 'লোকশিল্পী, হুঁচৰি আৰু কণ্ঠশিল্পী' },
  },
  {
    value: 10000,
    suffix: { en: '+', as: '+' },
    label: { en: 'Crowd each night', as: 'প্ৰতি নিশাৰ দৰ্শক' },
    detail: { en: 'Families across Goalpara district', as: 'গোৱালপাৰা জিলাৰ ৰাইজ' },
  },
];

export const ARTISTS: ArtistEntry[] = [
  {
    id: 'artist-1',
    name: { en: 'Priyanka Bharali', as: 'প্ৰিয়ংকা ভৰালী' },
    role: { en: 'Bihu & Contemporary Vocalist', as: 'বিহু আৰু আধুনিক কণ্ঠশিল্পী' },
    highlight: {
      en: 'Electrifying Bohag Bihu rhythms and beloved Assamese hits that brought the entire Matia field to its feet.',
      as: 'বহাগ বিহুৰ উচ্ছ্বাস ভৰা ছন্দ আৰু জনপ্ৰিয় অসমীয়া গীতেৰে মাটিয়াৰ খেলপথাৰ মুখৰিত কৰি তোলা সন্ধিয়া।',
    },
    image: '/assets/aistudio/Img_1_46a5d068.jpg',
    motif: 'kopou',
    tone: 'crimson',
  },
  {
    id: 'artist-2',
    name: { en: 'Angarag Papon Mohanta', as: 'অংগৰাগ পাপন মহন্ত' },
    role: { en: 'Headline Cultural Night', as: 'মুখ্য সাংস্কৃতিক সন্ধিয়া' },
    highlight: {
      en: 'An unforgettable night of Borgeet-rooted ballads, Bihu choruses, and soulful folk harmonies under Matia’s open sky.',
      as: 'বৰগীতৰ সুৰ, বিহুনাম আৰু হৃদয়স্পৰ্শী লোকসংগীতেৰে মাটিয়াৰ মুকলি আকাশৰ তলত এক অবিস্মৰণীয় নিশা।',
    },
    image: '/assets/aistudio/Img_2_10b075b8.jpg',
    motif: 'dhol',
    tone: 'stage',
  },
  {
    id: 'artist-3',
    name: { en: 'Geetanjali Das', as: 'গীতাঞ্জলি দাস' },
    role: { en: 'Folk & Modern Vocalist', as: 'লোক আৰু আধুনিক কণ্ঠশিল্পী' },
    highlight: {
      en: 'Graceful melodies blending traditional Assamese folk spirit with timeless contemporary favourites.',
      as: 'পৰম্পৰাগত অসমীয়া লোকসুৰ আৰু চিৰসেউজ আধুনিক গীতৰ অপূৰ্ব সমাহাৰেৰে জীপাল সন্ধিয়া।',
    },
    image: '/assets/aistudio/Img_3_84b8325c.jpg',
    motif: 'kopou',
    tone: 'muga',
  },
  {
    id: 'artist-4',
    name: { en: 'Neel Akash', as: 'নীল আকাশ' },
    role: { en: 'Contemporary Assamese Voice', as: 'আধুনিক অসমীয়া কণ্ঠশিল্পী' },
    highlight: {
      en: 'High-energy Rongali Bihu cultural night uniting audiences across Matia, Goalpara, Assam beneath our woven bamboo arches.',
      as: 'মাটিয়া, গোৱালপাৰা, অসমৰ হাজাৰ হাজাৰ দৰ্শকক একত্ৰিত কৰা প্ৰাণচঞ্চল ৰঙালী বিহু সাংস্কৃতিক নিশা।',
    },
    image: '/assets/aistudio/Img_4_bb7a05c9.png',
    motif: 'jaapi',
    tone: 'stage',
  },
  {
    id: 'artist-5',
    name: { en: 'Jublee Baruah', as: 'জুবলী বৰুৱা' },
    role: { en: 'Bihu & Folk Performer', as: 'বিহু আৰু লোকশিল্পী' },
    highlight: {
      en: 'Vibrant Bihu-naam and expressive folk performances celebrating spring, community, and Assam’s rich songcraft.',
      as: 'বসন্তৰ আনন্দ আৰু অসমীয়া লোকসংগীতৰ ঐতিহ্যক জীৱন্ত কৰি তোলা মনোমোহা বিহুনামৰ পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_5_bad4401c.jpg',
    motif: 'kopou',
    tone: 'crimson',
  },
  {
    id: 'artist-6',
    name: { en: 'Gitali Kakati', as: 'গীতালী কাকতি' },
    role: { en: 'Classical & Folk Vocalist', as: 'শাস্ত্ৰীয় আৰু লোক কণ্ঠশিল্পী' },
    highlight: {
      en: 'Pure, resonant vocals carrying the warmth of Assamese heritage and lyrical Bohag melodies across the maidan.',
      as: 'অসমীয়া সংগীতৰ মধুৰতা আৰু বহাগী সুৰৰ আৱেশেৰে দৰ্শকৰ হৃদয় চুই যোৱা পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_6_1d7799e4.png',
    motif: 'xorai',
    tone: 'muga',
  },
  {
    id: 'artist-7',
    name: { en: 'Late Suman Mahanta', as: 'প্ৰয়াত সুমন মহন্ত' },
    role: { en: 'In Loving Memory', as: 'শ্ৰদ্ধাৰে স্মৰণ' },
    highlight: {
      en: 'Remembered with deep affection and gratitude by the people of Matia for the unforgettable music and warmth shared on our stage.',
      as: 'আমাৰ মঞ্চত বিলাই যোৱা চিৰস্মৰণীয় সুৰ আৰু মৰমৰ বাবে মাটিয়াবাসীয়ে সদায় শ্ৰদ্ধাৰে স্মৰণ কৰে।',
    },
    image: '/assets/aistudio/Img_7_e8581efa.jpg',
    motif: 'xorai',
    tone: 'stage',
  },
  {
    id: 'artist-8',
    name: { en: 'Barnali Kalita', as: 'বৰ্ণালী কলিতা' },
    role: { en: 'Bihu & Folk Vocalist', as: 'বিহুগীতৰ কণ্ঠশিল্পী' },
    highlight: {
      en: 'Traditional Bihu songs and spirited folk cadences accompanied by local Goalpara dholiyas and pepa artists.',
      as: 'গোৱালপাৰাৰ স্থানীয় ঢুলীয়া আৰু পেঁপাবাদ্যযন্ত্ৰীৰ সৈতে পৰম্পৰাগত বিহুগীতৰ মনমোহা পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_8_77f9fb09.jpg',
    motif: 'kopou',
    tone: 'crimson',
  },
  {
    id: 'artist-9',
    name: { en: 'Rohit Sonar', as: 'ৰোহিত সোণাৰ' },
    role: { en: 'Stage Vocalist & Performer', as: 'মঞ্চ কণ্ঠশিল্পী' },
    highlight: {
      en: 'Dynamic live stage presence and crowd-favourite Assamese melodies lighting up our evening showcase.',
      as: 'প্ৰাণৱন্ত মঞ্চ পৰিৱেশন আৰু জনপ্ৰিয় অসমীয়া গীতেৰে জিলিকি উঠা সাংস্কৃতিক সন্ধিয়া।',
    },
    image: '/assets/aistudio/Img_9_4e039f09.jpg',
    motif: 'dhol',
    tone: 'stage',
  },
  {
    id: 'artist-10',
    name: { en: 'Nirmali Das', as: 'নিৰ্মালী দাস' },
    role: { en: 'Folk & Bihu Singer', as: 'লোক আৰু বিহু কণ্ঠশিল্পী' },
    highlight: {
      en: 'Heartfelt folk singing rooted in the living traditions of Assam, warmly applauded across generations.',
      as: 'অসমৰ জীৱন্ত লোকপৰম্পৰাৰে সমৃদ্ধ হৃদয়স্পৰ্শী গীতেৰে সকলো প্ৰজন্মৰ মন জয় কৰা শিল্পী।',
    },
    image: '/assets/aistudio/Img_10_6bdea4dd.jpg',
    motif: 'jaapi',
    tone: 'muga',
  },
  {
    id: 'artist-11',
    name: { en: 'Simanta Sakhar', as: 'সীমান্ত শেখৰ' },
    role: { en: 'Contemporary & Bihu Vocalist', as: 'আধুনিক আৰু বিহু কণ্ঠশিল্পী' },
    highlight: {
      en: 'Signature Bihu anthems and spirited stage rapport that turned the Matia cultural night into a joyous chorus.',
      as: 'জনপ্ৰিয় বিহু সুৰ আৰু উৎসাহপূৰ্ণ মঞ্চ পৰিৱেশনেৰে মাটিয়াৰ নিশা উৎসৱমুখৰ কৰি তোলা শিল্পী।',
    },
    image: '/assets/aistudio/Img_11_670f009c.jpg',
    motif: 'dhol',
    tone: 'crimson',
  },
  {
    id: 'artist-12',
    name: { en: 'Arohan Bordaloi', as: 'আৰোহণ বৰদলৈ' },
    role: { en: 'Assamese Vocalist', as: 'অসমীয়া কণ্ঠশিল্পী' },
    highlight: {
      en: 'Fresh lyrical energy and soulful live renditions celebrating the spirit of Bohag in Goalpara.',
      as: 'গোৱালপাৰাৰ বহাগী পৰিৱেশত নতুন সুৰ আৰু প্ৰাণৱন্ত গীতৰ অনন্য পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_12_95b93342.jpg',
    motif: 'jaapi',
    tone: 'stage',
  },
  {
    id: 'artist-13',
    name: { en: 'Braza Kumar', as: 'ব্ৰজ কুমাৰ' },
    role: { en: 'Folk & Stage Artist', as: 'লোক আৰু মঞ্চ শিল্পী' },
    highlight: {
      en: 'Memorable live performance bringing together classic folk motifs and festive Bihu celebration.',
      as: 'পৰম্পৰাগত লোকসুৰ আৰু ৰঙালী বিহুৰ উল্লাসেৰে স্মৰণীয় মঞ্চ পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_13_724dc989.jpg',
    motif: 'dhol',
    tone: 'muga',
  },
  {
    id: 'artist-14',
    name: { en: 'Bobita Sarma', as: 'ববিতা শৰ্মা' },
    role: { en: 'Bihu & Folk Vocalist', as: 'বিহু আৰু লোক কণ্ঠশিল্পী' },
    highlight: {
      en: 'Warm, expressive Assamese vocals and joyful Bihu numbers cherished by families across Matia.',
      as: 'মধুৰ অসমীয়া কণ্ঠ আৰু আনন্দময় বিহুগীতেৰে মাটিয়াবাসীৰ মন জয় কৰা পৰিৱেশন।',
    },
    image: '/assets/aistudio/Img_14_b5f00826.jpg',
    motif: 'kopou',
    tone: 'crimson',
  },
];

export const INSTAGRAM_REELS: InstagramReelEntry[] = [
  {
    id: 'reel-1',
    shortcode: 'C6ImeXdyb7_',
    url: 'https://www.instagram.com/p/C6ImeXdyb7_/',
    videoUrl: '/assets/reels/C6ImeXdyb7_.mp4',
    caption: {
      en: 'Papon live on stage — an unforgettable Rongali Bihu night in Matia',
      as: 'মাটিয়াৰ মঞ্চত পাপন — এক অবিস্মৰণীয় ৰঙালী বিহু সন্ধিয়া',
    },
    fallbackImage: '/assets/reels/C6ImeXdyb7_.jpg',
  },
  {
    id: 'reel-2',
    shortcode: 'C6IwWMGy2uL',
    url: 'https://www.instagram.com/p/C6IwWMGy2uL/',
    videoUrl: '/assets/reels/C6IwWMGy2uL.mp4',
    caption: {
      en: 'Papon’s performance perfection & the sea of lights at Matia',
      as: 'পাপনৰ অনবদ্য পৰিৱেশন আৰু মাটিয়াৰ দৰ্শকৰ বিপুল উচ্ছ্বাস',
    },
    fallbackImage: '/assets/reels/C6IwWMGy2uL.jpg',
  },
  {
    id: 'reel-3',
    shortcode: 'C6JHLttJK3A',
    url: 'https://www.instagram.com/p/C6JHLttJK3A/',
    videoUrl: '/assets/reels/C6JHLttJK3A.mp4',
    caption: {
      en: 'Sonali Jayanti — Matia Anchalik Rongali Bihu Bohagi Utsav procession',
      as: 'সোণালী জয়ন্তী — মাটিয়া আঞ্চলিক ৰঙালী বিহু বহাগী উৎসৱৰ শোভাযাত্ৰা',
    },
    fallbackImage: '/assets/reels/C6JHLttJK3A.jpg',
  },
  {
    id: 'reel-4',
    shortcode: 'Crp3M_-JZiJ',
    url: 'https://www.instagram.com/p/Crp3M_-JZiJ/',
    videoUrl: '/assets/reels/Crp3M_-JZiJ.mp4',
    caption: {
      en: 'Live vocal night celebrating Bohag on the Matia Bihu stage',
      as: 'মাটিয়া বিহু মঞ্চত বহাগী সংগীত সন্ধিয়াৰ প্ৰাণৱন্ত পৰিৱেশন',
    },
    fallbackImage: '/assets/reels/Crp3M_-JZiJ.jpg',
  },
  {
    id: 'reel-5',
    shortcode: 'DXg8cjTgZH6',
    url: 'https://www.instagram.com/p/DXg8cjTgZH6/',
    videoUrl: '/assets/reels/DXg8cjTgZH6.mp4',
    caption: {
      en: 'Traditional Bihu dance, dhol & crimson gamosa on our open stage',
      as: 'মুকলি মঞ্চত ঢোল, ফুলাম গামোচা আৰু পৰম্পৰাগত বিহু নৃত্য',
    },
    fallbackImage: '/assets/reels/DXg8cjTgZH6.jpg',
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
    location: { en: 'Matia, Goalpara, Assam', as: 'মাটিয়া, গোৱালপাৰা, অসম' },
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
    secsUnit: { en: 's', as: 'ছেকেণ্ড' },
    toGo: { en: 'to go', as: 'বাকী' },
    celebrating: { en: 'Bohag has arrived', as: 'বহাগ আহিল' },
  },
  story: {
    chapterNum: { en: 'i.', as: '১.' },
    chapterLabel: { en: 'The Story', as: 'আমাৰ কথা' },
    leadStart: {
      en: 'Every Bohag, Matia, Assam gathers for Rongali Bihu under the open sky. Dhol, pepa and gogona rise first, then the voices of Assam Bihu. ',
      as: 'প্ৰতি বহাগত মাটিয়া, গোৱালপাৰা, অসমত মুকলি আকাশৰ তলত ৰঙালী বিহুৰ আনন্দত ৰাইজ গোট খায়। প্ৰথমে বাজি উঠে ঢোল, পেঁপা আৰু গগনা, তাৰ পিছত অসমৰ সুৰীয়া কণ্ঠ। ',
    },
    leadItalic: {
      en: 'This is our stage.',
      as: 'এয়াই আমাৰ মঞ্চ।',
    },
    secondaryNote: {
      en: 'Rooted in Matia, Goalpara, Assam since 1971, Matia Anchalik Rongali Bihu Sanmilani (Matia Bihu) is a landmark Matia Goalpara spring festival—bringing together elders, Husori troupes, Assam Bihu dance competitions, Rongali Bihu cultural nights, and celebrated Assamese artists in Matia, Assam.',
      as: '১৯৭১ চনৰ পৰা মাটিয়া, গোৱালপাৰা, অসমত প্ৰতিষ্ঠিত মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনীয়ে বয়োজ্যেষ্ঠ, হুঁচৰি দল, বিহু নৃত্য প্ৰতিযোগিতা, ৰঙালী বিহুৰ সাংস্কৃতিক নিশা আৰু অসমৰ প্ৰখ্যাত শিল্পীসকলক বহাগৰ আনন্দত একত্ৰিত কৰে।',
    },
    figCaption: {
      en: 'Fig. 01 — “Tomar Kotha (তোমাৰ কথা)” · Angarag Papon Mohanta Live Concert at Matia Anchalik Rongali Bihu, Goalpara',
      as: 'চিত্ৰ ০১ — “তোমাৰ কথা” · মাটিয়া আঞ্চলিক ৰঙালী বিহুৰ মঞ্চত অংগৰাগ পাপন মহন্তৰ লাইভ কনচাৰ্ট',
    },
  },
  artists: {
    chapterNum: { en: 'ii.', as: '২.' },
    chapterLabel: { en: 'On Our Stage', as: 'আমাৰ মঞ্চত' },
    headingPrefix: { en: 'The voices of ', as: 'মাটিয়া বিহুৰ ' },
    headingItalic: { en: 'Matia Bihu', as: 'নিমন্ত্ৰিত কণ্ঠ' },
    hint: {
      en: 'Hover or select any artist for stage notes',
      as: 'মঞ্চৰ স্মৃতি পঢ়িবলৈ যিকোনো শিল্পী বাছনি কৰক',
    },
    andManyMore: { en: 'And Many More…', as: 'আৰু বহুতো…' },
    andManyMoreNote: {
      en: 'Alongside generations of Goalpariya folk singers, Husori troupes, and invited Assamese artists in Matia, Goalpara, Assam since 1971.',
      as: '১৯৭১ চনৰ পৰা মাটিয়া, গোৱালপাৰা, অসমত গোৱালপৰীয়া লোকশিল্পী, হুঁচৰি দল আৰু বহুতো প্ৰখ্যাত কণ্ঠশিল্পীয়ে আমাৰ মঞ্চ শুৱনি কৰিছে।',
    },
  },
  moments: {
    chapterNum: { en: 'iii.', as: '৩.' },
    chapterLabel: { en: 'Archive', as: 'সংগ্ৰহালয়' },
    headingPrefix: { en: 'Rongali Bihu moments in ', as: 'মাটিয়া, অসমত ৰঙালী বিহুৰ ' },
    headingItalic: { en: 'Matia, Assam', as: 'মুহূৰ্তসমূহ' },
    allFilter: { en: 'All', as: 'সকলো' },
    framesWord: { en: 'frames', as: 'খন ছবি' },
    framePrefix: { en: 'Fr.', as: 'ছবি' },
    closeLightbox: { en: 'Close', as: 'বন্ধ কৰক' },
    previousPhoto: { en: 'Previous photograph', as: 'পূৰ্বৰ ছবি' },
    nextPhoto: { en: 'Next photograph', as: 'পৰৱৰ্তী ছবি' },
    reelsTitle: { en: 'Reels from the stage', as: 'মঞ্চৰ ৰীলছ্' },
    reelsBadge: { en: 'Reels', as: 'ৰীলছ্' },
    reelsHandle: '@matiaanchalikrongalibihu',
    openOnInstagram: { en: 'Open on Instagram', as: 'ইনষ্টাগ্ৰামত চাওক' },
    scrollPrevReels: { en: 'Scroll previous reels', as: 'পূৰ্বৰ ৰীলছ্ চাওক' },
    scrollNextReels: { en: 'Scroll next reels', as: 'পৰৱৰ্তী ৰীলছ্ চাওক' },
    stillsHeading: { en: 'Photographic archive', as: 'আলোকচিত্ৰ সংগ্ৰহ' },
  },
  committee: {
    chapterNum: { en: 'iv.', as: '৪.' },
    chapterLabel: { en: 'Committee', as: 'সমিতি' },
    headingPrefix: { en: 'The people ', as: 'মাটিয়া বিহুৰ আঁতত থকা ' },
    headingItalic: { en: 'behind Matia Bihu', as: 'মানুহখিনি' },
    subtitle: {
      en: 'Organizing office-bearers stewarding Matia Anchalik Rongali Bihu Sanmilani in Matia, Goalpara, Assam.',
      as: 'মাটিয়া, গোৱালপাৰা, অসমত মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী পৰিচালনা কৰা বিষয়ববীয়াসকল।',
    },
  },
  faq: {
    chapterNum: { en: 'v.', as: '৫.' },
    chapterLabel: { en: 'FAQ', as: 'প্ৰশ্নোত্তৰ' },
    headingPrefix: { en: 'Frequently asked ', as: 'মাটিয়া বিহু সম্পৰ্কীয় ' },
    headingItalic: { en: 'about Matia Bihu', as: 'সাধাৰণ প্ৰশ্ন' },
    items: [
      {
        id: 'faq-location',
        question: {
          en: 'Where is the Matia Anchalik Rongali Bihu Sanmilani held?',
          as: 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী ক’ত অনুষ্ঠিত হয়?',
        },
        answer: {
          en: 'In Matia, Goalpara, Assam.',
          as: 'মাটিয়া, গোৱালপাৰা, অসমত অনুষ্ঠিত হয়।',
        },
      },
      {
        id: 'faq-programs',
        question: {
          en: 'What programs are featured at Matia Bihu?',
          as: 'মাটিয়া বিহুত কি কি কাৰ্যসূচী অনুষ্ঠিত হয়?',
        },
        answer: {
          en: 'Rongali Bihu cultural nights, Husori troupes, Bihu dance competitions, and invited Assamese artists.',
          as: 'ৰঙালী বিহুৰ সাংস্কৃতিক নিশা, হুঁচৰি দল, বিহু নৃত্য প্ৰতিযোগিতা আৰু অসমৰ নিমন্ত্ৰিত শিল্পীসকলৰ পৰিৱেশন।',
        },
      },
    ],
  },
  footer: {
    kicker: { en: 'See you this Bohag', as: 'এই বহাগত লগ পাম' },
    headingPrefix: { en: 'Experience the ', as: 'মাটিয়াত অনুভৱ কৰক ' },
    headingItalic: { en: 'spirit of Bohag', as: 'বহাগৰ প্ৰাণস্পন্দন' },
    headingSuffix: { en: ' in Matia.', as: '।' },
    instagram: { en: 'Instagram', as: 'ইনষ্টাগ্ৰাম' },
    whatsapp: { en: 'WhatsApp', as: 'হোৱাটছএপ' },
    donate: { en: 'Donate (UPI)', as: 'বৰঙণি (UPI)' },
    copyright: {
      en: 'Matia Anchalik Rongali Bihu Sanmilani',
      as: 'মাটিয়া আঞ্চলিক ৰঙালী বিহু সন্মিলনী',
    },
    place: { en: 'Matia, Goalpara, Assam', as: 'মাটিয়া, গোৱালপাৰা, অসম' },
    established: { en: 'Est. 1971', as: 'স্থাপিত ১৯৭১' },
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
