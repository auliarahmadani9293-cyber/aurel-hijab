
import { NextResponse } from 'next/server';
import {
  verifyAdminPassword,
  createAdminSession,
  isAdmin
} from '../../../../lib/auth';

export async function POST(request) {
  try {
    const body = await request.json();

    if (!verifyAdminPassword(body.password)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Password admin salah.'
        },
        { status: 401 }
      );
    }

    const session = createAdminSession();

    const response = NextResponse.json({
      success: true,
      message: 'Login admin berhasil!'
    });

    response.cookies.set({
      name: session.name,
      value: session.value,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: session.maxAge
    });

    return response;
  } catch (error) {
    console.error('Login admin gagal:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan saat login.'
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const loggedIn = isAdmin(request);

  return NextResponse.json({
    authenticated: loggedIn
  });
}
