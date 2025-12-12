// src/db.js
const { Pool } = require('pg');
const connectionString = process.env.DATABASE_URL || 'postgresql://dev:devpass@localhost:5432/doctor_booking';
const pool = new Pool({ connectionString });
module.exports = pool;