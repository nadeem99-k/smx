import { NextResponse } from 'next/server';
import { listHistoryItems } from '@/lib/history';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const items = await listHistoryItems();
    return NextResponse.json({ success: true, items });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load image history.' },
      { status: 500 }
    );
  }
}
