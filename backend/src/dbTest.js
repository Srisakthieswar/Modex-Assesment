require('dotenv').config();
const { Pool } = require('pg');

(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const r = await pool.query('SELECT now() as now');
    console.log('Postgres connected. Now:', r.rows[0].now);
  } catch (err) {
    console.error('Postgres connection error:', err.message || err);
  } finally {
    await pool.end().catch(()=>{});
  }
})();
