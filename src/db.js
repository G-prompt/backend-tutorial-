import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env from project root first, then fall back to src/.env
const rootEnv = path.resolve(process.cwd(), '.env');
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcEnv = path.resolve(__dirname, '.env');

const loadedRoot = dotenv.config({ path: rootEnv });
let loadedSrc;
if (loadedRoot.error) {
    loadedSrc = dotenv.config({ path: srcEnv });
    if (loadedSrc.error) {
        console.debug(`.env not found at ${rootEnv} or ${srcEnv}`);
    } else {
        console.debug(`Loaded env from ${srcEnv}`);
    }
} else {
    console.debug(`Loaded env from ${rootEnv}`);
}

// Debug info: show whether DATABASE_URL is present (masked)
const dbUrl = process.env.DATABASE_URL;
if (dbUrl) {
    const masked = dbUrl.length > 20 ? dbUrl.slice(0, 10) + '...' + dbUrl.slice(-10) : dbUrl;
    console.debug(`DATABASE_URL is present (masked): ${masked}`);
} else {
    console.debug('DATABASE_URL is not present in environment after dotenv load.');
}

const rawDatabaseUrl = process.env.DATABASE_URL;
if (!rawDatabaseUrl) {
    console.error('DATABASE_URL is not set. Please add it to your .env or environment.');
}

// Ensure the connection string is a string (pg expects a string password inside)
const connectionString = rawDatabaseUrl != null ? String(rawDatabaseUrl) : undefined;

export const pool = new Pool({
    connectionString,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export default pool;