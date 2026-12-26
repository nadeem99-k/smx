import { NextResponse } from 'next/server';
import { getPoolStatus } from '@/lib/agnes';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = getPoolStatus();
  return NextResponse.json(status);
}
