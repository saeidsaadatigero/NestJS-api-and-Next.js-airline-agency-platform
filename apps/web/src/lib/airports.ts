// apps/web/src/lib/airports.ts
export interface AirportOption {
  iata: string;
  label: string;
}

export const AIRPORTS: AirportOption[] = [
  { iata: 'THR', label: 'تهران - مهرآباد' },
  { iata: 'IKA', label: 'تهران - امام خمینی' },
  { iata: 'MHD', label: 'مشهد' },
  { iata: 'SYZ', label: 'شیراز' },
  { iata: 'IFN', label: 'اصفهان' },
  { iata: 'KIH', label: 'کیش' },
  { iata: 'IST', label: 'استانبول' },
  { iata: 'AYT', label: 'آنتالیا' },
  { iata: 'DXB', label: 'دبی' },
  { iata: 'TBS', label: 'تفلیس' },
  { iata: 'EVN', label: 'ایروان' },
];
