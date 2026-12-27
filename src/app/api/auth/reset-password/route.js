import { NextResponse } from 'next/server';
import { isResetCodeConfigured, resetAdminPassword } from '@/lib/authStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    configured: isResetCodeConfigured(),
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const username = String(body?.username || '').trim();
    const recoveryCode = String(body?.recoveryCode || '').trim();
    const newPassword = String(body?.newPassword || '');
    const confirmPassword = String(body?.confirmPassword || '');

    if (!username || !recoveryCode || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Please fill in username, recovery code, and new password.' },
        { status: 400 }
      );
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'New password and confirmation do not match.' },
        { status: 400 }
      );
    }

    await resetAdminPassword({ username, recoveryCode, newPassword });

    return NextResponse.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in with your new password.',
    });
  } catch (err) {
    const status = Number.isInteger(err?.status) ? err.status : 500;
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to reset password.' },
      { status }
    );
  }
}
