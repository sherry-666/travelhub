import type { NextRequest } from 'next/server';
import { handlers } from '@/auth';

// Auth.js endpoints (sign-in, callback, sign-out, session). 404 while sign-in is not configured.
const off = () => new Response('Not found', { status: 404 });
export const GET = (req: NextRequest) => (handlers ? handlers.GET(req) : off());
export const POST = (req: NextRequest) => (handlers ? handlers.POST(req) : off());
