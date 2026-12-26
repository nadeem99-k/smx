import { NextResponse } from 'next/server';
import { getHistoryImageFile } from '@/lib/history';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const result = await getHistoryImageFile(id);

    if (!result) {
      return NextResponse.json(
        { success: false, error: 'Image not found.' },
        { status: 404 }
      );
    }

    const { entry, buffer, mimeType } = result;
    const isDownload = request.nextUrl.searchParams.get('download') === '1';
    const ext = entry.ext || 'png';
    const downloadName = `bra-${entry.mode || 'image'}-${entry.id.slice(0, 8)}.${ext}`;

    const headers = {
      'Content-Type': mimeType,
      'Content-Length': String(buffer.length),
      'Cache-Control': 'private, max-age=86400',
    };

    if (isDownload) {
      headers['Content-Disposition'] = `attachment; filename="${downloadName}"`;
    }

    return new NextResponse(buffer, { status: 200, headers });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load image.' },
      { status: 500 }
    );
  }
}
