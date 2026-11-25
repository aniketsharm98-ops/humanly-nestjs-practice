import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { pool, initializeDatabase } from './db.js';
import {
  getLocationCountryCode,
  getLocationStateCode,
  normalizeTechnologies,
} from '../src/validation.js';
import { normalizeEmail, validateRegistrationFields } from './validation.js';
import { getCitiesForLocation } from './locations.js';

const app = express();
const port = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: isProduction ? [] : null,
    },
  },
}));
app.use(express.json({ limit: '20kb' }));

function sendError(res, status, code, message, fieldErrors) {
  const errors = fieldErrors
    ? Object.fromEntries(Object.entries(fieldErrors).filter(([, fieldMessage]) => fieldMessage))
    : {};
  return res.status(status).json(
    Object.keys(errors).length ? { code, message, errors } : { code, message },
  );
}

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  // Integration tests submit several registrations from one IP.
  skip: () => process.env.NODE_ENV === 'test',
  handler: (_req, res) => sendError(res, 429, 'rate_limited', 'Too many submissions. Please try again later.'),
});

app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok' });
  } catch (error) {
    next(error);
  }
});

app.get('/api/locations/cities', (req, res) => {
  const { countryCode, stateCode = '' } = req.query;
  if (typeof countryCode !== 'string' || typeof stateCode !== 'string') {
    return sendError(res, 400, 'invalid_location', 'Choose a valid country and state.');
  }

  const cities = getCitiesForLocation(countryCode, stateCode);
  if (!cities) {
    return sendError(res, 400, 'invalid_location', 'Choose a valid country and state.');
  }
  return res.json({ cities });
});

app.post('/api/registrations', registrationLimiter, async (req, res, next) => {
  const fieldErrors = validateRegistrationFields(req.body);
  const validationError = Object.values(fieldErrors).find(Boolean);
  if (validationError) {
    return sendError(res, 400, 'invalid_input', validationError, fieldErrors);
  }
  const locationCities = getCitiesForLocation(
    getLocationCountryCode(req.body.locationCountry),
    getLocationStateCode(req.body.locationCountry, req.body.locationState),
  );
  if (locationCities?.length && !locationCities.includes(req.body.city.trim())) {
    return sendError(res, 400, 'invalid_input', 'Choose a city listed for the selected country and state.');
  }

  try {
    const {
      fullName,
      email,
      countryCode,
      phoneNumber,
      locationCountry,
      locationState,
      city,
      linkedinUrl = '',
      primaryExpertise,
      primaryExpertiseOther,
      technologies,
      experienceLevel,
      professionalStatus,
      interests,
      contributions,
      githubPortfolioUrl,
      personalWebsiteUrl,
      updatesConsent,
    } = req.body;

    // Detect actual column names in the DB (handles legacy vs current schema)
    const colCheck = await pool.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'users'
       AND column_name IN ('country','state_province','total_experience','location_country','location_state','experience_level')`,
    );
    const existingCols = new Set(colCheck.rows.map((r) => r.column_name));
    const colCountry = existingCols.has('location_country') ? 'location_country' : 'country';
    const colState = existingCols.has('location_state') ? 'location_state' : 'state_province';
    const colExp = existingCols.has('experience_level') ? 'experience_level' : 'total_experience';

    const result = await pool.query(
      `INSERT INTO users (
         full_name, email, password_hash, phone_number, skills, other_skill, terms_accepted_at,
         ${colCountry}, ${colState}, city, linkedin_url, primary_expertise, technologies, ${colExp},
         professional_status, interests, contributions, github_portfolio_url,
         personal_website_url, updates_consent
       )
       VALUES ($1, $2, NULL, $3, '{}', '', NULL, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       ON CONFLICT (LOWER(email)) DO NOTHING
       RETURNING id, full_name, email, phone_number,
         ${colCountry} AS location_country, ${colState} AS location_state,
         city, linkedin_url, primary_expertise, technologies, ${colExp} AS experience_level,
         professional_status, interests, contributions,
         github_portfolio_url, personal_website_url, updates_consent, created_at`,
      [
        fullName.trim(),
        normalizeEmail(email),
        `${countryCode}${phoneNumber}`,
        locationCountry,
        locationState,
        city.trim(),
        linkedinUrl.trim(),
        primaryExpertise === 'Other' ? primaryExpertiseOther.trim() : primaryExpertise,
        normalizeTechnologies(technologies),
        experienceLevel,
        professionalStatus,
        interests,
        contributions,
        githubPortfolioUrl.trim(),
        personalWebsiteUrl.trim(),
        updatesConsent,
      ],
    );

    if (!result.rowCount) {
      const message = 'This email address has already been registered.';
      return sendError(res, 409, 'email_in_use', message, { email: message });
    }

    const row = result.rows[0];
    return res.status(201).json({
      registration: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phoneNumber: row.phone_number,
        locationCountry: row.location_country,
        locationState: row.location_state,
        city: row.city,
        linkedinUrl: row.linkedin_url,
        primaryExpertise: row.primary_expertise,
        technologies: row.technologies,
        experienceLevel: row.experience_level,
        professionalStatus: row.professional_status,
        interests: row.interests,
        contributions: row.contributions,
        githubPortfolioUrl: row.github_portfolio_url,
        personalWebsiteUrl: row.personal_website_url,
        updatesConsent: row.updates_consent,
        createdAt: row.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

const distPath = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/.*/, (_req, res) => res.sendFile(resolve(distPath, 'index.html')));
}

app.use((error, _req, res, _next) => {
  console.error('Request failed:', error);
  if (res.headersSent) return;
  // Safety net for the unique index on LOWER(email) if a concurrent request wins the race.
  if (error?.code === '23505') {
    const message = 'This email address has already been registered.';
    return sendError(res, 409, 'email_in_use', message, { email: message });
  }
  return sendError(res, 500, 'internal_error', 'The server could not save your registration.');
});

await initializeDatabase();
const server = app.listen(port, () => {
  console.info(`AIML registration API listening on http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  });
}
