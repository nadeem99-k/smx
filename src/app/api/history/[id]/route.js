import { NextResponse } from 'next/server';
import { deleteHistoryItem } from '@/lib/history';

export const dynamic = 'force-dynamic';

export async function DELETE(_request, { params }) {
  try {
    const { id } = await params;
    const deleted = await deleteHistoryItem(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Image not found in history.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete image.' },
      { status: 500 }
    );
  }
}
