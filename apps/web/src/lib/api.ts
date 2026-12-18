// apps/web/src/lib/api.ts
const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export interface ApiEnvelope<T> {
  status: 'success' | 'error';
  data: T | null;
  message: string;
  errors: string[] | null;
}

export interface FlightDto {
  id: string;
  flightNumber: string;
  departureAt: string;
  arrivalAt: string;
  priceToman: number;
  availableSeats: number;
  cabin: 'ECONOMY' | 'BUSINESS';
  airline: { code: string; nameFa: string };
  origin: { iata: string; cityFa: string; nameFa: string };
  destination: { iata: string; cityFa: string; nameFa: string };
  agency: { id: string; name: string; slug: string };
}

export interface FlightSearchParams {
  from?: string;
  to?: string;
  date?: string;
  adults?: string;
}

export async function searchFlights(params: FlightSearchParams): Promise<FlightDto[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) qs.set(key, value);
  });
  const res = await fetch(API_URL + '/flights/search?' + qs.toString(), { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Flight search failed with status ' + res.status);
  }
  const body = (await res.json()) as ApiEnvelope<FlightDto[]>;
  return body.data ?? [];
}
