const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const requestRoutes = require('./routes/requestRoutes');

const app = express();

app.use(cors());
app.use(express.json());

const noCache = require('./middleware/noCacheMiddleware');
app.use('/api', noCache); 
const userRoutes = require('./routes/userRoutes');
app.use('/api/users', noCache, userRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/uploads', express.static('uploads'));
module.exports = app;
