// src/worker/expiryWorker.js
require('dotenv').config();
const { Worker } = require('bullmq');
const pool = require('../db');

const connection = { host: process.env.REDIS_HOST || '127.0.0.1', port: process.env.REDIS_PORT || 6379 };

const worker = new Worker('appointmentExpiry', async job => {
  const { appointmentId } = job.data;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query('SELECT status FROM appointments WHERE id=$1 FOR UPDATE', [appointmentId]);
    if (res.rowCount === 0) { await client.query('ROLLBACK'); return; }
    const status = res.rows[0].status;
    if (status === 'PENDING') {
      await client.query('UPDATE appointments SET status = $1, updated_at = now() WHERE id = $2', ['FAILED', appointmentId]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('expiry_worker_error', err);
    throw err;
  } finally {
    client.release();
  }
}, { connection });

worker.on('failed', (job, err) => {
  console.error('expiry job failed', job.id, err);
});