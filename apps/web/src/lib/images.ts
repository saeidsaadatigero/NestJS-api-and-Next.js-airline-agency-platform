// apps/web/src/lib/images.ts
// Placeholder photos from picsum.photos (the same seed always returns the same photo).
// To use real themed photos, replace these URLs with your own (for example from unsplash.com).

export const HERO_IMAGE = 'https://picsum.photos/seed/winter-mountains/1800/1000';

export interface Destination {
  city: string;
  country: string;
  from: string;
  to: string;
  image: string;
}

export const DESTINATIONS: Destination[] = [
  { city: 'استانبول', country: 'ترکیه', from: 'IKA', to: 'IST', image: 'https://picsum.photos/seed/istanbul-winter/1000/1200' },
  { city: 'دبی', country: 'امارات', from: 'IKA', to: 'DXB', image: 'https://picsum.photos/seed/dubai-skyline/800/600' },
  { city: 'تفلیس', country: 'گرجستان', from: 'IKA', to: 'TBS', image: 'https://picsum.photos/seed/tbilisi-old-town/800/600' },
  { city: 'آنتالیا', country: 'ترکیه', from: 'IKA', to: 'AYT', image: 'https://picsum.photos/seed/antalya-coast/800/600' },
  { city: 'ایروان', country: 'ارمنستان', from: 'IKA', to: 'EVN', image: 'https://picsum.photos/seed/yerevan-city/800/600' },
  { city: 'کیش', country: 'ایران', from: 'THR', to: 'KIH', image: 'https://picsum.photos/seed/kish-island/800/600' },
];
