export type CalendarYear = 2026 | 2027;
export type TithiType = 'purnima' | 'amavasya' | 'ekadashi';
export type FestivalCategory = 'bihu' | 'sanmilani' | 'cultural' | 'religious' | 'public';

export interface CalendarEvent {
  nameEn: string;
  nameAs: string;
  category: FestivalCategory;
  isHoliday?: boolean;
}

export interface TithiEntry {
  type: TithiType;
  labelEn: string;
  labelAs: string;
}

export interface AssameseDayCell {
  isoDate: string;
  year: CalendarYear;
  monthIndex: number; // 0..11
  day: number; // 1..31
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  assameseDay: number; // 1..32
  assameseDayAs: string;
  assameseMonthIndex: number; // 0 = Bohag .. 11 = Chot
  assameseMonthEn: string;
  assameseMonthAs: string;
  bhaskarabdaYear: number;
  bhaskarabdaYearAs: string;
  isSankranti: boolean;
  isRongaliBihuSanmilani: boolean;
  tithi?: TithiEntry;
  events: CalendarEvent[];
  isHoliday: boolean;
}

export interface CalendarMonthData {
  year: CalendarYear;
  monthIndex: number;
  nameEn: string;
  nameAs: string;
  shortEn: string;
  assameseSpanAs: string;
  assameseSpanEn: string;
  bhaskarabdaSpanAs: string;
  bhaskarabdaSpanEn: string;
  firstWeekday: number;
  days: AssameseDayCell[];
  sankrantiDay?: AssameseDayCell;
}

export interface KeyFestivalSummary {
  isoDate: string;
  monthIndex: number;
  day: number;
  dateShortEn: string;
  dateShortAs: string;
  assameseDateAs: string;
  nameEn: string;
  nameAs: string;
  category: FestivalCategory;
}

export interface CalendarYearData {
  year: CalendarYear;
  bhaskarabdaEn: string;
  bhaskarabdaAs: string;
  months: CalendarMonthData[];
  keyFestivals: KeyFestivalSummary[];
}

const ASSAMESE_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toAssameseDigits(input: number | string): string {
  return String(input).replace(/[0-9]/g, (d) => ASSAMESE_DIGITS[Number(d)]);
}

export const ASSAMESE_MONTHS: ReadonlyArray<{ en: string; as: string }> = [
  { en: 'Bohag', as: "ব'হাগ" },
  { en: 'Jeth', as: 'জেঠ' },
  { en: 'Ahar', as: 'আহাৰ' },
  { en: 'Xaon', as: 'শাওণ' },
  { en: 'Bhado', as: 'ভাদ' },
  { en: 'Ahin', as: 'আহিন' },
  { en: 'Kati', as: 'কাতি' },
  { en: 'Aghon', as: 'আঘোণ' },
  { en: 'Puh', as: 'পুহ' },
  { en: 'Magh', as: 'মাঘ' },
  { en: 'Phagun', as: 'ফাগুন' },
  { en: 'Chot', as: "চ'ত" },
];

export const GREGORIAN_MONTHS: ReadonlyArray<{ en: string; shortEn: string; as: string }> = [
  { en: 'January', shortEn: 'Jan', as: 'জানুৱাৰী' },
  { en: 'February', shortEn: 'Feb', as: 'ফেব্ৰুৱাৰী' },
  { en: 'March', shortEn: 'Mar', as: 'মাৰ্চ' },
  { en: 'April', shortEn: 'Apr', as: 'এপ্ৰিল' },
  { en: 'May', shortEn: 'May', as: 'মে’' },
  { en: 'June', shortEn: 'Jun', as: 'জুন' },
  { en: 'July', shortEn: 'Jul', as: 'জুলাই' },
  { en: 'August', shortEn: 'Aug', as: 'আগষ্ট' },
  { en: 'September', shortEn: 'Sep', as: 'ছেপ্টেম্বৰ' },
  { en: 'October', shortEn: 'Oct', as: 'অক্টোবৰ' },
  { en: 'November', shortEn: 'Nov', as: 'নৱেম্বৰ' },
  { en: 'December', shortEn: 'Dec', as: 'ডিচেম্বৰ' },
];

export const WEEKDAYS: ReadonlyArray<{
  en: string;
  shortEn: string;
  narrowEn: string;
  as: string;
  shortAs: string;
}> = [
  { en: 'Sunday', shortEn: 'Sun', narrowEn: 'Su', as: 'দেওবাৰ', shortAs: 'দেও' },
  { en: 'Monday', shortEn: 'Mon', narrowEn: 'Mo', as: 'সোমবাৰ', shortAs: 'সোম' },
  { en: 'Tuesday', shortEn: 'Tue', narrowEn: 'Tu', as: 'মঙলবাৰ', shortAs: 'মঙল' },
  { en: 'Wednesday', shortEn: 'Wed', narrowEn: 'We', as: 'বুধবাৰ', shortAs: 'বুধ' },
  { en: 'Thursday', shortEn: 'Thu', narrowEn: 'Th', as: 'বৃহস্পতিবাৰ', shortAs: 'বৃহঃ' },
  { en: 'Friday', shortEn: 'Fri', narrowEn: 'Fr', as: 'শুক্ৰবাৰ', shortAs: 'শুক্ৰ' },
  { en: 'Saturday', shortEn: 'Sat', narrowEn: 'Sa', as: 'শনিবাৰ', shortAs: 'শনি' },
];

interface SankrantiTransition {
  monthIndex: number; // Gregorian month 0..11
  day: number; // Gregorian day when Assamese day = 1
  assameseMonthIndex: number; // 0=Bohag .. 11=Chot
  bhaskarabdaYear: number;
}

interface YearSpec {
  year: CalendarYear;
  bhaskarabdaEn: string;
  bhaskarabdaAs: string;
  jan1AssameseDay: number;
  jan1AssameseMonthIndex: number;
  jan1BhaskarabdaYear: number;
  sankrantis: SankrantiTransition[];
  tithis: Record<string, TithiEntry>;
  events: Record<string, CalendarEvent[]>;
  pdfKeyFestivalDates: string[];
}

const YEAR_SPECS: Record<CalendarYear, YearSpec> = {
  2026: {
    year: 2026,
    bhaskarabdaEn: '1432–1433',
    bhaskarabdaAs: '১৪৩২–১৪৩৩',
    jan1AssameseDay: 16,
    jan1AssameseMonthIndex: 8, // Puh
    jan1BhaskarabdaYear: 1432,
    sankrantis: [
      { monthIndex: 0, day: 15, assameseMonthIndex: 9, bhaskarabdaYear: 1432 }, // 15 Jan: 1 Magh
      { monthIndex: 1, day: 14, assameseMonthIndex: 10, bhaskarabdaYear: 1432 }, // 14 Feb: 1 Phagun
      { monthIndex: 2, day: 16, assameseMonthIndex: 11, bhaskarabdaYear: 1432 }, // 16 Mar: 1 Chot
      { monthIndex: 3, day: 15, assameseMonthIndex: 0, bhaskarabdaYear: 1433 }, // 15 Apr: 1 Bohag (1433)
      { monthIndex: 4, day: 16, assameseMonthIndex: 1, bhaskarabdaYear: 1433 }, // 16 May: 1 Jeth
      { monthIndex: 5, day: 16, assameseMonthIndex: 2, bhaskarabdaYear: 1433 }, // 16 Jun: 1 Ahar
      { monthIndex: 6, day: 18, assameseMonthIndex: 3, bhaskarabdaYear: 1433 }, // 18 Jul: 1 Xaon
      { monthIndex: 7, day: 19, assameseMonthIndex: 4, bhaskarabdaYear: 1433 }, // 19 Aug: 1 Bhado
      { monthIndex: 8, day: 19, assameseMonthIndex: 5, bhaskarabdaYear: 1433 }, // 19 Sep: 1 Ahin
      { monthIndex: 9, day: 19, assameseMonthIndex: 6, bhaskarabdaYear: 1433 }, // 19 Oct: 1 Kati
      { monthIndex: 10, day: 18, assameseMonthIndex: 7, bhaskarabdaYear: 1433 }, // 18 Nov: 1 Aghon
      { monthIndex: 11, day: 17, assameseMonthIndex: 8, bhaskarabdaYear: 1433 }, // 17 Dec: 1 Puh
    ],
    tithis: {
      // Purnima
      '2026-01-03': { type: 'purnima', labelEn: 'Poush Purnima', labelAs: 'পৌষ পূৰ্ণিমা' },
      '2026-02-01': { type: 'purnima', labelEn: 'Maghi Purnima', labelAs: 'মাঘী পূৰ্ণিমা' },
      '2026-03-03': { type: 'purnima', labelEn: 'Doul Purnima', labelAs: 'দৌল পূৰ্ণিমা' },
      '2026-04-02': { type: 'purnima', labelEn: 'Chaitra Purnima', labelAs: 'চ’ত পূৰ্ণিমা' },
      '2026-05-01': { type: 'purnima', labelEn: 'Buddha Purnima', labelAs: 'বুদ্ধ পূৰ্ণিমা' },
      '2026-05-31': { type: 'purnima', labelEn: 'Jeth Purnima', labelAs: 'জেঠ পূৰ্ণিমা' },
      '2026-06-29': { type: 'purnima', labelEn: 'Snan Purnima', labelAs: 'স্নান পূৰ্ণিমা' },
      '2026-07-29': { type: 'purnima', labelEn: 'Guru Purnima', labelAs: 'গুৰু পূৰ্ণিমা' },
      '2026-08-28': { type: 'purnima', labelEn: 'Rakhi Purnima', labelAs: 'ৰাখী পূৰ্ণিমা' },
      '2026-09-26': { type: 'purnima', labelEn: 'Bhado Purnima', labelAs: 'ভাদ পূৰ্ণিমা' },
      '2026-10-25': { type: 'purnima', labelEn: 'Lakshmi Purnima', labelAs: 'লক্ষ্মী পূৰ্ণিমা' },
      '2026-11-24': { type: 'purnima', labelEn: 'Raas Purnima', labelAs: 'ৰাস পূৰ্ণিমা' },
      '2026-12-24': { type: 'purnima', labelEn: 'Aghon Purnima', labelAs: 'আঘোণী পূৰ্ণিমা' },
      // Amavasya
      '2026-01-18': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-02-17': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-03-19': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-04-17': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-05-16': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-06-15': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-07-14': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-08-12': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2026-09-11': { type: 'amavasya', labelEn: 'Kushagrahani Amavasya', labelAs: 'কুশগ্ৰহণী অমাৱস্যা' },
      '2026-10-10': { type: 'amavasya', labelEn: 'Mahalaya Amavasya', labelAs: 'মহালয়া অমাৱস্যা' },
      '2026-11-08': { type: 'amavasya', labelEn: 'Dipawali Amavasya', labelAs: 'দীপাৱলী অমাৱস্যা' },
      '2026-12-08': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      // Ekadashi
      '2026-01-14': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-01-29': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-02-13': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-02-27': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-03-15': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-03-29': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-04-13': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-04-27': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-05-13': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-05-27': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-06-11': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-06-25': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-07-10': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-07-25': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-08-09': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-08-23': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-09-07': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-09-22': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-10-06': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-10-22': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-11-05': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-11-20': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
      '2026-12-04': { type: 'ekadashi', labelEn: 'Krishna Ekadashi', labelAs: 'একাদশী' },
      '2026-12-20': { type: 'ekadashi', labelEn: 'Shukla Ekadashi', labelAs: 'একাদশী' },
    },
    events: {
      '2026-01-01': [{ nameEn: "New Year's Day", nameAs: 'ইংৰাজী নৱবৰ্ষ', category: 'public' }],
      '2026-01-14': [
        { nameEn: 'Bhogali Bihu Uruka', nameAs: 'ভোগালী বিহু উৰুকা', category: 'bihu', isHoliday: true },
      ],
      '2026-01-15': [
        { nameEn: 'Magh Bihu / Bhogali Bihu', nameAs: 'মাঘ বিহু / ভোগালী বিহু', category: 'bihu', isHoliday: true },
      ],
      '2026-01-17': [
        { nameEn: 'Silpi Divas', nameAs: 'শিল্পী দিৱস', category: 'cultural', isHoliday: true },
      ],
      '2026-01-23': [
        { nameEn: 'Saraswati Puja & Netaji Jayanti', nameAs: 'সৰস্বতী পূজা আৰু নেতাজী জয়ন্তী', category: 'religious', isHoliday: true },
      ],
      '2026-01-26': [
        { nameEn: 'Republic Day', nameAs: 'গণৰাজ্য দিৱস', category: 'public', isHoliday: true },
      ],
      '2026-01-31': [
        { nameEn: 'Me-Dam-Me-Phi', nameAs: 'মে-ডাম-মে-ফি', category: 'cultural', isHoliday: true },
      ],
      '2026-02-15': [
        { nameEn: 'Maha Shivaratri', nameAs: 'মহা শিৱৰাত্ৰি', category: 'religious', isHoliday: true },
      ],
      '2026-03-03': [
        { nameEn: 'Doul Purnima / Holi', nameAs: 'দৌল পূৰ্ণিমা / ফাকুৱা', category: 'religious', isHoliday: true },
      ],
      '2026-03-21': [
        { nameEn: 'Eid-ul-Fitr', nameAs: 'ঈদ-উল-ফিতৰ', category: 'religious', isHoliday: true },
      ],
      '2026-04-03': [
        { nameEn: 'Good Friday', nameAs: 'গুড ফ্ৰাইডে', category: 'religious', isHoliday: true },
      ],
      '2026-04-14': [
        { nameEn: 'Goru Bihu (Uruka)', nameAs: 'গৰু বিহু (উৰুকা)', category: 'bihu', isHoliday: true },
        { nameEn: 'Dr. B.R. Ambedkar Jayanti', nameAs: 'ড° বি আৰ আম্বেদকাৰ জয়ন্তী', category: 'public' },
      ],
      '2026-04-15': [
        { nameEn: 'Bohag Bihu / Rongali Bihu (Manuh Bihu)', nameAs: "ব'হাগ বিহু / ৰঙালী বিহু (মানুহ বিহু)", category: 'bihu', isHoliday: true },
      ],
      '2026-04-16': [
        { nameEn: 'Gosai Bihu', nameAs: 'গোঁসাই বিহু', category: 'bihu', isHoliday: true },
      ],
      '2026-05-01': [
        { nameEn: 'May Day & Buddha Purnima', nameAs: 'মে’ দিৱস আৰু বুদ্ধ পূৰ্ণিমা', category: 'public', isHoliday: true },
      ],
      '2026-05-27': [
        { nameEn: 'Eid-ul-Adha', nameAs: 'ঈদ-উল-আজহা', category: 'religious', isHoliday: true },
      ],
      '2026-06-22': [
        { nameEn: 'Ambubachi Pravritti (Kamakhya)', nameAs: 'অম্বুবাচী প্ৰবৃত্তি (কামাখ্যা)', category: 'cultural' },
      ],
      '2026-06-26': [
        { nameEn: 'Ambubachi Nivritti', nameAs: 'অম্বুবাচী নিবৃত্তি', category: 'cultural' },
        { nameEn: 'Muharram', nameAs: 'মহৰম', category: 'religious', isHoliday: true },
      ],
      '2026-07-16': [
        { nameEn: 'Jagannath Rath Yatra', nameAs: 'জগন্নাথ ৰথ যাত্ৰা', category: 'religious', isHoliday: true },
      ],
      '2026-07-29': [
        { nameEn: 'Guru Purnima', nameAs: 'গুৰু পূৰ্ণিমা', category: 'religious' },
      ],
      '2026-08-15': [
        { nameEn: 'Independence Day', nameAs: 'স্বাধীনতা দিৱস', category: 'public', isHoliday: true },
      ],
      '2026-08-26': [
        { nameEn: 'Eid-e-Milad', nameAs: 'ঈদ-এ-মিলাদ', category: 'religious', isHoliday: true },
      ],
      '2026-08-28': [
        { nameEn: 'Raksha Bandhan', nameAs: 'ৰক্ষা বন্ধন', category: 'cultural' },
      ],
      '2026-09-04': [
        { nameEn: 'Janmashtami', nameAs: 'জন্মাষ্টমী', category: 'religious', isHoliday: true },
      ],
      '2026-09-05': [
        { nameEn: "Teachers' Day", nameAs: 'শিক্ষক দিৱস', category: 'cultural' },
      ],
      '2026-09-14': [
        { nameEn: 'Ganesh Chaturthi', nameAs: 'গণেশ চতুৰ্থী', category: 'religious', isHoliday: true },
      ],
      '2026-09-17': [
        { nameEn: 'Vishwakarma Puja', nameAs: 'বিশ্বকৰ্মা পূজা', category: 'religious', isHoliday: true },
      ],
      '2026-10-02': [
        { nameEn: 'Gandhi Jayanti', nameAs: 'গান্ধী জয়ন্তী', category: 'public', isHoliday: true },
      ],
      '2026-10-10': [
        { nameEn: 'Mahalaya', nameAs: 'মহালয়া', category: 'religious' },
      ],
      '2026-10-17': [
        { nameEn: 'Durga Puja — Maha Saptami', nameAs: 'দুৰ্গা পূজা — মহা সপ্তমী', category: 'religious', isHoliday: true },
      ],
      '2026-10-18': [
        { nameEn: 'Kati Bihu / Kongali Bihu', nameAs: 'কাতি বিহু / কঙালী বিহু', category: 'bihu', isHoliday: true },
        { nameEn: 'Durga Puja — Maha Ashtami', nameAs: 'দুৰ্গা পূজা — মহা অষ্টমী', category: 'religious', isHoliday: true },
      ],
      '2026-10-19': [
        { nameEn: 'Durga Puja — Maha Navami', nameAs: 'দুৰ্গা পূজা — মহা নৱমী', category: 'religious', isHoliday: true },
      ],
      '2026-10-20': [
        { nameEn: 'Vijaya Dashami', nameAs: 'বিজয়া দশমী', category: 'religious', isHoliday: true },
      ],
      '2026-10-25': [
        { nameEn: 'Kojagari Lakshmi Puja', nameAs: 'লক্ষ্মী পূজা', category: 'religious', isHoliday: true },
      ],
      '2026-11-08': [
        { nameEn: 'Kali Puja / Diwali', nameAs: 'কালী পূজা / দীপাৱলী', category: 'religious', isHoliday: true },
      ],
      '2026-11-24': [
        { nameEn: 'Lachit Divas', nameAs: 'লাচিত দিৱস', category: 'cultural', isHoliday: true },
        { nameEn: 'Raas Purnima & Guru Nanak Jayanti', nameAs: 'ৰাস পূৰ্ণিমা আৰু গুৰু নানক জয়ন্তী', category: 'religious', isHoliday: true },
      ],
      '2026-12-02': [
        { nameEn: 'Asom Diwas (Sukapha Divas)', nameAs: 'অসম দিৱস (চুকাফা দিৱস)', category: 'cultural', isHoliday: true },
      ],
      '2026-12-25': [
        { nameEn: 'Christmas Day', nameAs: 'বৰদিন', category: 'public', isHoliday: true },
      ],
    },
    pdfKeyFestivalDates: [
      '2026-01-15',
      '2026-01-17',
      '2026-01-23',
      '2026-01-31',
      '2026-03-03',
      '2026-04-14',
      '2026-04-15',
      '2026-06-22',
      '2026-08-15',
      '2026-10-18',
      '2026-10-20',
      '2026-11-08',
      '2026-11-24',
      '2026-12-02',
    ],
  },

  2027: {
    year: 2027,
    bhaskarabdaEn: '1433–1434',
    bhaskarabdaAs: '১৪৩৩–১৪৩৪',
    jan1AssameseDay: 16,
    jan1AssameseMonthIndex: 8, // Puh
    jan1BhaskarabdaYear: 1433,
    sankrantis: [
      { monthIndex: 0, day: 15, assameseMonthIndex: 9, bhaskarabdaYear: 1433 }, // 15 Jan: 1 Magh
      { monthIndex: 1, day: 14, assameseMonthIndex: 10, bhaskarabdaYear: 1433 }, // 14 Feb: 1 Phagun
      { monthIndex: 2, day: 16, assameseMonthIndex: 11, bhaskarabdaYear: 1433 }, // 16 Mar: 1 Chot
      { monthIndex: 3, day: 15, assameseMonthIndex: 0, bhaskarabdaYear: 1434 }, // 15 Apr: 1 Bohag (1434)
      { monthIndex: 4, day: 16, assameseMonthIndex: 1, bhaskarabdaYear: 1434 }, // 16 May: 1 Jeth
      { monthIndex: 5, day: 16, assameseMonthIndex: 2, bhaskarabdaYear: 1434 }, // 16 Jun: 1 Ahar
      { monthIndex: 6, day: 18, assameseMonthIndex: 3, bhaskarabdaYear: 1434 }, // 18 Jul: 1 Xaon
      { monthIndex: 7, day: 18, assameseMonthIndex: 4, bhaskarabdaYear: 1434 }, // 18 Aug: 1 Bhado
      { monthIndex: 8, day: 18, assameseMonthIndex: 5, bhaskarabdaYear: 1434 }, // 18 Sep: 1 Ahin
      { monthIndex: 9, day: 19, assameseMonthIndex: 6, bhaskarabdaYear: 1434 }, // 19 Oct: 1 Kati
      { monthIndex: 10, day: 18, assameseMonthIndex: 7, bhaskarabdaYear: 1434 }, // 18 Nov: 1 Aghon
      { monthIndex: 11, day: 17, assameseMonthIndex: 8, bhaskarabdaYear: 1434 }, // 17 Dec: 1 Puh
    ],
    tithis: {
      // Purnima
      '2027-01-22': { type: 'purnima', labelEn: 'Poush Purnima', labelAs: 'পৌষ পূৰ্ণিমা' },
      '2027-02-20': { type: 'purnima', labelEn: 'Maghi Purnima', labelAs: 'মাঘী পূৰ্ণিমা' },
      '2027-03-22': { type: 'purnima', labelEn: 'Doul Purnima', labelAs: 'দৌল পূৰ্ণিমা' },
      '2027-04-20': { type: 'purnima', labelEn: 'Bohagi Purnima', labelAs: "ব'হাগী পূৰ্ণিমা" },
      '2027-05-20': { type: 'purnima', labelEn: 'Buddha Purnima', labelAs: 'বুদ্ধ পূৰ্ণিমা' },
      '2027-06-19': { type: 'purnima', labelEn: 'Snan Purnima', labelAs: 'স্নান পূৰ্ণিমা' },
      '2027-07-18': { type: 'purnima', labelEn: 'Guru Purnima', labelAs: 'গুৰু পূৰ্ণিমা' },
      '2027-08-17': { type: 'purnima', labelEn: 'Rakhi Purnima', labelAs: 'ৰাখী পূৰ্ণিমা' },
      '2027-09-16': { type: 'purnima', labelEn: 'Bhado Purnima', labelAs: 'ভাদ পূৰ্ণিমা' },
      '2027-10-15': { type: 'purnima', labelEn: 'Lakshmi Purnima', labelAs: 'লক্ষ্মী পূৰ্ণিমা' },
      '2027-11-14': { type: 'purnima', labelEn: 'Raas Purnima', labelAs: 'ৰাস পূৰ্ণিমা' },
      '2027-12-13': { type: 'purnima', labelEn: 'Aghoni Purnima', labelAs: 'আঘোণী পূৰ্ণিমা' },
      // Amavasya
      '2027-01-07': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-02-06': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-03-08': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-04-07': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-05-06': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-06-04': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-07-04': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-08-02': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-08-31': { type: 'amavasya', labelEn: 'Kushagrahani Amavasya', labelAs: 'কুশগ্ৰহণী অমাৱস্যা' },
      '2027-09-30': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-10-29': { type: 'amavasya', labelEn: 'Dipawali Amavasya', labelAs: 'দীপাৱলী অমাৱস্যা' },
      '2027-11-28': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      '2027-12-27': { type: 'amavasya', labelEn: 'Amavasya', labelAs: 'অমাৱস্যা' },
      // Ekadashi
      '2027-01-03': { type: 'ekadashi', labelEn: 'Saphala Ekadashi', labelAs: 'সফলা একাদশী' },
      '2027-01-18': { type: 'ekadashi', labelEn: 'Smarta Ekadashi', labelAs: 'স্মাৰ্ত একাদশী' },
      '2027-01-19': { type: 'ekadashi', labelEn: 'Putrada Ekadashi', labelAs: 'পুত্ৰদা একাদশী' },
      '2027-02-02': { type: 'ekadashi', labelEn: 'Shattila Ekadashi', labelAs: 'ষট্‌তিলা একাদশী' },
      '2027-02-17': { type: 'ekadashi', labelEn: 'Bhaimi Ekadashi', labelAs: 'ভৈমী একাদশী' },
      '2027-03-04': { type: 'ekadashi', labelEn: 'Vijaya Ekadashi', labelAs: 'বিজয়া একাদশী' },
      '2027-03-18': { type: 'ekadashi', labelEn: 'Amalaki Ekadashi', labelAs: 'আমলকী একাদশী' },
      '2027-04-02': { type: 'ekadashi', labelEn: 'Papamochani Ekadashi', labelAs: 'পাপমোচনী একাদশী' },
      '2027-04-17': { type: 'ekadashi', labelEn: 'Kamada Ekadashi', labelAs: 'কামদা একাদশী' },
      '2027-05-02': { type: 'ekadashi', labelEn: 'Varuthini Ekadashi', labelAs: 'বৰূথিনী একাদশী' },
      '2027-05-16': { type: 'ekadashi', labelEn: 'Mohini Ekadashi', labelAs: 'মোহিনী একাদশী' },
      '2027-06-01': { type: 'ekadashi', labelEn: 'Apara Ekadashi', labelAs: 'অপৰা একাদশী' },
      '2027-06-14': { type: 'ekadashi', labelEn: 'Nirjala Ekadashi', labelAs: 'নিৰ্জলা একাদশী' },
      '2027-06-30': { type: 'ekadashi', labelEn: 'Yogini Ekadashi', labelAs: 'যোগিনী একাদশী' },
      '2027-07-14': { type: 'ekadashi', labelEn: 'Devshayani Ekadashi', labelAs: 'দেৱশয়নী একাদশী' },
      '2027-07-29': { type: 'ekadashi', labelEn: 'Kamika Ekadashi', labelAs: 'কামিকা একাদশী' },
      '2027-07-30': { type: 'ekadashi', labelEn: 'Vaishnava Kamika Ekadashi', labelAs: 'বৈষ্ণৱ কামিকা একাদশী' },
      '2027-08-12': { type: 'ekadashi', labelEn: 'Pavitraropana Ekadashi', labelAs: 'পৱিত্ৰাৰোপণ একাদশী' },
      '2027-08-28': { type: 'ekadashi', labelEn: 'Annada Ekadashi', labelAs: 'অন্নদা একাদশী' },
      '2027-09-11': { type: 'ekadashi', labelEn: 'Parshva Ekadashi', labelAs: 'পাৰ্শ্ব একাদশী' },
      '2027-09-26': { type: 'ekadashi', labelEn: 'Indira Ekadashi', labelAs: 'ইন্দিৰা একাদশী' },
      '2027-10-11': { type: 'ekadashi', labelEn: 'Papankusha Ekadashi', labelAs: 'পাশাংকুশা একাদশী' },
      '2027-10-25': { type: 'ekadashi', labelEn: 'Rama Ekadashi (Smarta)', labelAs: 'ৰমা একাদশী' },
      '2027-10-26': { type: 'ekadashi', labelEn: 'Vaishnava Rama Ekadashi', labelAs: 'বৈষ্ণৱ ৰমা একাদশী' },
      '2027-11-10': { type: 'ekadashi', labelEn: 'Prabodhini Ekadashi', labelAs: 'প্ৰবোধিনী একাদশী' },
      '2027-11-24': { type: 'ekadashi', labelEn: 'Utpanna Ekadashi', labelAs: 'উৎপন্না একাদশী' },
      '2027-12-09': { type: 'ekadashi', labelEn: 'Mokshada Ekadashi', labelAs: 'মোক্ষদা একাদশী' },
      '2027-12-23': { type: 'ekadashi', labelEn: 'Saphala Ekadashi', labelAs: 'সফলা একাদশী' },
    },
    events: {
      '2027-01-01': [{ nameEn: "New Year's Day", nameAs: 'ইংৰাজী নৱবৰ্ষ', category: 'public' }],
      '2027-01-12': [{ nameEn: 'Swami Vivekananda Jayanti', nameAs: 'স্বামী বিবেকানন্দ জয়ন্তী', category: 'cultural' }],
      '2027-01-14': [
        { nameEn: 'Bhogali Bihu Uruka', nameAs: 'ভোগালী বিহু উৰুকা', category: 'bihu', isHoliday: true },
      ],
      '2027-01-15': [
        { nameEn: 'Magh Bihu / Bhogali Bihu', nameAs: 'মাঘ বিহু / ভোগালী বিহু', category: 'bihu', isHoliday: true },
      ],
      '2027-01-17': [
        { nameEn: 'Silpi Divas', nameAs: 'শিল্পী দিৱস', category: 'cultural', isHoliday: true },
      ],
      '2027-01-23': [
        { nameEn: 'Netaji Subhas Chandra Bose Jayanti', nameAs: 'নেতাজী জয়ন্তী', category: 'public', isHoliday: true },
      ],
      '2027-01-26': [
        { nameEn: 'Republic Day', nameAs: 'গণৰাজ্য দিৱস', category: 'public', isHoliday: true },
      ],
      '2027-01-30': [
        { nameEn: "Martyrs' Day", nameAs: 'শ্বহীদ দিৱস', category: 'public' },
      ],
      '2027-01-31': [
        { nameEn: 'Me-Dam-Me-Phi', nameAs: 'মে-ডাম-মে-ফি', category: 'cultural', isHoliday: true },
      ],
      '2027-02-11': [
        { nameEn: 'Saraswati Puja / Basant Panchami', nameAs: 'সৰস্বতী পূজা', category: 'religious', isHoliday: true },
      ],
      '2027-02-28': [
        { nameEn: 'National Science Day', nameAs: 'ৰাষ্ট্ৰীয় বিজ্ঞান দিৱস', category: 'cultural' },
      ],
      '2027-03-06': [
        { nameEn: 'Maha Shivaratri', nameAs: 'মহা শিৱৰাত্ৰি', category: 'religious', isHoliday: true },
      ],
      '2027-03-08': [
        { nameEn: "International Women's Day", nameAs: 'আন্তৰ্জাতিক নাৰী দিৱস', category: 'cultural' },
      ],
      '2027-03-10': [
        { nameEn: 'Eid-ul-Fitr', nameAs: 'ঈদ-উল-ফিতৰ', category: 'religious', isHoliday: true },
      ],
      '2027-03-22': [
        { nameEn: 'Doul Purnima / Holi', nameAs: 'দৌল পূৰ্ণিমা / ফাকুৱা', category: 'religious', isHoliday: true },
      ],
      '2027-03-26': [
        { nameEn: 'Good Friday', nameAs: 'গুড ফ্ৰাইডে', category: 'religious', isHoliday: true },
      ],
      '2027-03-28': [
        { nameEn: 'Easter Sunday', nameAs: 'ইষ্টাৰ ছানডে', category: 'religious' },
      ],
      '2027-04-14': [
        { nameEn: 'Goru Bihu (Uruka)', nameAs: 'গৰু বিহু (উৰুকা)', category: 'bihu', isHoliday: true },
        { nameEn: 'Dr. B.R. Ambedkar Jayanti', nameAs: 'ড° বি আৰ আম্বেদকাৰ জয়ন্তী', category: 'public' },
      ],
      '2027-04-15': [
        { nameEn: 'Bohag Bihu / Rongali Bihu (Manuh Bihu)', nameAs: "ব'হাগ বিহু / ৰঙালী বিহু (মানুহ বিহু)", category: 'bihu', isHoliday: true },
      ],
      '2027-04-16': [
        { nameEn: 'Gosai Bihu / Kutumba Bihu', nameAs: 'গোঁসাই বিহু', category: 'bihu', isHoliday: true },
      ],
      '2027-04-20': [
        { nameEn: 'Hanuman Jayanti', nameAs: 'হনুমান জয়ন্তী', category: 'religious' },
      ],
      '2027-04-25': [
        { nameEn: 'Mahavir Jayanti', nameAs: 'মহাবীৰ জয়ন্তী', category: 'religious', isHoliday: true },
      ],
      '2027-05-01': [
        { nameEn: 'May Day / Workers’ Day', nameAs: 'মে’ দিৱস', category: 'public', isHoliday: true },
      ],
      '2027-05-09': [
        { nameEn: 'Akshaya Tritiya & Rabindra Jayanti', nameAs: 'অক্ষয় তৃতীয়া আৰু ৰবীন্দ্ৰ জয়ন্তী', category: 'cultural' },
      ],
      '2027-05-17': [
        { nameEn: 'Eid-ul-Adha / Bakrid', nameAs: 'ঈদ-উল-আজহা', category: 'religious', isHoliday: true },
      ],
      '2027-05-20': [
        { nameEn: 'Buddha Purnima', nameAs: 'বুদ্ধ পূৰ্ণিমা', category: 'religious', isHoliday: true },
      ],
      '2027-06-05': [
        { nameEn: 'World Environment Day', nameAs: 'বিশ্ব পৰিৱেশ দিৱস', category: 'cultural' },
      ],
      '2027-06-15': [
        { nameEn: 'Muharram', nameAs: 'মহৰম', category: 'religious', isHoliday: true },
      ],
      '2027-06-19': [
        { nameEn: 'Jagannath Snan Yatra', nameAs: 'জগন্নাথ স্নান যাত্ৰা', category: 'religious' },
      ],
      '2027-06-21': [
        { nameEn: 'International Yoga Day', nameAs: 'আন্তৰ্জাতিক যোগ দিৱস', category: 'cultural' },
      ],
      '2027-06-22': [
        { nameEn: 'Ambubachi Pravritti (Kamakhya)', nameAs: 'অম্বুবাচী প্ৰবৃত্তি (কামাখ্যা)', category: 'cultural' },
      ],
      '2027-06-26': [
        { nameEn: 'Ambubachi Nivritti', nameAs: 'অম্বুবাচী নিবৃত্তি', category: 'cultural' },
      ],
      '2027-07-05': [
        { nameEn: 'Jagannath Rath Yatra', nameAs: 'জগন্নাথ ৰথ যাত্ৰা', category: 'religious', isHoliday: true },
      ],
      '2027-07-18': [
        { nameEn: 'Guru Purnima', nameAs: 'গুৰু পূৰ্ণিমা', category: 'religious' },
      ],
      '2027-08-15': [
        { nameEn: 'Independence Day & Eid-e-Milad', nameAs: 'স্বাধীনতা দিৱস আৰু ঈদ-এ-মিলাদ', category: 'public', isHoliday: true },
      ],
      '2027-08-17': [
        { nameEn: 'Raksha Bandhan', nameAs: 'ৰক্ষা বন্ধন', category: 'cultural' },
      ],
      '2027-08-25': [
        { nameEn: 'Janmashtami', nameAs: 'জন্মাষ্টমী', category: 'religious', isHoliday: true },
      ],
      '2027-09-04': [
        { nameEn: 'Ganesh Chaturthi', nameAs: 'গণেশ চতুৰ্থী', category: 'religious', isHoliday: true },
      ],
      '2027-09-05': [
        { nameEn: "Teachers' Day", nameAs: 'শিক্ষক দিৱস', category: 'cultural' },
      ],
      '2027-09-17': [
        { nameEn: 'Vishwakarma Puja', nameAs: 'বিশ্বকৰ্মা পূজা', category: 'religious', isHoliday: true },
      ],
      '2027-09-29': [
        { nameEn: 'Mahalaya', nameAs: 'মহালয়া', category: 'religious' },
      ],
      '2027-10-02': [
        { nameEn: 'Gandhi Jayanti', nameAs: 'গান্ধী জয়ন্তী', category: 'public', isHoliday: true },
      ],
      '2027-10-05': [
        { nameEn: 'Durga Puja — Maha Shashthi', nameAs: 'দুৰ্গা পূজা — মহা ষষ্ঠী', category: 'religious' },
      ],
      '2027-10-06': [
        { nameEn: 'Durga Puja — Maha Saptami', nameAs: 'দুৰ্গা পূজা — মহা সপ্তমী', category: 'religious', isHoliday: true },
      ],
      '2027-10-07': [
        { nameEn: 'Durga Puja — Maha Ashtami', nameAs: 'দুৰ্গা পূজা — মহা অষ্টমী', category: 'religious', isHoliday: true },
      ],
      '2027-10-09': [
        { nameEn: 'Durga Puja — Maha Navami', nameAs: 'দুৰ্গা পূজা — মহা নৱমী', category: 'religious', isHoliday: true },
      ],
      '2027-10-10': [
        { nameEn: 'Vijaya Dashami', nameAs: 'বিজয়া দশমী', category: 'religious', isHoliday: true },
      ],
      '2027-10-14': [
        { nameEn: 'Kojagari Lakshmi Puja', nameAs: 'লক্ষ্মী পূজা', category: 'religious', isHoliday: true },
      ],
      '2027-10-18': [
        { nameEn: 'Kati Bihu / Kongali Bihu', nameAs: 'কাতি বিহু / কঙালী বিহু', category: 'bihu', isHoliday: true },
      ],
      '2027-10-28': [
        { nameEn: 'Kali Puja', nameAs: 'কালী পূজা', category: 'religious', isHoliday: true },
      ],
      '2027-10-29': [
        { nameEn: 'Diwali / Deepavali', nameAs: 'দীপাৱলী', category: 'religious', isHoliday: true },
      ],
      '2027-10-31': [
        { nameEn: 'Bhatri Dwitiya', nameAs: 'ভাতৃ দ্বিতীয়া', category: 'cultural', isHoliday: true },
      ],
      '2027-11-04': [
        { nameEn: 'Chhath Puja', nameAs: 'ষট পূজা', category: 'religious', isHoliday: true },
      ],
      '2027-11-14': [
        { nameEn: 'Raas Purnima & Guru Nanak Jayanti', nameAs: 'ৰাস পূৰ্ণিমা আৰু গুৰু নানক জয়ন্তী', category: 'religious', isHoliday: true },
      ],
      '2027-11-24': [
        { nameEn: 'Lachit Divas', nameAs: 'লাচিত দিৱস', category: 'cultural', isHoliday: true },
      ],
      '2027-12-02': [
        { nameEn: 'Asom Diwas (Sukapha Divas)', nameAs: 'অসম দিৱস (চুকাফা দিৱস)', category: 'cultural', isHoliday: true },
      ],
      '2027-12-09': [
        { nameEn: 'Gita Jayanti', nameAs: 'গীতা জয়ন্তী', category: 'religious' },
      ],
      '2027-12-25': [
        { nameEn: 'Christmas Day', nameAs: 'বৰদিন', category: 'public', isHoliday: true },
      ],
    },
    pdfKeyFestivalDates: [
      '2027-01-15',
      '2027-01-17',
      '2027-01-31',
      '2027-02-11',
      '2027-03-22',
      '2027-04-14',
      '2027-04-15',
      '2027-06-22',
      '2027-08-15',
      '2027-10-10',
      '2027-10-18',
      '2027-10-29',
      '2027-11-24',
      '2027-12-02',
    ],
  },
};

function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

const CACHE: Partial<Record<CalendarYear, CalendarYearData>> = {};

export function getCalendarYearData(year: CalendarYear): CalendarYearData {
  const cached = CACHE[year];
  if (cached) return cached;

  const spec = YEAR_SPECS[year];
  const sankrantiMap = new Map<string, SankrantiTransition>();
  for (const s of spec.sankrantis) {
    sankrantiMap.set(formatIsoDate(year, s.monthIndex, s.day), s);
  }

  let currentAsDay = spec.jan1AssameseDay - 1;
  let currentAsMonthIndex = spec.jan1AssameseMonthIndex;
  let currentBhaskarabda = spec.jan1BhaskarabdaYear;

  const dayLookup = new Map<string, AssameseDayCell>();
  const months: CalendarMonthData[] = [];

  for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
    const totalDays = daysInMonth(year, monthIndex);
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const days: AssameseDayCell[] = [];
    let sankrantiDay: AssameseDayCell | undefined;

    for (let day = 1; day <= totalDays; day++) {
      const isoDate = formatIsoDate(year, monthIndex, day);
      const transition = sankrantiMap.get(isoDate);
      let isSankranti = false;

      if (transition) {
        currentAsDay = 1;
        currentAsMonthIndex = transition.assameseMonthIndex;
        currentBhaskarabda = transition.bhaskarabdaYear;
        isSankranti = true;
      } else {
        currentAsDay += 1;
      }

      const isRongaliBihuSanmilani = monthIndex === 3 && day >= 14 && day <= 20;
      const baseEvents = spec.events[isoDate] ? [...spec.events[isoDate]] : [];
      const tithi = spec.tithis[isoDate];
      const dayOfWeek = new Date(year, monthIndex, day).getDay();
      const asMonth = ASSAMESE_MONTHS[currentAsMonthIndex];
      const isHoliday = baseEvents.some((e) => e.isHoliday);

      const cell: AssameseDayCell = {
        isoDate,
        year,
        monthIndex,
        day,
        dayOfWeek,
        assameseDay: currentAsDay,
        assameseDayAs: toAssameseDigits(currentAsDay),
        assameseMonthIndex: currentAsMonthIndex,
        assameseMonthEn: asMonth.en,
        assameseMonthAs: asMonth.as,
        bhaskarabdaYear: currentBhaskarabda,
        bhaskarabdaYearAs: toAssameseDigits(currentBhaskarabda),
        isSankranti,
        isRongaliBihuSanmilani,
        tithi,
        events: baseEvents,
        isHoliday,
      };

      if (isSankranti) {
        sankrantiDay = cell;
      }

      days.push(cell);
      dayLookup.set(isoDate, cell);
    }

    const firstCell = days[0];
    const lastCell = days[days.length - 1];
    const assameseSpanAs =
      firstCell.assameseMonthAs === lastCell.assameseMonthAs
        ? firstCell.assameseMonthAs
        : `${firstCell.assameseMonthAs} – ${lastCell.assameseMonthAs}`;
    const assameseSpanEn =
      firstCell.assameseMonthEn === lastCell.assameseMonthEn
        ? firstCell.assameseMonthEn
        : `${firstCell.assameseMonthEn} – ${lastCell.assameseMonthEn}`;
    const bhaskarabdaSpanAs =
      firstCell.bhaskarabdaYear === lastCell.bhaskarabdaYear
        ? firstCell.bhaskarabdaYearAs
        : `${firstCell.bhaskarabdaYearAs}–${lastCell.bhaskarabdaYearAs}`;
    const bhaskarabdaSpanEn =
      firstCell.bhaskarabdaYear === lastCell.bhaskarabdaYear
        ? String(firstCell.bhaskarabdaYear)
        : `${firstCell.bhaskarabdaYear}–${lastCell.bhaskarabdaYear}`;

    const gregMonth = GREGORIAN_MONTHS[monthIndex];
    months.push({
      year,
      monthIndex,
      nameEn: gregMonth.en,
      nameAs: gregMonth.as,
      shortEn: gregMonth.shortEn,
      assameseSpanAs,
      assameseSpanEn,
      bhaskarabdaSpanAs,
      bhaskarabdaSpanEn,
      firstWeekday,
      days,
      sankrantiDay,
    });
  }

  const keyFestivals: KeyFestivalSummary[] = spec.pdfKeyFestivalDates
    .map((isoDate) => {
      const cell = dayLookup.get(isoDate);
      if (!cell || cell.events.length === 0) return null;
      const primary = cell.events[0];
      const greg = GREGORIAN_MONTHS[cell.monthIndex];
      return {
        isoDate,
        monthIndex: cell.monthIndex,
        day: cell.day,
        dateShortEn: `${cell.day} ${greg.shortEn}`,
        dateShortAs: `${toAssameseDigits(cell.day)} ${greg.as}`,
        assameseDateAs: `${cell.assameseDayAs} ${cell.assameseMonthAs}`,
        nameEn: primary.nameEn,
        nameAs: primary.nameAs,
        category: primary.category,
      };
    })
    .filter((item): item is KeyFestivalSummary => item !== null);

  const result: CalendarYearData = {
    year,
    bhaskarabdaEn: spec.bhaskarabdaEn,
    bhaskarabdaAs: spec.bhaskarabdaAs,
    months,
    keyFestivals,
  };

  CACHE[year] = result;
  return result;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  return formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}
