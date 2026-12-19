export type LibrarySubjectId =
  | 'computer-science'
  | 'medicine'
  | 'physical-therapy'
  | 'business'
  | 'economics';

export interface LibrarySubjectMeta {
  id: LibrarySubjectId;
  name: string;
  monogram: string;
  accentLight: string;
  accentDark: string;
  softBgLight: string;
  softBgDark: string;
}

export interface LibraryBook {
  id: string;
  bookCode: string;
  title: string;
  author: string;
  subjectId: LibrarySubjectId;
  subjectLabel: string;
  year: number;
  edition: string;
  pages: number;
  language: 'EN' | 'AR';
  callNumber: string;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  isNewArrival?: boolean;
  coverPalette: {
    from: string;
    via: string;
    to: string;
    accent: string;
  };
}

export const LIBRARY_STATS = [
  { label: 'Titles', value: '350+' },
  { label: 'Copies', value: '322+' },
  { label: 'Patrons', value: '624+' },
  { label: 'Subjects', value: '5' },
] as const;

export const LIBRARY_SUBJECTS: LibrarySubjectMeta[] = [
  {
    id: 'computer-science',
    name: 'Computer Science',
    monogram: 'CS',
    accentLight: '#1D4ED8',
    accentDark: '#93C5FD',
    softBgLight: 'rgba(37, 99, 235, 0.08)',
    softBgDark: 'rgba(96, 165, 250, 0.12)',
  },
  {
    id: 'medicine',
    name: 'Medicine',
    monogram: 'M',
    accentLight: '#0F766E',
    accentDark: '#5EEAD4',
    softBgLight: 'rgba(13, 148, 136, 0.08)',
    softBgDark: 'rgba(45, 212, 191, 0.12)',
  },
  {
    id: 'physical-therapy',
    name: 'Physical Therapy',
    monogram: 'PT',
    accentLight: '#6D28D9',
    accentDark: '#C4B5FD',
    softBgLight: 'rgba(124, 58, 237, 0.08)',
    softBgDark: 'rgba(167, 139, 250, 0.12)',
  },
  {
    id: 'business',
    name: 'Business',
    monogram: 'B',
    accentLight: '#B45309',
    accentDark: '#FDE68A',
    softBgLight: 'rgba(217, 119, 6, 0.09)',
    softBgDark: 'rgba(251, 191, 36, 0.12)',
  },
  {
    id: 'economics',
    name: 'Economics',
    monogram: 'E',
    accentLight: '#047857',
    accentDark: '#6EE7B7',
    softBgLight: 'rgba(5, 150, 105, 0.08)',
    softBgDark: 'rgba(52, 211, 153, 0.12)',
  },
];

export const LIBRARY_BOOKS: LibraryBook[] = [
  {
    id: 'bk-1',
    bookCode: '101',
    title: 'مهارات الكتابة والنطق والإملاء',
    author: 'علاء الدين محمد المصري',
    subjectId: 'business',
    subjectLabel: 'اللغة العربية',
    year: 2024,
    edition: '3rd Ed.',
    pages: 312,
    language: 'AR',
    callNumber: 'PJ6123 .M37',
    shelfLocation: 'Floor 1 · Aisle A',
    totalCopies: 5,
    availableCopies: 4,
    isNewArrival: true,
    coverPalette: {
      from: '#2E237A',
      via: '#3F2F9C',
      to: '#1E1654',
      accent: '#F5C451',
    },
  },
  {
    id: 'bk-2',
    bookCode: '102',
    title: 'The Economics of Money, Banking, and Financial Markets',
    author: 'Frederic S. Mishkin',
    subjectId: 'economics',
    subjectLabel: 'Finance',
    year: 2023,
    edition: '13th Ed.',
    pages: 720,
    language: 'EN',
    callNumber: 'HG221 .M659',
    shelfLocation: 'Floor 2 · Aisle D',
    totalCopies: 4,
    availableCopies: 3,
    isNewArrival: true,
    coverPalette: {
      from: '#112A3E',
      via: '#1B435E',
      to: '#0B1A28',
      accent: '#F5C451',
    },
  },
  {
    id: 'bk-3',
    bookCode: '103',
    title: 'Mathematics for Economics and Business',
    author: 'Ian Jacques',
    subjectId: 'economics',
    subjectLabel: 'Economics & Math',
    year: 2023,
    edition: '10th Ed.',
    pages: 688,
    language: 'EN',
    callNumber: 'HB135 .J33',
    shelfLocation: 'Floor 2 · Aisle D',
    totalCopies: 4,
    availableCopies: 2,
    isNewArrival: true,
    coverPalette: {
      from: '#164E3B',
      via: '#1E6B50',
      to: '#0D3326',
      accent: '#A7F3D0',
    },
  },
  {
    id: 'bk-4',
    bookCode: '104',
    title: "The Physical Therapist's Guide to Clinical Practice",
    author: 'Rebecca G. Stephenson',
    subjectId: 'physical-therapy',
    subjectLabel: 'Physical Therapy',
    year: 2024,
    edition: '4th Ed.',
    pages: 486,
    language: 'EN',
    callNumber: 'RM700 .S74',
    shelfLocation: 'Floor 1 · Aisle C',
    totalCopies: 3,
    availableCopies: 2,
    isNewArrival: true,
    coverPalette: {
      from: '#432371',
      via: '#5B3196',
      to: '#2A144A',
      accent: '#DDD6FE',
    },
  },
  {
    id: 'bk-5',
    bookCode: '105',
    title: 'Understanding Fascia, Tensegrity & Myofascial Triggers',
    author: 'John Sharkey',
    subjectId: 'physical-therapy',
    subjectLabel: 'Myofascial Syndromes',
    year: 2023,
    edition: '2nd Ed.',
    pages: 344,
    language: 'EN',
    callNumber: 'QM563 .S53',
    shelfLocation: 'Floor 1 · Aisle C',
    totalCopies: 3,
    availableCopies: 3,
    isNewArrival: true,
    coverPalette: {
      from: '#3A2618',
      via: '#593A22',
      to: '#21140C',
      accent: '#F5C451',
    },
  },
  {
    id: 'bk-6',
    bookCode: '106',
    title: 'Sports and Exercise Medicine',
    author: 'UEC Medical Reference',
    subjectId: 'medicine',
    subjectLabel: 'Sports Medicine',
    year: 2024,
    edition: '5th Ed.',
    pages: 560,
    language: 'EN',
    callNumber: 'RC1210 .S66',
    shelfLocation: 'Floor 1 · Aisle B',
    totalCopies: 4,
    availableCopies: 3,
    isNewArrival: true,
    coverPalette: {
      from: '#0F4C5C',
      via: '#186B7E',
      to: '#0A313D',
      accent: '#99F6E4',
    },
  },
  {
    id: 'bk-7',
    bookCode: '107',
    title: 'The C Programming Language',
    author: 'Brian W. Kernighan & Dennis M. Ritchie',
    subjectId: 'computer-science',
    subjectLabel: 'Computer Science',
    year: 2022,
    edition: '2nd Ed.',
    pages: 272,
    language: 'EN',
    callNumber: 'QA76.73 .C15',
    shelfLocation: 'Floor 2 · Aisle A',
    totalCopies: 6,
    availableCopies: 4,
    isNewArrival: true,
    coverPalette: {
      from: '#142654',
      via: '#1E3A8A',
      to: '#0E1938',
      accent: '#93C5FD',
    },
  },
  {
    id: 'bk-8',
    bookCode: '108',
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen, Charles E. Leiserson',
    subjectId: 'computer-science',
    subjectLabel: 'Algorithms',
    year: 2022,
    edition: '4th Ed.',
    pages: 1312,
    language: 'EN',
    callNumber: 'QA76.6 .I58',
    shelfLocation: 'Floor 2 · Aisle A',
    totalCopies: 5,
    availableCopies: 3,
    coverPalette: {
      from: '#1E1B4B',
      via: '#312E81',
      to: '#131132',
      accent: '#F5C451',
    },
  },
  {
    id: 'bk-9',
    bookCode: '109',
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    subjectId: 'computer-science',
    subjectLabel: 'Mathematics',
    year: 2021,
    edition: '9th Ed.',
    pages: 1368,
    language: 'EN',
    callNumber: 'QA303.2 .S74',
    shelfLocation: 'Floor 2 · Aisle A',
    totalCopies: 5,
    availableCopies: 4,
    coverPalette: {
      from: '#1B2A4A',
      via: '#2A4373',
      to: '#111B30',
      accent: '#FDE68A',
    },
  },
  {
    id: 'bk-10',
    bookCode: '110',
    title: 'University Physics with Modern Physics',
    author: 'Hugh D. Young & Roger A. Freedman',
    subjectId: 'computer-science',
    subjectLabel: 'Physics',
    year: 2023,
    edition: '15th Ed.',
    pages: 1600,
    language: 'EN',
    callNumber: 'QC21.3 .Y68',
    shelfLocation: 'Floor 2 · Aisle B',
    totalCopies: 4,
    availableCopies: 2,
    coverPalette: {
      from: '#27204D',
      via: '#3E3278',
      to: '#171230',
      accent: '#C4B5FD',
    },
  },
  {
    id: 'bk-11',
    bookCode: '111',
    title: "Gray's Anatomy for Students",
    author: 'Richard L. Drake & A. Wayne Vogl',
    subjectId: 'medicine',
    subjectLabel: 'Anatomy',
    year: 2024,
    edition: '5th Ed.',
    pages: 1184,
    language: 'EN',
    callNumber: 'QM23.2 .D73',
    shelfLocation: 'Floor 1 · Aisle B',
    totalCopies: 5,
    availableCopies: 3,
    coverPalette: {
      from: '#134E4A',
      via: '#1D6B65',
      to: '#0B302D',
      accent: '#F5C451',
    },
  },
  {
    id: 'bk-12',
    bookCode: '112',
    title: 'Principles of Corporate Finance',
    author: 'Richard A. Brealey & Stewart C. Myers',
    subjectId: 'business',
    subjectLabel: 'Corporate Finance',
    year: 2023,
    edition: '14th Ed.',
    pages: 960,
    language: 'EN',
    callNumber: 'HG4026 .B667',
    shelfLocation: 'Floor 2 · Aisle C',
    totalCopies: 4,
    availableCopies: 4,
    coverPalette: {
      from: '#4A2C10',
      via: '#6E4218',
      to: '#2E1A08',
      accent: '#FDE68A',
    },
  },
  {
    id: 'bk-13',
    bookCode: '113',
    title: 'Principles of Macroeconomics',
    author: 'N. Gregory Mankiw',
    subjectId: 'economics',
    subjectLabel: 'Macroeconomics',
    year: 2024,
    edition: '10th Ed.',
    pages: 544,
    language: 'EN',
    callNumber: 'HB172.5 .M36',
    shelfLocation: 'Floor 2 · Aisle D',
    totalCopies: 4,
    availableCopies: 3,
    coverPalette: {
      from: '#064E3B',
      via: '#0A6E53',
      to: '#032E23',
      accent: '#F5C451',
    },
  },
];
