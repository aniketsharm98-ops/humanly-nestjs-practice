# AIML Developers Network

A responsive community registration page backed by an Express API and PostgreSQL.

## Requirements

- Node.js 20.19+ (or 22.12+)
- PostgreSQL

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a PostgreSQL database named `aiml` (or choose another name).
3. Copy `.env.example` to `.env` and set `DATABASE_URL` to the connection string for that database. For example:

   ```env
   DATABASE_URL=postgresql://postgres:password@localhost:5432/aiml
   ```

   Set `PGSSL=true` when the database provider requires SSL.

4. Start the API and Vite development server:

   ```sh
   npm run dev
   ```

The API initializes the database schema from `server/schema.sql` on startup. The Vite server proxies `/api` requests to the API at `http://localhost:3001`.

## Production

Build the frontend and start the Express server:

```sh
npm run build
npm start
```

The Express server serves the built frontend and exposes `GET /api/health` and `POST /api/registrations`.

### Read-only admin portal

The admin panel is available at `/admin`. It displays only registration rows read from
`public.users`; it has no mock data, analytics, or record mutation endpoints. Configure either the
single-admin password login or Cognito Hosted UI authentication before granting access.

For one administrator with a name and password, set `ADMIN_LOGIN_NAME`,
`ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET`. Generate a salted scrypt hash and a random
session key with:

```sh
node scripts/generate-admin-credentials.js
```

The script asks for the administrator name and password (password input is hidden), then prints
the environment values to configure locally or in Elastic Beanstalk. Do not use a weak or reused
password for a public deployment. Passwords are never stored in the repository as plaintext.
Locally, put these three values in `.env.admin`; that file is ignored by Git and loaded only by
`npm run dev`. In Elastic Beanstalk, set them as environment properties. When these values are
configured, this one password-protected administrator is the only admin login method enabled.

Alternatively, configure these values for Cognito Hosted UI authorization-code flow with PKCE:

- `COGNITO_DOMAIN`: HTTPS Cognito Hosted UI domain.
- `COGNITO_CLIENT_ID`: public app client ID with authorization code flow and PKCE enabled.
- `COGNITO_ISSUER`: exact user-pool issuer URL, such as
  `https://cognito-idp.ap-southeast-2.amazonaws.com/ap-southeast-2_XXXXXXXXX`.
- `ADMIN_COGNITO_REDIRECT_URI`: registered callback URL ending in
  `/api/admin/auth/callback` (locally `http://localhost:5173/api/admin/auth/callback`).
- `ADMIN_EMAILS`: comma-separated allowlist of administrator email addresses.
- `ADMIN_SESSION_SECRET`: at least 32 random bytes, stored as a deployment secret. Generate one
  with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`.

Register the callback URL in the Cognito app client, enable the `openid` and `email` scopes, and
use a public client with PKCE (no client secret). If neither authentication method is configured,
the admin portal does not return database records.

## Validation

Registration API integration tests use `TEST_DATABASE_URL` and are skipped unless it points to a
dedicated test database. They never use the application's `DATABASE_URL`, which may point to a
live deployment.

```sh
npm test
npm run lint
```
