import pg from 'pg';
import 'dotenv/config';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const rows = await pool.query(
  'SELECT id, email, phone_number FROM users ORDER BY id',
);
console.log('USERS:', rows.rows);

const dupes = await pool.query(
  `SELECT phone_number, count(*)::int AS total
     FROM users
    GROUP BY phone_number
   HAVING count(*) > 1`,
);
console.log('DUPLICATE PHONES:', dupes.rows);

const indexes = await pool.query(
  "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users' ORDER BY indexname",
);
console.log('INDEXES:', indexes.rows);

await pool.end();
