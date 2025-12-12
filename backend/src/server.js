const publicRoutes = require('./routes/public');
// src/server.js
require('dotenv').config();
const express = require('express');
const app = express();

const adminRoutes = require('./routes/admin');
const bookingRoutes = require('./controllers/bookingController');

const PORT = process.env.PORT || 4000;

app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/admin', adminRoutes);
app.use('/appointments', bookingRoutes);

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
// public routes (slots)
app.use('/api', publicRoutes);
