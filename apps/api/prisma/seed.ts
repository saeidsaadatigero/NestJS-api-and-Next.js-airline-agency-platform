// apps/api/prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const AIRPORTS = [
  { iata: 'THR', nameFa: 'مهرآباد', cityFa: 'تهران', country: 'IR' },
  { iata: 'IKA', nameFa: 'امام خمینی', cityFa: 'تهران', country: 'IR' },
  { iata: 'MHD', nameFa: 'شهید هاشمی‌نژاد', cityFa: 'مشهد', country: 'IR' },
  { iata: 'SYZ', nameFa: 'شهید دستغیب', cityFa: 'شیراز', country: 'IR' },
  { iata: 'IFN', nameFa: 'شهید بهشتی', cityFa: 'اصفهان', country: 'IR' },
  { iata: 'KIH', nameFa: 'کیش', cityFa: 'کیش', country: 'IR' },
  { iata: 'IST', nameFa: 'فرودگاه استانبول', cityFa: 'استانبول', country: 'TR' },
  { iata: 'AYT', nameFa: 'آنتالیا', cityFa: 'آنتالیا', country: 'TR' },
  { iata: 'DXB', nameFa: 'بین‌المللی دبی', cityFa: 'دبی', country: 'AE' },
  { iata: 'TBS', nameFa: 'تفلیس', cityFa: 'تفلیس', country: 'GE' },
  { iata: 'EVN', nameFa: 'زوارتنوتس', cityFa: 'ایروان', country: 'AM' },
];

const AIRLINES = [
  { code: 'IR', nameFa: 'ایران ایر' },
  { code: 'W5', nameFa: 'ماهان' },
  { code: 'QB', nameFa: 'قشم ایر' },
  { code: 'I3', nameFa: 'آتا' },
  { code: 'ZV', nameFa: 'زاگرس' },
];

const AGENCIES = [
  { name: 'آژانس پرواز آبی', slug: 'abi-flight', adminEmail: 'abi@demo.local' },
  { name: 'آژانس سفر سپید', slug: 'sepid-travel', adminEmail: 'sepid@demo.local' },
];

const ROUTES = [
  { from: 'IKA', to: 'IST', hours: 3, basePrice: 9_800_000 },
  { from: 'IKA', to: 'DXB', hours: 2, basePrice: 7_500_000 },
  { from: 'IKA', to: 'TBS', hours: 2, basePrice: 6_900_000 },
  { from: 'IKA', to: 'AYT', hours: 4, basePrice: 10_500_000 },
  { from: 'IKA', to: 'EVN', hours: 2, basePrice: 5_900_000 },
  { from: 'THR', to: 'KIH', hours: 2, basePrice: 3_200_000 },
  { from: 'THR', to: 'MHD', hours: 2, basePrice: 2_400_000 },
  { from: 'THR', to: 'SYZ', hours: 2, basePrice: 2_300_000 },
  { from: 'THR', to: 'IFN', hours: 1, basePrice: 1_700_000 },
];

async function main(): Promise<void> {
  const password = process.env.SEED_PASSWORD ?? 'ChangeMe#12345';
  const passwordHash = await bcrypt.hash(password, 10);

  for (const a of AIRPORTS) {
    await prisma.airport.upsert({ where: { iata: a.iata }, update: {}, create: a });
  }
  for (const a of AIRLINES) {
    await prisma.airline.upsert({ where: { code: a.code }, update: {}, create: a });
  }

  await prisma.user.upsert({
    where: { email: 'super@demo.local' },
    update: {},
    create: { email: 'super@demo.local', passwordHash, firstName: 'Super', lastName: 'Admin', role: 'SUPER_ADMIN' },
  });
  await prisma.user.upsert({
    where: { email: 'customer@demo.local' },
    update: {},
    create: { email: 'customer@demo.local', passwordHash, firstName: 'Demo', lastName: 'Customer', role: 'CUSTOMER' },
  });

  const agencyIds: string[] = [];
  for (const ag of AGENCIES) {
    const agency = await prisma.agency.upsert({
      where: { slug: ag.slug },
      update: {},
      create: { name: ag.name, slug: ag.slug, commissionPercent: 5 },
    });
    agencyIds.push(agency.id);
    await prisma.user.upsert({
      where: { email: ag.adminEmail },
      update: {},
      create: {
        email: ag.adminEmail,
        passwordHash,
        firstName: 'Agency',
        lastName: 'Admin',
        role: 'AGENCY_ADMIN',
        agencyId: agency.id,
      },
    });
  }

  const existingFlights = await prisma.flight.count();
  if (existingFlights === 0) {
    const airports = await prisma.airport.findMany();
    const airlines = await prisma.airline.findMany();
    const airportId = (iata: string): string => airports.find((x) => x.iata === iata)!.id;
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);

    let counter = 0;
    for (const route of ROUTES) {
      for (let day = 1; day <= 21; day++) {
        for (let slot = 0; slot < 2; slot++) {
          counter++;
          const airline = airlines[counter % airlines.length];
          const departureAt = new Date(now.getTime() + day * 86_400_000 + (slot === 0 ? 5 : 15) * 3_600_000);
          const arrivalAt = new Date(departureAt.getTime() + route.hours * 3_600_000);
          await prisma.flight.create({
            data: {
              agencyId: agencyIds[counter % agencyIds.length],
              airlineId: airline.id,
              flightNumber: airline.code + String(100 + (counter % 800)),
              originId: airportId(route.from),
              destinationId: airportId(route.to),
              departureAt,
              arrivalAt,
              cabin: 'ECONOMY',
              priceToman: route.basePrice + (counter % 7) * 150_000,
              totalSeats: 180,
              availableSeats: 180,
            },
          });
        }
      }
    }
  }

  console.log('Seed finished. Demo accounts (dev only):');
  console.log('  super@demo.local, abi@demo.local, sepid@demo.local, customer@demo.local');
  console.log('  password = SEED_PASSWORD from apps/api/.env');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
