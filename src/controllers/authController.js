
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmail, createUser } from '../models/userModel.js';

dotenv.config();

function response(res, statusCode, data = null, error = null) {
    return res.status(statusCode).json({ statusCode, data, error });
}

export async function signup(req, res) {
    try {
        const { username, email, password } = req.body || {};
        if (!username || !email || !password) {
            return response(res, 400, null, 'username, email and password are required');
        }

        const existing = await findUserByEmail(email);
        if (existing) return response(res, 400, null, 'User already exists');

        const hash = await bcrypt.hash(password, 10);
        const user = await createUser({ username, email, password: hash });

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'dev_secret', {
            expiresIn: '7d',
        });

        return response(res, 201, { user, token }, null);
    } catch (err) {
        console.error('Signup error', err);
        return response(res, 500, null, 'Internal server error');
    }
}

export async function login(req, res) {
    try {
        const { email, password } = req.body || {};
        if (!email || !password) return response(res, 400, null, 'email and password required');

        const user = await findUserByEmail(email);
        if (!user) return response(res, 401, null, 'Invalid credentials');

        const match = await bcrypt.compare(password, user.password);
        if (!match) return response(res, 401, null, 'Invalid credentials');

        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'dev_secret', {
            expiresIn: '7d',
        });

        // Do not return password
        delete user.password;

        return response(res, 200, { user, token }, null);
    } catch (err) {
        console.error('Login error', err);
        return response(res, 500, null, 'Internal server error');
    }
}

export default { signup, login };
