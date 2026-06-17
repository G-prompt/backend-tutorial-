import express from 'express';
import dotenv from 'dotenv';
import authRoutes from './routes/authroutes.js';

dotenv.config();

const app = express();

app.use(express.json());

app.use('/api/auth', authRoutes);

app.get('/', (req, res) => res.send('Hello from backend_tutorial'));

export default app;
