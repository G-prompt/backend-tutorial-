import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { findUserById } from '../models/userModel.js';

dotenv.config();

export async function requireAuth(req, res, next) {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ statusCode: 401, data: null, error: 'Unauthorized' });

    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    const user = await findUserById(decoded.id);
    if (!user) return res.status(401).json({ statusCode: 401, data: null, error: 'Unauthorized' });

    req.user = user;
    return next();
  } catch (err) {
    console.error('Auth middleware error', err);
    return res.status(401).json({ statusCode: 401, data: null, error: 'Unauthorized' });
  }
}

export default { requireAuth };
