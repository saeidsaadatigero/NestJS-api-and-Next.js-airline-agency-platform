# Airline Agency Platform
<img width="1337" height="812" alt="image" src="https://github.com/user-attachments/assets/04e29652-3149-4d1f-ae08-06628fc8151a" />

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
