import { NextResponse } from 'next/server';
import { fetchImageBuffer } from '@/lib/history';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const rawUrl = request.nextUrl.searchParams.get('url') || '';
  if (!rawUrl) {
    return NextResponse.json(
      { success: false, error: 'Missing image url parameter.' },
      { status: 400 }
    );
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid image URL.' },
      { status: 400 }
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return NextResponse.json(
      { success: false, error: 'Unsupported URL protocol.' },
      { status: 400 }
    );
  }

  try {
    const { buffer, mimeType } = await fetchImageBuffer(parsed.toString());
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(buffer.length),
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to fetch image.' },
      { status: 502 }
    );
  }
}
