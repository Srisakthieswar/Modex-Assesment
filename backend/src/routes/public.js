// src/routes/public.js
const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/slots', async (req, res) => {
  try {
    const r = await pool.query('SELECT id, doctor_id, start_time, end_time, capacity FROM slots ORDER BY start_time LIMIT 100');
    return res.json(r.rows);
  } catch (err) {
    console.error('public_slots_error', err);
    return res.status(500).json({ error: 'public_slots_error' });
  }
});

module.exports = router;
