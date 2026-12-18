// scaffold.mjs
// Usage (from an EMPTY project folder):  node scaffold.mjs
// Creates a monorepo: apps/api (NestJS + Prisma + PostgreSQL) and apps/web (Next.js App Router + Tailwind v4).
// It NEVER overwrites existing files. Add --force to overwrite.

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomBytes } from 'node:crypto';

const FORCE = process.argv.includes('--force');
const ROOT = process.cwd();
const files = {};
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const secret = () => randomBytes(32).toString('hex');

/* ------------------------------------------------------------------ */
/* ROOT                                                                */
/* ------------------------------------------------------------------ */

files['package.json'] = json({
  name: 'airline-agency-platform',
  private: true,
  workspaces: ['apps/*'],
  scripts: {
    'dev:api': 'npm run start:dev --workspace apps/api',
    'dev:web': 'npm run dev --workspace apps/web',
    'db:up': 'docker compose up -d',
    'db:down': 'docker compose down',
    'db:migrate': 'npm run prisma:migrate --workspace apps/api -- --name init',
    'db:seed': 'npm run prisma:seed --workspace apps/api',
    'db:studio': 'npm run prisma:studio --workspace apps/api',
  },
});

files['.gitignore'] = String.raw`node_modules
dist
.next
.env
.env.local
*.log
.DS_Store
`;

files['docker-compose.yml'] = String.raw`services:
  postgres:
    image: postgres:16-alpine
    container_name: agency_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app_dev_password
      POSTGRES_DB: flightstore
    ports:
      - "5433:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
`;

files['README.md'] = String.raw`# Airline Agency Platform

Monorepo: NestJS API (apps/api) + Next.js storefront (apps/web).

## Run locally
1. npm install
2. npm run db:up
3. npm run db:migrate
4. npm run db:seed
5. Terminal A: npm run dev:api   (http://localhost:4000/docs)
6. Terminal B: npm run dev:web   (http://localhost:3000)

## Roles
- SUPER_ADMIN: manages agencies and everything else
- AGENCY_ADMIN: manages only the flights of their own agency
- CUSTOMER: searches flights and books tickets

All seeded flights and accounts are demo data for development only.
`;

/* ------------------------------------------------------------------ */
/* API: config                                                         */
/* ------------------------------------------------------------------ */

files['apps/api/package.json'] = json({
  name: '@app/api',
  version: '0.1.0',
  private: true,
  scripts: {
    'start:dev': 'nest start --watch',
    build: 'nest build',
    start: 'node dist/main.js',
    postinstall: 'prisma generate',
    'prisma:migrate': 'prisma migrate dev',
    'prisma:seed': 'prisma db seed',
    'prisma:studio': 'prisma studio',
  },
  prisma: { seed: 'tsx prisma/seed.ts' },
  dependencies: {
    '@nestjs/common': '^11.0.0',
    '@nestjs/config': '^4.0.0',
    '@nestjs/core': '^11.0.0',
    '@nestjs/jwt': '^11.0.0',
    '@nestjs/passport': '^11.0.0',
    '@nestjs/platform-express': '^11.0.0',
    '@nestjs/swagger': '^11.0.0',
    '@nestjs/throttler': '^6.0.0',
    '@prisma/client': '^6.0.0',
    bcryptjs: '^2.4.3',
    'class-transformer': '^0.5.1',
    'class-validator': '^0.14.1',
    helmet: '^8.0.0',
    passport: '^0.7.0',
    'passport-jwt': '^4.0.1',
    'reflect-metadata': '^0.2.2',
    rxjs: '^7.8.1',
  },
  devDependencies: {
    '@nestjs/cli': '^11.0.0',
    '@nestjs/schematics': '^11.0.0',
    '@types/bcryptjs': '^2.4.6',
    '@types/express': '^5.0.0',
    '@types/node': '^22.0.0',
    '@types/passport-jwt': '^4.0.1',
    prisma: '^6.0.0',
    tsx: '^4.19.0',
    typescript: '^5.6.0',
  },
});

files['apps/api/tsconfig.json'] = json({
  compilerOptions: {
    module: 'commonjs',
    target: 'ES2022',
    outDir: './dist',
    baseUrl: './',
    declaration: false,
    removeComments: true,
    emitDecoratorMetadata: true,
    experimentalDecorators: true,
    esModuleInterop: true,
    allowSyntheticDefaultImports: true,
    sourceMap: true,
    incremental: true,
    skipLibCheck: true,
    strict: true,
    strictPropertyInitialization: false,
  },
  include: ['src/**/*'],
  exclude: ['node_modules', 'dist'],
});

files['apps/api/nest-cli.json'] = json({
  $schema: 'https://json.schemastore.org/nest-cli',
  collection: '@nestjs/schematics',
  sourceRoot: 'src',
});

files['apps/api/.env.example'] = String.raw`PORT=4000
WEB_URL=http://localhost:3000
DATABASE_URL="postgresql://app:app_dev_password@localhost:5433/flightstore?schema=public"
JWT_ACCESS_SECRET=change-me
JWT_REFRESH_SECRET=change-me-too
SEED_PASSWORD=ChangeMe#12345
`;

files['apps/api/.env'] = [
  'PORT=4000',
  'WEB_URL=http://localhost:3000',
  'DATABASE_URL="postgresql://app:app_dev_password@localhost:5433/flightstore?schema=public"',
  'JWT_ACCESS_SECRET=' + secret(),
  'JWT_REFRESH_SECRET=' + secret(),
  'SEED_PASSWORD=ChangeMe#12345',
  '',
].join('\n');

/* ------------------------------------------------------------------ */
/* API: Prisma schema + seed                                           */
/* ------------------------------------------------------------------ */

files['apps/api/prisma/schema.prisma'] = String.raw`generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  SUPER_ADMIN
  AGENCY_ADMIN
  CUSTOMER
}

enum CabinClass {
  ECONOMY
  BUSINESS
}

enum FlightStatus {
  SCHEDULED
  CANCELLED
  DEPARTED
}

enum BookingStatus {
  PENDING_PAYMENT
  CONFIRMED
  CANCELLED
  EXPIRED
}

enum PassengerType {
  ADULT
  CHILD
  INFANT
}

enum Gender {
  MALE
  FEMALE
}

enum PaymentStatus {
  INITIATED
  PAID
  FAILED
  REFUNDED
}

model User {
  id           String    @id @default(uuid())
  email        String    @unique
  phone        String?
  passwordHash String
  firstName    String
  lastName     String
  role         Role      @default(CUSTOMER)
  agencyId     String?
  agency       Agency?   @relation(fields: [agencyId], references: [id])
  bookings     Booking[]
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
}

model Agency {
  id                String   @id @default(uuid())
  name              String
  slug              String   @unique
  licenseNo         String?
  commissionPercent Int      @default(5)
  isActive          Boolean  @default(true)
  users             User[]
  flights           Flight[]
  createdAt         DateTime @default(now())
}

model Airport {
  id         String   @id @default(uuid())
  iata       String   @unique
  nameFa     String
  cityFa     String
  country    String   @default("IR")
  departures Flight[] @relation("FlightOrigin")
  arrivals   Flight[] @relation("FlightDestination")
}

model Airline {
  id      String   @id @default(uuid())
  code    String   @unique
  nameFa  String
  flights Flight[]
}

model Flight {
  id             String       @id @default(uuid())
  agencyId       String
  agency         Agency       @relation(fields: [agencyId], references: [id])
  airlineId      String
  airline        Airline      @relation(fields: [airlineId], references: [id])
  flightNumber   String
  originId       String
  origin         Airport      @relation("FlightOrigin", fields: [originId], references: [id])
  destinationId  String
  destination    Airport      @relation("FlightDestination", fields: [destinationId], references: [id])
  departureAt    DateTime
  arrivalAt      DateTime
  cabin          CabinClass   @default(ECONOMY)
  priceToman     Int
  totalSeats     Int
  availableSeats Int
  status         FlightStatus @default(SCHEDULED)
  bookings       Booking[]
  createdAt      DateTime     @default(now())

  @@index([originId, destinationId, departureAt])
  @@index([agencyId])
}

model Booking {
  id         String        @id @default(uuid())
  reference  String        @unique
  userId     String
  user       User          @relation(fields: [userId], references: [id])
  flightId   String
  flight     Flight        @relation(fields: [flightId], references: [id])
  status     BookingStatus @default(PENDING_PAYMENT)
  totalToman Int
  expiresAt  DateTime
  passengers Passenger[]
  payments   Payment[]
  createdAt  DateTime      @default(now())

  @@index([userId])
}

model Passenger {
  id          String        @id @default(uuid())
  bookingId   String
  booking     Booking       @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  type        PassengerType
  gender      Gender
  firstNameEn String
  lastNameEn  String
  nationalId  String?
  passportNo  String?
  birthDate   DateTime
}

model Payment {
  id          String        @id @default(uuid())
  bookingId   String
  booking     Booking       @relation(fields: [bookingId], references: [id])
  gateway     String
  authority   String?
  refId       String?
  status      PaymentStatus @default(INITIATED)
  amountToman Int
  createdAt   DateTime      @default(now())
}
`;

files['apps/api/prisma/seed.ts'] = String.raw`// apps/api/prisma/seed.ts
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
`;

/* ------------------------------------------------------------------ */
/* API: core                                                           */
/* ------------------------------------------------------------------ */

files['apps/api/src/main.ts'] = String.raw`// apps/api/src/main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.use(
    helmet({ contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false }),
  );
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const config = new DocumentBuilder()
    .setTitle('Airline Agency API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(Number(process.env.PORT ?? 4000));
}

void bootstrap();
`;

files['apps/api/src/app.module.ts'] = String.raw`// apps/api/src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { FlightsModule } from './flights/flights.module';
import { BookingsModule } from './bookings/bookings.module';
import { AgenciesModule } from './agencies/agencies.module';
import { ResponseInterceptor } from './common/response.interceptor';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    UsersModule,
    AuthModule,
    FlightsModule,
    BookingsModule,
    AgenciesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
`;

files['apps/api/src/prisma/prisma.service.ts'] = String.raw`// apps/api/src/prisma/prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
`;

files['apps/api/src/prisma/prisma.module.ts'] = String.raw`// apps/api/src/prisma/prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
`;

files['apps/api/src/common/base.repository.ts'] = String.raw`// apps/api/src/common/base.repository.ts
export interface BaseRepository<T, CreateInput> {
  findById(id: string): Promise<T | null>;
  create(data: CreateInput): Promise<T>;
}
`;

files['apps/api/src/common/auth-user.ts'] = String.raw`// apps/api/src/common/auth-user.ts
import { Role } from '@prisma/client';

export interface AuthUser {
  id: string;
  role: Role;
  agencyId: string | null;
}
`;

files['apps/api/src/common/current-user.decorator.ts'] = String.raw`// apps/api/src/common/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from './auth-user';

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user as AuthUser;
});
`;

files['apps/api/src/common/roles.decorator.ts'] = String.raw`// apps/api/src/common/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
`;

files['apps/api/src/common/jwt-auth.guard.ts'] = String.raw`// apps/api/src/common/jwt-auth.guard.ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
`;

files['apps/api/src/common/roles.guard.ts'] = String.raw`// apps/api/src/common/roles.guard.ts
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from './roles.decorator';
import { AuthUser } from './auth-user';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }
    const user = context.switchToHttp().getRequest().user as AuthUser | undefined;
    if (!user || !required.includes(user.role)) {
      throw new ForbiddenException('You do not have access to this resource');
    }
    return true;
  }
}
`;

files['apps/api/src/common/response.interceptor.ts'] = String.raw`// apps/api/src/common/response.interceptor.ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiEnvelope<T> {
  status: 'success' | 'error';
  data: T | null;
  message: string;
  errors: string[] | null;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>> {
    return next.handle().pipe(
      map((data) => ({ status: 'success' as const, data, message: 'OK', errors: null })),
    );
  }
}
`;

files['apps/api/src/common/all-exceptions.filter.ts'] = String.raw`// apps/api/src/common/all-exceptions.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const raw = typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
      const errors = Array.isArray(raw) ? raw : raw ? [raw] : [];
      res.status(status).json({
        status: 'error',
        data: null,
        message: errors[0] ?? exception.message,
        errors,
      });
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      status: 'error',
      data: null,
      message: 'Internal server error',
      errors: ['Internal server error'],
    });
  }
}
`;

/* ------------------------------------------------------------------ */
/* API: users + auth                                                   */
/* ------------------------------------------------------------------ */

files['apps/api/src/users/users.repository.ts'] = String.raw`// apps/api/src/users/users.repository.ts
import { Injectable } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BaseRepository } from '../common/base.repository';

@Injectable()
export class UsersRepository implements BaseRepository<User, Prisma.UserUncheckedCreateInput> {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  create(data: Prisma.UserUncheckedCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }
}
`;

files['apps/api/src/users/users.module.ts'] = String.raw`// apps/api/src/users/users.module.ts
import { Module } from '@nestjs/common';
import { UsersRepository } from './users.repository';

@Module({
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersModule {}
`;

files['apps/api/src/auth/dto/auth.dto.ts'] = String.raw`// apps/api/src/auth/dto/auth.dto.ts
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsOptional()
  @Matches(/^09[0-9]{9}$/, { message: 'phone must be an Iranian mobile number like 09123456789' })
  phone?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RefreshDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}
`;

files['apps/api/src/auth/jwt.strategy.ts'] = String.raw`// apps/api/src/auth/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Role } from '@prisma/client';
import { AuthUser } from '../common/auth-user';

interface JwtPayload {
  sub: string;
  role: Role;
  agencyId: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  validate(payload: JwtPayload): AuthUser {
    return { id: payload.sub, role: payload.role, agencyId: payload.agencyId };
  }
}
`;

files['apps/api/src/auth/auth.service.ts'] = String.raw`// apps/api/src/auth/auth.service.ts
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { UsersRepository } from '../users/users.repository';
import { LoginDto, RegisterDto } from './dto/auth.dto';

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: User['role'];
  agencyId: string | null;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const existing = await this.users.findByEmail(dto.email.toLowerCase());
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.create({
      email: dto.email.toLowerCase(),
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      role: 'CUSTOMER',
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.findByEmail(dto.email.toLowerCase());
    const valid = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new UnauthorizedException('Email or password is incorrect');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      const user = await this.users.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User no longer exists');
      }
      return this.issueTokens(user);
    } catch {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }
  }

  async me(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }
    return this.toPublic(user);
  }

  private toPublic(user: User): PublicUser {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      agencyId: user.agencyId,
    };
  }

  private async issueTokens(user: User): Promise<AuthResult> {
    const payload = { sub: user.id, role: user.role, agencyId: user.agencyId };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: ACCESS_TTL_SECONDS,
    });
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id },
      { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), expiresIn: REFRESH_TTL_SECONDS },
    );
    return { user: this.toPublic(user), accessToken, refreshToken };
  }
}
`;

files['apps/api/src/auth/auth.controller.ts'] = String.raw`// apps/api/src/auth/auth.controller.ts
import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto/auth.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}
`;

files['apps/api/src/auth/auth.module.ts'] = String.raw`// apps/api/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [UsersModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
`;

/* ------------------------------------------------------------------ */
/* API: flights                                                        */
/* ------------------------------------------------------------------ */

files['apps/api/src/flights/dto/flights.dto.ts'] = String.raw`// apps/api/src/flights/dto/flights.dto.ts
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { CabinClass } from '@prisma/client';

export class SearchFlightsQueryDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  from?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  to?: string;

  @IsOptional()
  @Matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9)
  adults?: number;
}

export class CreateFlightDto {
  @IsOptional()
  @IsUUID()
  agencyId?: string;

  @IsString()
  @Length(2, 3)
  airlineCode: string;

  @IsString()
  @IsNotEmpty()
  flightNumber: string;

  @IsString()
  @Length(3, 3)
  originIata: string;

  @IsString()
  @Length(3, 3)
  destinationIata: string;

  @IsDateString()
  departureAt: string;

  @IsDateString()
  arrivalAt: string;

  @IsOptional()
  @IsEnum(CabinClass)
  cabin?: CabinClass;

  @IsInt()
  @Min(1)
  priceToman: number;

  @IsInt()
  @Min(1)
  @Max(500)
  totalSeats: number;
}
`;

files['apps/api/src/flights/flights.repository.ts'] = String.raw`// apps/api/src/flights/flights.repository.ts
import { Injectable } from '@nestjs/common';
import { Airline, Airport, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const FLIGHT_INCLUDE = {
  airline: true,
  origin: true,
  destination: true,
  agency: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.FlightInclude;

export interface FlightSearchParams {
  from?: string;
  to?: string;
  dayStart?: Date;
  dayEnd?: Date;
  minSeats: number;
}

@Injectable()
export class FlightsRepository {
  constructor(private readonly prisma: PrismaService) {}

  search(params: FlightSearchParams) {
    return this.prisma.flight.findMany({
      where: {
        status: 'SCHEDULED',
        availableSeats: { gte: params.minSeats },
        origin: params.from ? { iata: params.from } : undefined,
        destination: params.to ? { iata: params.to } : undefined,
        departureAt: params.dayStart
          ? { gte: params.dayStart, lt: params.dayEnd }
          : { gte: new Date() },
      },
      include: FLIGHT_INCLUDE,
      orderBy: [{ departureAt: 'asc' }, { priceToman: 'asc' }],
      take: 50,
    });
  }

  findById(id: string) {
    return this.prisma.flight.findUnique({ where: { id }, include: FLIGHT_INCLUDE });
  }

  listByAgency(agencyId: string) {
    return this.prisma.flight.findMany({
      where: { agencyId },
      include: FLIGHT_INCLUDE,
      orderBy: { departureAt: 'asc' },
      take: 200,
    });
  }

  findAirportByIata(iata: string): Promise<Airport | null> {
    return this.prisma.airport.findUnique({ where: { iata } });
  }

  findAirlineByCode(code: string): Promise<Airline | null> {
    return this.prisma.airline.findUnique({ where: { code } });
  }

  create(data: Prisma.FlightUncheckedCreateInput) {
    return this.prisma.flight.create({ data, include: FLIGHT_INCLUDE });
  }
}
`;

files['apps/api/src/flights/flights.service.ts'] = String.raw`// apps/api/src/flights/flights.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FlightsRepository } from './flights.repository';
import { CreateFlightDto, SearchFlightsQueryDto } from './dto/flights.dto';
import { AuthUser } from '../common/auth-user';

@Injectable()
export class FlightsService {
  constructor(private readonly flights: FlightsRepository) {}

  search(query: SearchFlightsQueryDto) {
    let dayStart: Date | undefined;
    let dayEnd: Date | undefined;
    if (query.date) {
      // Day window is computed in UTC for now; Iran-timezone handling is planned for a later phase.
      dayStart = new Date(query.date + 'T00:00:00.000Z');
      dayEnd = new Date(dayStart.getTime() + 86_400_000);
    }
    return this.flights.search({
      from: query.from?.toUpperCase(),
      to: query.to?.toUpperCase(),
      dayStart,
      dayEnd,
      minSeats: query.adults ?? 1,
    });
  }

  async getById(id: string) {
    const flight = await this.flights.findById(id);
    if (!flight) {
      throw new NotFoundException('Flight not found');
    }
    return flight;
  }

  listForAgency(user: AuthUser) {
    if (!user.agencyId) {
      throw new BadRequestException('This account is not linked to an agency');
    }
    return this.flights.listByAgency(user.agencyId);
  }

  async create(user: AuthUser, dto: CreateFlightDto) {
    const agencyId = user.role === 'SUPER_ADMIN' ? dto.agencyId : user.agencyId;
    if (!agencyId) {
      throw new BadRequestException('agencyId is required');
    }
    const departureAt = new Date(dto.departureAt);
    const arrivalAt = new Date(dto.arrivalAt);
    if (arrivalAt <= departureAt) {
      throw new BadRequestException('arrivalAt must be after departureAt');
    }
    if (departureAt <= new Date()) {
      throw new BadRequestException('departureAt must be in the future');
    }
    if (dto.originIata.toUpperCase() === dto.destinationIata.toUpperCase()) {
      throw new BadRequestException('origin and destination must be different');
    }

    const [airline, origin, destination] = await Promise.all([
      this.flights.findAirlineByCode(dto.airlineCode.toUpperCase()),
      this.flights.findAirportByIata(dto.originIata.toUpperCase()),
      this.flights.findAirportByIata(dto.destinationIata.toUpperCase()),
    ]);
    if (!airline) throw new NotFoundException('Airline not found');
    if (!origin) throw new NotFoundException('Origin airport not found');
    if (!destination) throw new NotFoundException('Destination airport not found');

    return this.flights.create({
      agencyId,
      airlineId: airline.id,
      flightNumber: dto.flightNumber,
      originId: origin.id,
      destinationId: destination.id,
      departureAt,
      arrivalAt,
      cabin: dto.cabin ?? 'ECONOMY',
      priceToman: dto.priceToman,
      totalSeats: dto.totalSeats,
      availableSeats: dto.totalSeats,
    });
  }
}
`;

files['apps/api/src/flights/flights.controller.ts'] = String.raw`// apps/api/src/flights/flights.controller.ts
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FlightsService } from './flights.service';
import { CreateFlightDto, SearchFlightsQueryDto } from './dto/flights.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('flights')
@Controller('flights')
export class FlightsController {
  constructor(private readonly flights: FlightsService) {}

  @Get('search')
  search(@Query() query: SearchFlightsQueryDto) {
    return this.flights.search(query);
  }

  @Get('mine')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('AGENCY_ADMIN')
  mine(@CurrentUser() user: AuthUser) {
    return this.flights.listForAgency(user);
  }

  @Get(':id')
  getOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.flights.getById(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('AGENCY_ADMIN', 'SUPER_ADMIN')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateFlightDto) {
    return this.flights.create(user, dto);
  }
}
`;

files['apps/api/src/flights/flights.module.ts'] = String.raw`// apps/api/src/flights/flights.module.ts
import { Module } from '@nestjs/common';
import { FlightsController } from './flights.controller';
import { FlightsService } from './flights.service';
import { FlightsRepository } from './flights.repository';

@Module({
  controllers: [FlightsController],
  providers: [FlightsService, FlightsRepository],
  exports: [FlightsRepository],
})
export class FlightsModule {}
`;

/* ------------------------------------------------------------------ */
/* API: bookings                                                       */
/* ------------------------------------------------------------------ */

files['apps/api/src/bookings/exceptions.ts'] = String.raw`// apps/api/src/bookings/exceptions.ts
export class SeatsUnavailableError extends Error {
  constructor() {
    super('Not enough seats available on this flight');
    this.name = 'SeatsUnavailableError';
  }
}
`;

files['apps/api/src/bookings/dto/bookings.dto.ts'] = String.raw`// apps/api/src/bookings/dto/bookings.dto.ts
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Gender, PassengerType } from '@prisma/client';

export class PassengerDto {
  @IsEnum(PassengerType)
  type: PassengerType;

  @IsEnum(Gender)
  gender: Gender;

  @Matches(/^[A-Za-z ]{2,40}$/, { message: 'firstNameEn must contain English letters only' })
  firstNameEn: string;

  @Matches(/^[A-Za-z ]{2,40}$/, { message: 'lastNameEn must contain English letters only' })
  lastNameEn: string;

  @IsOptional()
  @Matches(/^[0-9]{10}$/, { message: 'nationalId must be 10 digits' })
  nationalId?: string;

  @IsOptional()
  @Matches(/^[A-Za-z0-9]{6,12}$/, { message: 'passportNo must be 6-12 letters or digits' })
  passportNo?: string;

  @IsDateString()
  birthDate: string;
}

export class CreateBookingDto {
  @IsUUID()
  flightId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(9)
  @ValidateNested({ each: true })
  @Type(() => PassengerDto)
  passengers: PassengerDto[];
}
`;

files['apps/api/src/bookings/bookings.repository.ts'] = String.raw`// apps/api/src/bookings/bookings.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PassengerDto } from './dto/bookings.dto';
import { SeatsUnavailableError } from './exceptions';

export interface CreateBookingInput {
  reference: string;
  userId: string;
  flightId: string;
  seats: number;
  totalToman: number;
  expiresAt: Date;
  passengers: PassengerDto[];
}

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Seat hold and booking creation happen in one transaction, so two buyers can never take the same seat.
  createWithSeatHold(input: CreateBookingInput) {
    return this.prisma.$transaction(async (tx) => {
      const held = await tx.flight.updateMany({
        where: { id: input.flightId, status: 'SCHEDULED', availableSeats: { gte: input.seats } },
        data: { availableSeats: { decrement: input.seats } },
      });
      if (held.count === 0) {
        throw new SeatsUnavailableError();
      }
      return tx.booking.create({
        data: {
          reference: input.reference,
          userId: input.userId,
          flightId: input.flightId,
          totalToman: input.totalToman,
          expiresAt: input.expiresAt,
          status: 'PENDING_PAYMENT',
          passengers: {
            create: input.passengers.map((p) => ({
              type: p.type,
              gender: p.gender,
              firstNameEn: p.firstNameEn,
              lastNameEn: p.lastNameEn,
              nationalId: p.nationalId,
              passportNo: p.passportNo,
              birthDate: new Date(p.birthDate),
            })),
          },
        },
        include: { passengers: true },
      });
    });
  }

  listByUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        passengers: true,
        flight: { include: { airline: true, origin: true, destination: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
`;

files['apps/api/src/bookings/bookings.service.ts'] = String.raw`// apps/api/src/bookings/bookings.service.ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { BookingsRepository } from './bookings.repository';
import { FlightsRepository } from '../flights/flights.repository';
import { CreateBookingDto } from './dto/bookings.dto';
import { SeatsUnavailableError } from './exceptions';

const HOLD_MINUTES = 15;
const INFANT_PRICE_RATIO = 0.1;

@Injectable()
export class BookingsService {
  constructor(
    private readonly bookings: BookingsRepository,
    private readonly flights: FlightsRepository,
  ) {}

  async create(userId: string, dto: CreateBookingDto) {
    const flight = await this.flights.findById(dto.flightId);
    if (!flight || flight.status !== 'SCHEDULED') {
      throw new NotFoundException('Flight is not available for booking');
    }
    if (flight.departureAt <= new Date()) {
      throw new BadRequestException('This flight has already departed');
    }

    const adults = dto.passengers.filter((p) => p.type === 'ADULT').length;
    const infants = dto.passengers.filter((p) => p.type === 'INFANT').length;
    if (adults === 0) {
      throw new BadRequestException('At least one adult passenger is required');
    }
    if (infants > adults) {
      throw new BadRequestException('Each infant must travel with one adult');
    }

    // Business rule: infants do not take a seat and pay 10% of the base fare.
    const seats = dto.passengers.filter((p) => p.type !== 'INFANT').length;
    const totalToman = dto.passengers.reduce(
      (sum, p) => sum + (p.type === 'INFANT' ? Math.round(flight.priceToman * INFANT_PRICE_RATIO) : flight.priceToman),
      0,
    );

    try {
      return await this.bookings.createWithSeatHold({
        reference: 'AS' + randomBytes(4).toString('hex').toUpperCase(),
        userId,
        flightId: flight.id,
        seats,
        totalToman,
        expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
        passengers: dto.passengers,
      });
    } catch (error) {
      if (error instanceof SeatsUnavailableError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  listMine(userId: string) {
    return this.bookings.listByUser(userId);
  }
}
`;

files['apps/api/src/bookings/bookings.controller.ts'] = String.raw`// apps/api/src/bookings/bookings.controller.ts
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/bookings.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.id, dto);
  }

  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.bookings.listMine(user.id);
  }
}
`;

files['apps/api/src/bookings/bookings.module.ts'] = String.raw`// apps/api/src/bookings/bookings.module.ts
import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { BookingsRepository } from './bookings.repository';
import { FlightsModule } from '../flights/flights.module';

@Module({
  imports: [FlightsModule],
  controllers: [BookingsController],
  providers: [BookingsService, BookingsRepository],
})
export class BookingsModule {}
`;

/* ------------------------------------------------------------------ */
/* API: agencies (super admin)                                         */
/* ------------------------------------------------------------------ */

files['apps/api/src/agencies/dto/agencies.dto.ts'] = String.raw`// apps/api/src/agencies/dto/agencies.dto.ts
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateAgencyDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @Matches(/^[a-z0-9-]{3,40}$/, { message: 'slug must be 3-40 lowercase letters, digits or dashes' })
  slug: string;

  @IsOptional()
  @IsString()
  licenseNo?: string;

  @IsInt()
  @Min(0)
  @Max(30)
  commissionPercent: number;

  @IsEmail()
  adminEmail: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  adminPassword: string;

  @IsString()
  @IsNotEmpty()
  adminFirstName: string;

  @IsString()
  @IsNotEmpty()
  adminLastName: string;
}
`;

files['apps/api/src/agencies/agencies.repository.ts'] = String.raw`// apps/api/src/agencies/agencies.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateAgencyWithAdminInput {
  name: string;
  slug: string;
  licenseNo?: string;
  commissionPercent: number;
  adminEmail: string;
  adminPasswordHash: string;
  adminFirstName: string;
  adminLastName: string;
}

@Injectable()
export class AgenciesRepository {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.agency.findMany({
      include: { _count: { select: { flights: true, users: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  createWithAdmin(input: CreateAgencyWithAdminInput) {
    return this.prisma.$transaction(async (tx) => {
      const agency = await tx.agency.create({
        data: {
          name: input.name,
          slug: input.slug,
          licenseNo: input.licenseNo,
          commissionPercent: input.commissionPercent,
        },
      });
      await tx.user.create({
        data: {
          email: input.adminEmail,
          passwordHash: input.adminPasswordHash,
          firstName: input.adminFirstName,
          lastName: input.adminLastName,
          role: 'AGENCY_ADMIN',
          agencyId: agency.id,
        },
      });
      return agency;
    });
  }
}
`;

files['apps/api/src/agencies/agencies.service.ts'] = String.raw`// apps/api/src/agencies/agencies.service.ts
import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AgenciesRepository } from './agencies.repository';
import { CreateAgencyDto } from './dto/agencies.dto';

@Injectable()
export class AgenciesService {
  constructor(private readonly agencies: AgenciesRepository) {}

  list() {
    return this.agencies.list();
  }

  async create(dto: CreateAgencyDto) {
    const adminPasswordHash = await bcrypt.hash(dto.adminPassword, 10);
    try {
      return await this.agencies.createWithAdmin({
        name: dto.name,
        slug: dto.slug,
        licenseNo: dto.licenseNo,
        commissionPercent: dto.commissionPercent,
        adminEmail: dto.adminEmail.toLowerCase(),
        adminPasswordHash,
        adminFirstName: dto.adminFirstName,
        adminLastName: dto.adminLastName,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Agency slug or admin email already exists');
      }
      throw error;
    }
  }
}
`;

files['apps/api/src/agencies/agencies.controller.ts'] = String.raw`// apps/api/src/agencies/agencies.controller.ts
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { CreateAgencyDto } from './dto/agencies.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';

@ApiTags('admin-agencies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
@Controller('admin/agencies')
export class AgenciesController {
  constructor(private readonly agencies: AgenciesService) {}

  @Get()
  list() {
    return this.agencies.list();
  }

  @Post()
  create(@Body() dto: CreateAgencyDto) {
    return this.agencies.create(dto);
  }
}
`;

files['apps/api/src/agencies/agencies.module.ts'] = String.raw`// apps/api/src/agencies/agencies.module.ts
import { Module } from '@nestjs/common';
import { AgenciesController } from './agencies.controller';
import { AgenciesService } from './agencies.service';
import { AgenciesRepository } from './agencies.repository';

@Module({
  controllers: [AgenciesController],
  providers: [AgenciesService, AgenciesRepository],
})
export class AgenciesModule {}
`;

/* ------------------------------------------------------------------ */
/* WEB: config                                                         */
/* ------------------------------------------------------------------ */

files['apps/web/package.json'] = json({
  name: '@app/web',
  version: '0.1.0',
  private: true,
  scripts: {
    dev: 'next dev -p 3000',
    build: 'next build',
    start: 'next start -p 3000',
  },
  dependencies: {
    'lucide-react': '^0.460.0',
    next: '^15.0.0',
    react: '^19.0.0',
    'react-dom': '^19.0.0',
  },
  devDependencies: {
    '@tailwindcss/postcss': '^4.0.0',
    '@types/node': '^22.0.0',
    '@types/react': '^19.0.0',
    '@types/react-dom': '^19.0.0',
    postcss: '^8.4.49',
    tailwindcss: '^4.0.0',
    typescript: '^5.6.0',
  },
});

files['apps/web/tsconfig.json'] = json({
  compilerOptions: {
    target: 'ES2022',
    lib: ['dom', 'dom.iterable', 'esnext'],
    allowJs: false,
    skipLibCheck: true,
    strict: true,
    noEmit: true,
    esModuleInterop: true,
    module: 'esnext',
    moduleResolution: 'bundler',
    resolveJsonModule: true,
    isolatedModules: true,
    jsx: 'preserve',
    incremental: true,
    plugins: [{ name: 'next' }],
    paths: { '@/*': ['./src/*'] },
  },
  include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
  exclude: ['node_modules'],
});

files['apps/web/postcss.config.mjs'] = String.raw`export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
`;

files['apps/web/src/app/globals.css'] = String.raw`@import "tailwindcss";

@theme inline {
  --color-pine-950: #0b2421;
  --color-pine-900: #10332f;
  --color-pine-800: #17423d;
  --color-snow: #f6f8fa;
  --color-frost: #cfe3ec;
  --color-berry: #b3263e;
  --color-berry-dark: #8f1c31;
  --color-gold: #d9a441;
  --color-ink: #14201f;
  --font-sans: var(--font-vazir);
  --font-display: var(--font-lalezar);
}

body {
  background: var(--color-snow);
  color: var(--color-ink);
  font-family: var(--font-vazir), system-ui, sans-serif;
}

a:focus-visible,
button:focus-visible,
select:focus-visible,
input:focus-visible {
  outline: 3px solid var(--color-gold);
  outline-offset: 2px;
}

@keyframes snow-fall {
  from {
    transform: translate3d(0, -10vh, 0);
  }
  to {
    transform: translate3d(var(--drift, 20px), 110vh, 0);
  }
}

.snowflake {
  position: absolute;
  top: 0;
  border-radius: 9999px;
  background: #ffffff;
  opacity: 0.75;
  animation: snow-fall linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .snowflake {
    animation: none;
    top: var(--y, 20%);
  }
}
`;

/* ------------------------------------------------------------------ */
/* WEB: lib                                                            */
/* ------------------------------------------------------------------ */

files['apps/web/src/lib/airports.ts'] = String.raw`// apps/web/src/lib/airports.ts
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
`;

files['apps/web/src/lib/images.ts'] = String.raw`// apps/web/src/lib/images.ts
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
`;

files['apps/web/src/lib/api.ts'] = String.raw`// apps/web/src/lib/api.ts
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
`;

/* ------------------------------------------------------------------ */
/* WEB: components                                                     */
/* ------------------------------------------------------------------ */

files['apps/web/src/components/Snowfall.tsx'] = String.raw`// apps/web/src/components/Snowfall.tsx
import type { CSSProperties } from 'react';

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 2 + (i % 4),
  duration: 9 + ((i * 7) % 10),
  delay: -((i * 3) % 12),
  drift: ((i % 5) - 2) * 18,
  y: (i * 11) % 90,
}));

export function Snowfall() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={
            {
              left: f.left + '%',
              width: f.size + 'px',
              height: f.size + 'px',
              animationDuration: f.duration + 's',
              animationDelay: f.delay + 's',
              '--drift': f.drift + 'px',
              '--y': f.y + '%',
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
`;

files['apps/web/src/components/Header.tsx'] = String.raw`// apps/web/src/components/Header.tsx
import Link from 'next/link';
import { PlaneTakeoff } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-pine-950 text-snow">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl">
          <PlaneTakeoff className="size-6 text-gold" aria-hidden="true" />
          آسمان‌یار
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/flights" className="hover:text-gold">
            جستجوی پرواز
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-berry px-5 py-2 font-medium text-white hover:bg-berry-dark"
          >
            ورود
          </Link>
        </nav>
      </div>
    </header>
  );
}
`;

files['apps/web/src/components/Footer.tsx'] = String.raw`// apps/web/src/components/Footer.tsx
export function Footer() {
  return (
    <footer className="bg-pine-950 text-frost">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm leading-7">
        <p>آسمان‌یار، نمونه آموزشی آژانس بلیط هواپیما برای مسافران ایرانی.</p>
        <p>پروازها، قیمت‌ها و حساب‌های کاربری این نسخه فقط داده آزمایشی برای توسعه هستند.</p>
      </div>
    </footer>
  );
}
`;

files['apps/web/src/components/SearchForm.tsx'] = String.raw`// apps/web/src/components/SearchForm.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CalendarDays, PlaneLanding, PlaneTakeoff, Search, Users } from 'lucide-react';
import { AIRPORTS } from '@/lib/airports';

const FIELD =
  'w-full rounded-lg border border-frost bg-white px-3 py-2.5 text-ink';

export function SearchForm() {
  const router = useRouter();
  const [from, setFrom] = useState('IKA');
  const [to, setTo] = useState('IST');
  const [date, setDate] = useState('');
  const [adults, setAdults] = useState('1');

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qs = new URLSearchParams({ from, to, adults });
    if (date) qs.set('date', date);
    router.push('/flights?' + qs.toString());
  }

  return (
    <form
      onSubmit={onSubmit}
      className="relative grid gap-4 rounded-2xl bg-snow p-6 text-ink shadow-xl md:grid-cols-[1fr_1fr_auto] md:gap-0 md:p-0"
    >
      <div className="grid gap-4 md:col-span-2 md:grid-cols-2 md:p-6">
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <PlaneTakeoff className="size-4 text-berry" aria-hidden="true" />
            مبدا
          </span>
          <select className={FIELD} value={from} onChange={(e) => setFrom(e.target.value)}>
            {AIRPORTS.map((a) => (
              <option key={a.iata} value={a.iata}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <PlaneLanding className="size-4 text-berry" aria-hidden="true" />
            مقصد
          </span>
          <select className={FIELD} value={to} onChange={(e) => setTo(e.target.value)}>
            {AIRPORTS.map((a) => (
              <option key={a.iata} value={a.iata}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4 text-berry" aria-hidden="true" />
            تاریخ رفت
          </span>
          <input className={FIELD} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <Users className="size-4 text-berry" aria-hidden="true" />
            تعداد بزرگسال
          </span>
          <select className={FIELD} value={adults} onChange={(e) => setAdults(e.target.value)}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={String(n)}>
                {n.toLocaleString('fa-IR')} نفر
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="relative flex items-center justify-center border-dashed border-gold md:border-r-2 md:px-8">
        <span className="absolute -top-3 right-[-13px] hidden size-6 rounded-full bg-pine-900 md:block" aria-hidden="true" />
        <span className="absolute -bottom-3 right-[-13px] hidden size-6 rounded-full bg-pine-900 md:block" aria-hidden="true" />
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-berry px-8 py-3 font-bold text-white hover:bg-berry-dark md:w-auto"
        >
          <Search className="size-5" aria-hidden="true" />
          جستجوی پرواز
        </button>
      </div>
    </form>
  );
}
`;

/* ------------------------------------------------------------------ */
/* WEB: pages                                                          */
/* ------------------------------------------------------------------ */

files['apps/web/src/app/layout.tsx'] = String.raw`// apps/web/src/app/layout.tsx
import type { Metadata } from 'next';
import { Lalezar, Vazirmatn } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const vazir = Vazirmatn({ subsets: ['arabic', 'latin'], variable: '--font-vazir', display: 'swap' });
const lalezar = Lalezar({ subsets: ['arabic', 'latin'], weight: '400', variable: '--font-lalezar', display: 'swap' });

export const metadata: Metadata = {
  title: 'آسمان‌یار | رزرو بلیط هواپیما',
  description: 'جستجو و رزرو بلیط هواپیما از چند آژانس در یک مکان',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazir.variable + ' ' + lalezar.variable}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
`;

files['apps/web/src/app/page.tsx'] = String.raw`// apps/web/src/app/page.tsx
import Link from 'next/link';
import { Gift, Headset, ShieldCheck, Snowflake, Tag } from 'lucide-react';
import { Snowfall } from '@/components/Snowfall';
import { SearchForm } from '@/components/SearchForm';
import { DESTINATIONS, HERO_IMAGE } from '@/lib/images';

export default function HomePage() {
  const [featured, ...others] = DESTINATIONS;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-pine-900 text-snow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_IMAGE} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" />
        <Snowfall />
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-16 md:pt-24">
          <p className="flex items-center gap-2 text-gold">
            <Snowflake className="size-5" aria-hidden="true" />
            از شب یلدا تا سال نو میلادی
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-tight md:text-7xl">
            این زمستان، آسمان برای سفر باز است
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-frost">
            پرواز چند آژانس را کنار هم ببینید، قیمت نهایی را قبل از پرداخت بدانید و بلیط خود را در چند دقیقه رزرو کنید.
          </p>
          <div className="mt-10">
            <SearchForm />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-4xl text-pine-900">مقصدهای تعطیلات زمستان</h2>
        <p className="mt-2 text-pine-800">روی هر مقصد بزنید تا پروازهای نزدیک را ببینید.</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Link
            href={'/flights?from=' + featured.from + '&to=' + featured.to}
            className="group relative min-h-[26rem] overflow-hidden rounded-2xl md:row-span-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featured.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-pine-950/85 via-pine-950/10 to-transparent" />
            <div className="absolute bottom-0 p-6 text-snow">
              <p className="text-sm text-frost">{featured.country}</p>
              <p className="font-display text-4xl">{featured.city}</p>
            </div>
          </Link>
          {others.map((d) => (
            <Link
              key={d.to}
              href={'/flights?from=' + d.from + '&to=' + d.to}
              className="group relative h-48 overflow-hidden rounded-xl md:h-auto"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-pine-950/80 to-transparent" />
              <div className="absolute bottom-0 p-4 text-snow">
                <p className="text-xs text-frost">{d.country}</p>
                <p className="font-display text-2xl">{d.city}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-pine-900 text-snow">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-[auto_1fr_auto]">
          <Gift className="size-14 text-gold" aria-hidden="true" />
          <div>
            <h2 className="font-display text-3xl">یلدا، کریسمس و سال نو را کنار عزیزانتان باشید</h2>
            <p className="mt-2 max-w-2xl leading-8 text-frost">
              در روزهای پرتردد، صندلی‌ها زود پر می‌شوند. تاریخ دلخواه را انتخاب کنید و بلیط را ۱۵ دقیقه برای خودتان نگه دارید.
            </p>
          </div>
          <Link href="/flights" className="rounded-full bg-gold px-8 py-3 text-center font-bold text-pine-950 hover:bg-snow">
            دیدن همه پروازها
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
        <div className="flex gap-4">
          <ShieldCheck className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">قیمت نهایی پیش از پرداخت</h3>
            <p className="mt-1 leading-7 text-pine-800">مبلغ هر مسافر را قبل از رفتن به درگاه می‌بینید.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Tag className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">چند آژانس، یک جستجو</h3>
            <p className="mt-1 leading-7 text-pine-800">پروازهای آژانس‌های مختلف در یک فهرست مرتب می‌شوند.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Headset className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">پیگیری با کد رزرو</h3>
            <p className="mt-1 leading-7 text-pine-800">هر رزرو یک کد یکتا دارد که با آن پیگیری می‌کنید.</p>
          </div>
        </div>
      </section>
    </>
  );
}
`;

files['apps/web/src/app/flights/page.tsx'] = String.raw`// apps/web/src/app/flights/page.tsx
import Link from 'next/link';
import { searchFlights, type FlightDto } from '@/lib/api';
import { SearchForm } from '@/components/SearchForm';

type SearchParams = Promise<Record<string, string | undefined>>;

const TZ = 'Asia/Tehran';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
}

function formatDuration(from: string, to: string): string {
  const minutes = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h.toLocaleString('fa-IR') + ' ساعت' + (m ? ' و ' + m.toLocaleString('fa-IR') + ' دقیقه' : '');
}

function FlightRow({ flight }: { flight: FlightDto }) {
  return (
    <li className="grid gap-4 rounded-xl border border-frost bg-white p-5 md:grid-cols-[1fr_2fr_auto] md:items-center">
      <div>
        <p className="font-bold text-pine-900">{flight.airline.nameFa}</p>
        <p className="text-sm text-pine-800">
          پرواز {flight.flightNumber} | {flight.agency.name}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-center">
          <p className="text-2xl font-bold">{formatTime(flight.departureAt)}</p>
          <p className="text-sm text-pine-800">{flight.origin.cityFa}</p>
        </div>
        <div className="flex-1 text-center text-xs text-pine-800">
          <div className="border-t-2 border-dashed border-gold" />
          <p className="mt-1">{formatDuration(flight.departureAt, flight.arrivalAt)}</p>
          <p>{formatDay(flight.departureAt)}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">{formatTime(flight.arrivalAt)}</p>
          <p className="text-sm text-pine-800">{flight.destination.cityFa}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
        <div className="text-left md:text-right">
          <p className="text-xl font-bold text-berry">{flight.priceToman.toLocaleString('fa-IR')} تومان</p>
          <p className="text-xs text-pine-800">{flight.availableSeats.toLocaleString('fa-IR')} صندلی باقی‌مانده</p>
        </div>
        <Link href={'/booking/' + flight.id} className="rounded-full bg-berry px-6 py-2 font-medium text-white hover:bg-berry-dark">
          انتخاب پرواز
        </Link>
      </div>
    </li>
  );
}

export default async function FlightsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  let flights: FlightDto[] = [];
  let failed = false;

  try {
    flights = await searchFlights({ from: sp.from, to: sp.to, date: sp.date, adults: sp.adults });
  } catch {
    failed = true;
  }

  return (
    <>
      <section className="bg-pine-900 py-8">
        <div className="mx-auto max-w-6xl px-5">
          <SearchForm />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="font-display text-3xl text-pine-900">نتیجه جستجوی پرواز</h1>
        {failed ? (
          <p className="mt-6 rounded-lg bg-white p-5">
            سرویس جستجو در دسترس نیست. مطمئن شوید API روی پورت ۴۰۰۰ اجرا شده است.
          </p>
        ) : flights.length === 0 ? (
          <p className="mt-6 rounded-lg bg-white p-5">
            پروازی با این مشخصات پیدا نشد. تاریخ را تغییر دهید یا فرودگاه دیگری را امتحان کنید.
          </p>
        ) : (
          <ul className="mt-6 grid gap-4">
            {flights.map((f) => (
              <FlightRow key={f.id} flight={f} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
`;

files['apps/web/src/app/login/page.tsx'] = String.raw`// apps/web/src/app/login/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError('ایمیل یا رمز عبور درست نیست.');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('اتصال به سرور برقرار نشد. مطمئن شوید API اجرا شده است.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-4xl text-pine-900">ورود به حساب</h1>
      <form onSubmit={onSubmit} className="mt-8 grid gap-5 rounded-2xl bg-white p-6 shadow">
        <label className="grid gap-1.5 text-sm font-medium">
          ایمیل
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-frost px-3 py-2.5"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          رمز عبور
          <input
            type="password"
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-frost px-3 py-2.5"
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-berry">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-berry px-6 py-3 font-bold text-white hover:bg-berry-dark disabled:opacity-60"
        >
          {loading ? 'در حال ورود' : 'ورود'}
        </button>
      </form>
    </section>
  );
}
`;

files['apps/web/src/app/api/auth/login/route.ts'] = String.raw`// apps/web/src/app/api/auth/login/route.ts
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export async function POST(req: Request) {
  const payload = await req.json();
  const res = await fetch(API_URL + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) {
    return NextResponse.json(body, { status: res.status });
  }

  // Tokens live in httpOnly cookies so browser JavaScript can never read them.
  const jar = await cookies();
  const base = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
  jar.set('access_token', body.data.accessToken, { ...base, maxAge: 15 * 60 });
  jar.set('refresh_token', body.data.refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 });

  return NextResponse.json({ status: 'success', data: { user: body.data.user }, message: 'OK', errors: null });
}
`;

/* ------------------------------------------------------------------ */
/* WRITE FILES                                                         */
/* ------------------------------------------------------------------ */

let created = 0;
let skipped = 0;
for (const [relPath, content] of Object.entries(files)) {
  const full = join(ROOT, relPath);
  if (existsSync(full) && !FORCE) {
    skipped++;
    console.log('skip   ' + relPath + ' (already exists)');
    continue;
  }
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  created++;
  console.log('create ' + relPath);
}

console.log('');
console.log('Done. created=' + created + ' skipped=' + skipped);
console.log('Next: npm install  ->  npm run db:up  ->  npm run db:migrate  ->  npm run db:seed');
