import cors from 'cors';
import express from 'express';

const app = express();

app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default app;
