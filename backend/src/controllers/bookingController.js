// src/controllers/bookingController.js (debug build)
const express = require('express');
const pool = require('../db');
const { Queue } = require('bullmq');

const connection = { host: process.env.REDIS_HOST || '127.0.0.1', port: parseInt(process.env.REDIS_PORT || '6379') };
const expiryQueue = new Queue('appointmentExpiry', { connection });

const router = express.Router();

router.post('/', async (req, res) => {
  const { slotId, patient } = req.body;
  if (!slotId || !patient || !patient.name) return res.status(400).json({ error: 'slotId and patient.name required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const slotRes = await client.query('SELECT capacity FROM slots WHERE id = $1 FOR UPDATE', [slotId]);
    if (slotRes.rowCount === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'slot_not_found' }); }
    const capacity = slotRes.rows[0].capacity;

    const countRes = await client.query(
      `SELECT COUNT(*)::int as cnt FROM appointments WHERE slot_id=$1 AND status IN ('PENDING','CONFIRMED')`,
      [slotId]
    );
    const used = parseInt(countRes.rows[0].cnt, 10);
    if (used >= capacity) { await client.query('ROLLBACK'); return res.status(409).json({ error: 'no_capacity' }); }

    let patientId;
    if (patient.phone) {
      const existing = await client.query('SELECT id FROM patients WHERE phone=$1 LIMIT 1', [patient.phone]);
      if (existing.rowCount > 0) patientId = existing.rows[0].id;
    }
    if (!patientId) {
      const pRes = await client.query('INSERT INTO patients(name, phone, email) VALUES($1,$2,$3) RETURNING id',
        [patient.name, patient.phone || null, patient.email || null]);
      patientId = pRes.rows[0].id;
    }

    const insertRes = await client.query(
      `INSERT INTO appointments(slot_id, patient_id, status, created_at, updated_at)
       VALUES($1,$2,'PENDING', now(), now()) RETURNING id`,
      [slotId, patientId]
    );
    const appointmentId = insertRes.rows[0].id;

    // --- DEBUG WRAPPER AROUND expiryQueue.add ---
    try {
      const job = await expiryQueue.add('expire', { appointmentId }, { delay: 2 * 60 * 1000, removeOnComplete: true });
      console.log('booking: expiry job added', { appointmentId, jobId: job.id });
    } catch (err) {
      console.error('booking: expiryQueue.add failed', { appointmentId, err: (err && err.message) || err });
      // still proceed — but log the failure
    }
    // --- END DEBUG WRAPPER ---

    await client.query('COMMIT');
    res.json({ appointmentId, status: 'PENDING' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('booking_error', err);
    res.status(500).json({ error: 'booking_error' });
  } finally {
    client.release();
  }
});

// keep confirm/get endpoints unchanged
router.post('/:id/confirm', async (req, res) => {
  const appointmentId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const apptRes = await client.query('SELECT slot_id, status FROM appointments WHERE id=$1 FOR UPDATE', [appointmentId]);
    if (apptRes.rowCount === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'appointment_not_found' }); }
    const { slot_id: slotId, status } = apptRes.rows[0];
    if (status !== 'PENDING') { await client.query('ROLLBACK'); return res.status(400).json({ error: 'only_pending_can_be_confirmed' }); }

    const slotRes = await client.query('SELECT capacity FROM slots WHERE id = $1 FOR UPDATE', [slotId]);
    const capacity = slotRes.rows[0].capacity;
    const countRes = await client.query(
      `SELECT COUNT(*)::int as cnt FROM appointments WHERE slot_id=$1 AND status IN ('PENDING','CONFIRMED')`,
      [slotId]
    );
    const used = parseInt(countRes.rows[0].cnt, 10);

    if (used > capacity) {
      await client.query(`UPDATE appointments SET status='FAILED', updated_at=now() WHERE id=$1`, [appointmentId]);
      await client.query('COMMIT');
      return res.status(409).json({ error: 'no_capacity_to_confirm' });
    }

    await client.query(`UPDATE appointments SET status='CONFIRMED', updated_at=now() WHERE id=$1`, [appointmentId]);
    await client.query('COMMIT');
    res.json({ appointmentId, status: 'CONFIRMED' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('confirm_error', err);
    res.status(500).json({ error: 'confirm_error' });
  } finally {
    client.release();
  }
});

router.get('/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const r = await pool.query('SELECT id, slot_id, patient_id, status, created_at, updated_at FROM appointments WHERE id=$1', [id]);
    if (r.rowCount === 0) return res.status(404).json({ error: 'not_found' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error('get_appointment_error', err);
    res.status(500).json({ error: 'db_error' });
  }
});

module.exports = router;
