# FastFood — backend (NestJS + PostgreSQL)

Figma dizayni (`FastFood for pdp`) uchun REST API. Frontend shu API'ga
`VITE_DATA_SOURCE=api` rejimida ulanadi.

## Ishga tushirish

```bash
npm install
cp .env.example .env      # DATABASE_URL ni o'z bazangizga moslang

# Postgres: Docker orqali
docker compose up -d      # postgres:16-alpine, 5432
# yoki mashinada o'rnatilgan Postgres'dan foydalaning

npm run db:push           # schema.prisma dagi jadvallarni bazaga qo'llaydi
npm run start:dev         # http://localhost:3000/api
```

Barcha ma'lumot `.env` dagi `DATABASE_URL` ko'rsatgan Postgres bazasidan olinadi
(`prisma.config.ts` va `PrismaService` shu o'zgaruvchini o'qiydi):

```
DATABASE_URL=postgresql://user:parol@host:5432/fastfood
```

Jadvallarni ko'rish/tahrirlash uchun `npm run db:studio`, migratsiya uchun
`npm run db:migrate`.

## Endpointlar

| Metod | Yo'l | Izoh |
| --- | --- | --- |
| POST | `/api/auth/login` | `{ login, password }` → `{ token, name }` |
| GET | `/api/orders?status=new` | Buyurtmalar (status: new/accepted/sent/closed) |
| GET | `/api/orders/:id` | Bitta buyurtma |
| POST | `/api/orders` | Yangi buyurtma (mahsulotlar ro'yxati bilan) |
| PATCH | `/api/orders/:id/status` | Statusni o'zgartirish |
| GET/POST/PATCH/DELETE | `/api/products` | Maxsulotlar |
| GET/POST/PATCH/DELETE | `/api/categories` | Kategoriyalar |
| GET/POST/PATCH/DELETE | `/api/branches` | Filiallar |
| GET/POST/PATCH/DELETE | `/api/customers` | Mijozlar |
| GET/POST/PATCH/DELETE | `/api/catalogs` | Kataloglar (filial + maxsulotlar to'plami) |
| GET | `/api/reports/rows` | Xisobot jadvali |
| GET | `/api/reports/summary` | Grafiklar + to'lov turlari |

Javob shakllari frontenddagi `src/data/types.ts` bilan bir xil, shuning uchun
mock va API rejimlari almashtirilganda UI o'zgarmaydi.

## Ma'lumot

Loyihada seed fayli yo'q — filial, kategoriya, maxsulot va buyurtmalar
`DATABASE_URL` dagi bazadan o'qiladi. Yangi yozuvlar admin panel (WEB) yoki
API orqali qo'shiladi.

Admin: `.env` dagi `ADMIN_LOGIN` / `ADMIN_PASSWORD` (standart `MaxWayXadra` / `admin123`).
Shu ma'lumot bilan birinchi marta kirilganda admin foydalanuvchi bazada
avtomatik yaratiladi.
