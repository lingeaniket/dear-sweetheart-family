import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectToDatabase from '@/lib/mongodb';
import { UserModel } from '@/lib/models/User';
import { signToken, AUTH_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
    }

    const cleanUsername = String(username).trim();

    // Query MongoDB users collection strictly using bcrypt
    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json({ error: 'Database service is currently unavailable' }, { status: 503 });
    }

    const dbUser = await UserModel.findOne({
      username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') },
    });

    if (!dbUser || !dbUser.password) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, dbUser.password);
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid username or password' },
        { status: 401 }
      );
    }

    const user = {
      id: String(dbUser._id),
      username: dbUser.username,
      name: dbUser.name || dbUser.username,
      role: dbUser.role || 'admin',
    };

    const token = signToken(user);
    const response = NextResponse.json({
      success: true,
      user,
      message: `Successfully logged in as ${user.name}`,
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Login failed' }, { status: 500 });
  }
}
