// src/routes/admin.js
const express = require('express');
const pool = require('../db');

const router = express.Router();

/**
 * POST /admin/doctors
 * body: { name, specialization }
 */
router.post('/doctors', async (req, res) => {
  const { name, specialization } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const result = await pool.query(
      'INSERT INTO doctors(name, specialization) VALUES ($1, $2) RETURNING *',
      [name, specialization || null]
    );
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('admin_create_doctor_error', err);
    return res.status(500).json({ error: 'db_error' });
  }
});

/**
 * POST /admin/slots
 * body: { doctor_id, start_time, end_time, capacity }
 */
router.post('/slots', async (req, res) => {
  const { doctor_id, start_time, end_time, capacity } = req.body;
  if (!doctor_id || !start_time || !end_time) {
    return res.status(400).json({ error: 'doctor_id, start_time, end_time are required' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO slots(doctor_id, start_time, end_time, capacity)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [doctor_id, start_time, end_time, capacity || 1]
    );
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('admin_create_slot_error', err);
    return res.status(500).json({ error: 'db_error' });
  }
});

module.exports = router;
