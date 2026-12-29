# Hostel management

A website and three portals (admin, porter, student) for running a student hostel. Built with Next.js, Redux Toolkit and Tailwind. The Django API is on the `backend` branch.

One codebase serves many clients. Everything that differs between them lives in one file per client.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Start the API first (see the README on the `backend` branch).

## Set up a new client

1. Copy `config/brands/demo.ts` to `config/brands/<client>.ts`.
2. Change the name, colours, font, contact details, payment accounts and page text. Put their logo and photos in `public/`.
3. Add the client to the list in `config/brand.ts`.
4. Deploy with `NEXT_PUBLIC_BRAND=<client>` and `NEXT_PUBLIC_API_URL` set to their API. Next.js reads both when it builds, so build once per client.

You only choose three colours and a background. `lib/theme.ts` works out every other shade, and picks light or dark text so that buttons stay readable whatever the client chooses. Dark mode is worked out from the same colours, so there is nothing extra to set.

## Styling rules

- Use the theme names (`bg-primary`, `text-on-surface-variant`, `border-outline-variant`), never fixed colours such as `bg-teal-600`. Fixed colours will not change with the client.
- Build pages from `app/components/ui` and `app/components/form`.
- Never write a client's name in a component. Use `brand` from `config/brand.ts`.

## Where things are

| Folder | What is in it |
|---|---|
| `config/` | Client files |
| `app/(public)`, `app/(auth)`, `app/(dashboard)` | Routes |
| `app/components/portal` | Portal screens. Admin and porter share the same ones |
| `services/` | Every API call |
| `types/api.ts` | What the API returns |
