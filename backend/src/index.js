import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import battleRoutes from './routes/battles.js';
import characterRoutes from './routes/characters.js';
import shopRoutes from './routes/shop.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/battles', battleRoutes);
app.use('/api/characters', characterRoutes);
app.use('/api/shop', shopRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
