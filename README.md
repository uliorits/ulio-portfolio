# Ulio MVP

Production-ready MVP for a dual-track personal portfolio platform:

- `/ulio/dev` for developer and UI/UX portfolio
- `/ulio/sc` for cybersecurity portfolio

Both tracks share one codebase, one backend, and one admin dashboard.

## Stack

- Next.js (App Router, full-stack JavaScript)
- MongoDB + Mongoose
- Tailwind CSS
- Cloudinary uploads
- httpOnly JWT admin auth

## Features Implemented

- Public routes:
  - `/ulio/dev`
  - `/ulio/sc`
  - `/ulio/dev/projects/[slug]`
  - `/ulio/sc/projects/[slug]`
- Hidden admin access: tap `Ulio` logo 4 times to reveal login modal
- Protected admin route:
  - `/admin`
- Protected admin APIs under `/api/admin/*`
- Admin dashboard:
  - Track selector (`dev`, `sc`, `global`)
  - Track settings editor (hero, CTAs, section visibility/order, footer links, social links, resume, featured projects, accent color)
  - Global identity/contact settings
  - Project CRUD with Notion-like TipTap editor:
    - Slash commands (`/`)
    - Real-time editing with autosave
    - Edit / Preview / Split view modes
    - Drag handle block reordering
    - Rich blocks: heading, paragraph, lists, callout, image, video embed, file attachment, code block, divider
  - Skill groups and skills CRUD
  - Certification CRUD (SC track)
  - Media library and uploads
- Security controls:
  - bcrypt password hashing
  - Login rate limiting
  - Middleware protection for admin pages and APIs
  - Input validation/sanitization
  - Upload file type/size checks
  - Draft projects excluded from public rendering
  - `robots` policy disallowing admin paths

## Data Models

- `AdminUser`
- `TrackSettings`
- `GlobalSettings`
- `Project`
- `Asset`
- `SkillGroup`
- `Skill`
- `Certification`
- `FooterLinks`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment template:

```bash
cp .env.example .env.local
```

3. Set environment values in `.env.local`:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=long_random_secret
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=strong_password_here
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. Seed the first admin user:

```bash
npm run seed-admin
```

5. Start development server:

```bash
npm run dev
```

6. Open the app:
- Public: `http://localhost:3000/ulio/dev` or `http://localhost:3000/ulio/sc`
- Admin login: tap `Ulio.` 4 times, then sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`

## Production Notes

- Use strong `JWT_SECRET` and secure admin credentials.
- Deploy with HTTPS so secure cookies are always enforced.
- Restrict MongoDB Atlas network and credentials.
- Configure Cloudinary folder policy and retention lifecycle for assets.
- Add persistent distributed rate limiter (Redis) for multi-instance deployments.
