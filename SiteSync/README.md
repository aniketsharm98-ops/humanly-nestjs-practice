# SiteSync — Complete CMS Platform

**Tagline:** *Update Once. Live Everywhere.*

SiteSync is a full-stack Content Management System built with **React + Vite (JavaScript/JSX + CSS)**, **Node.js + Express.js**, **Prisma ORM**, and **PostgreSQL**.

## Architecture

- **`client/`** — React + Vite frontend containing both the **Public Website** (`/`, `/page/:slug`, `/blog`, `/blog/:slug`) and the **Admin Panel** (`/admin`, `/admin/login`, etc.).
- **`server/`** — Express REST API with layered `routes/`, `controllers/`, `services/`, `middleware/`, `validators/`, `utils/`, `uploads/`, and `prisma/` schema + seed script.

## Features

- **Admin Authentication**: JWT authentication (`bcryptjs` password hashing, protected `/api/admin/*` routes).
- **Dashboard**: Real-time counts for pages, posts, published content, media assets, navigation menus, quick actions, and live PostgreSQL activity & notification feed.
- **Pages CMS**: Create, edit, delete, draft/publish/unpublish, custom slugs, homepage assignment, live preview, and SEO fields.
- **Blog & Posts**: Categories, tags, featured images from Media Library, publish dates, draft/published workflow, and previews.
- **Media Library**: Local multipart image upload (`uploads/`), metadata stored in PostgreSQL, alt text editing, URL copy, and deletion.
- **Navigation Management**: Create Header/Footer/Custom menus, add/edit/remove items, and reorder links dynamically.
- **SEO Management**: Global SEO defaults + per-page/per-post SEO title, meta description, URL slug, canonical URL, no-index flag, and SERP preview.
- **Site Settings**: Website name, tagline, description, logo, hero section, contact info, footer text, posts per page, and maintenance mode.
- **Public Website**: Dynamically consumes `/api/public/*` from PostgreSQL and strictly excludes draft content.

## Local Setup (Windows CMD)

### 1. Install dependencies
```cmd
cd server
npm install
cd ..\client
npm install
```

### 2. Configure PostgreSQL & Environment Variables
Copy `server\.env.example` to `server\.env`:
```cmd
cd ..\server
copy .env.example .env
```
Edit `server\.env` and set your PostgreSQL credentials in `DATABASE_URL` and a strong `JWT_SECRET`.

Create the PostgreSQL database (using `psql` or pgAdmin):
```cmd
psql -U postgres -c "CREATE DATABASE sitesync;"
```

### 3. Generate Prisma Client, Run Migrations, and Seed Data
```cmd
cd server
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
```

### 4. Start Backend & Frontend
Terminal 1 (Backend API on port `5000`):
```cmd
cd server
npm run dev
```

Terminal 2 (Frontend on port `5173`):
```cmd
cd client
npm run dev
```

Open `http://localhost:5173` for the Public Website and `http://localhost:5173/admin` for the Admin Panel.
