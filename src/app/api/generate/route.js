import { NextResponse } from 'next/server';
import { ALLOWED_MODELS, DEFAULT_MODEL, generateImage } from '@/lib/agnes';
import { fetchImageBuffer, saveHistoryImage } from '@/lib/history';
import { ALLOWED_MODES } from '@/lib/prompts';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request) {
  try {
    const formData = await request.formData();

    const image = formData.get('image');
    const mode = String(formData.get('mode') || '').trim();
    const requestedModel = String(formData.get('model') || DEFAULT_MODEL).trim();
    const prompt = String(formData.get('prompt') || '').trim();

    if (!image || typeof image === 'string' || typeof image.arrayBuffer !== 'function') {
      return NextResponse.json(
        { success: false, error: 'Please upload an image file.', retryable: false },
        { status: 400 }
      );
    }

    if (!image.type || !image.type.startsWith('image/')) {
      return NextResponse.json(
        { success: false, error: 'Invalid file type. Only image files are allowed.', retryable: false },
        { status: 400 }
      );
    }

    if (image.size === 0) {
      return NextResponse.json(
        { success: false, error: 'Uploaded image file is empty.', retryable: false },
        { status: 400 }
      );
    }

    if (image.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Image is too large. Maximum size is 10MB.', retryable: false },
        { status: 400 }
      );
    }

    if (!ALLOWED_MODES.includes(mode)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid mode. Allowed modes: ${ALLOWED_MODES.join(', ')}.`,
          retryable: false,
        },
        { status: 400 }
      );
    }

    if (!ALLOWED_MODELS.includes(requestedModel)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid model. Allowed models: ${ALLOWED_MODELS.join(', ')}.`,
          retryable: false,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await image.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { urls, model: usedModel } = await generateImage(
      prompt,
      buffer,
      mode,
      requestedModel,
      {
        budgetMs: 120000,
        requestTimeoutMs: 45000,
        maxQueueFullRetries: 6,
        maxTimeouts: 4,
      }
    );

    let historyItem = null;
    let historyDataUri = null;
    let saveError = null;
    const isServerless = Boolean(
      process.env.VERCEL ||
        process.env.AWS_LAMBDA_FUNCTION_NAME ||
        process.env.NETLIFY
    );

    if (urls[0]) {
      // On serverless deployments (Vercel/Netlify/Lambda), the filesystem is ephemeral
      // across instances — always return a compact fallback data URI so the browser
      // saves the exact image permanently in IndexedDB + localStorage with zero CORS issues.
      try {
        historyItem = await saveHistoryImage({
          imageSource: urls[0],
          mode,
          model: usedModel,
          prompt,
        });
      } catch (saveErr) {
        saveError = saveErr?.message || 'Could not persist image on server storage.';
        console.error('Failed to save image to server history:', saveErr);
      }

      if (!historyItem || isServerless) {
        try {
          // Never duplicate urls[0] if it is already a data URI; client reads urls[0] directly.
          // Cap base64 fallback to 1.8MB binary (~2.4MB base64) to stay safely under Vercel's 4.5MB body limit.
          if (urls[0].startsWith('http')) {
            const fetched = await fetchImageBuffer(urls[0]);
            if (fetched.buffer.length <= 1.8 * 1024 * 1024) {
              historyDataUri = `data:${fetched.mimeType};base64,${fetched.buffer.toString('base64')}`;
            }
          }
        } catch (fallbackErr) {
          console.error('Failed to build history fallback data URI:', fallbackErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      images: urls,
      historyItem,
      historyDataUri,
      historySaved: Boolean(historyItem),
      saveError,
      mode,
      model: usedModel,
    });
  } catch (err) {
    const status = Number.isInteger(err?.status) ? err.status : 500;
    const retryable = err?.retryable === true || status === 429 || status >= 500;
    const message = err?.message || 'An unexpected error occurred while generating the image.';

    return NextResponse.json(
      { success: false, error: message, retryable },
      { status }
    );
  }
}
