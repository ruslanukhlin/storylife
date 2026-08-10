import { config } from 'dotenv';

config();

const DEFAULT_ORIGINS = ['http://localhost:3000'];

export function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET ?? process.env.JWT_SECTET;

    if (!secret) {
        throw new Error('JWT_SECRET is not set');
    }

    return secret;
}

export function getCorsOrigins(): string[] {
    const origins = process.env.CORS_ORIGIN;

    if (!origins) return DEFAULT_ORIGINS;

    return origins
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
}
