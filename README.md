# Alferid Meded portfolio

Portfolio website for the graphic designer Alferid Meded, with an admin area where he adds and edits his own projects and reads contact messages.

## How it is built

- **Website:** React, Vite, Tailwind CSS, React Router (hosted on Vercel).
- **API:** Node, Express, Prisma (hosted on Render).
- **Database:** PostgreSQL (Neon in production, Docker locally).
- **Images:** Cloudinary (uploaded straight from the browser with a signed permission).
- **Email:** Resend (contact form notifications).
- Vercel forwards every /api request to the Render server (see vercel.json), so the site and the API share one address and login cookies work.

## Run it locally

1. Start Docker Desktop, then from the repo root:

        docker compose up -d

2. API (second terminal):

        cd server
        npm install
        npm run dev

3. Website (third terminal, repo root):

        npm install
        npm run dev

The site is at http://localhost:5173 and the admin at http://localhost:5173/admin.

## Environment variables (server/.env)

Names only, copy server/.env.example and fill in the values:

- DATABASE_URL, DIRECT_URL: database addresses (pooled and direct in production)
- JWT_SECRET: signs login sessions and encrypts the two-factor secret (use a different one in production)
- RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM: contact form email
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET: image uploads
- TRUST_PROXY: number of proxies in front of the API in production
- NODE_ENV: production on Render

Never commit .env files. In production the same variables live in Render's Environment settings.

## Common tasks

- **Create or reset the admin account:** npm run admin:create (inside server) with ADMIN_EMAIL and ADMIN_PASSWORD set in the terminal session.
- **Turn off two-factor for a locked-out owner:** npm run admin:reset-2fa with ADMIN_EMAIL set.
- **Change the database:** edit server/prisma/schema.prisma, run npx prisma migrate dev locally, and run npx prisma migrate deploy against production before pushing the code.
- **Release:** push to main. Render redeploys the API and Vercel redeploys the website.

## Good to know

- The free Render server sleeps after 15 idle minutes, so the first visit can be slow.
- New projects added in the admin appear first, and the first project is the featured one on the home page.
- Visitor addresses can be faked behind the proxies, so rate limits that depend on them are not relied on for security.
