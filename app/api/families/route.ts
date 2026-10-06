import { NextResponse } from 'next/server';
import { getFamilies, addOrUpdateFamily, resetToDefaults } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const families = await getFamilies();
    return NextResponse.json({ success: true, families });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login to manage families.' }, { status: 401 });
    }

    const body = await req.json();

    if (body.action === 'reset') {
      const reset = await resetToDefaults();
      return NextResponse.json({ success: true, families: reset, message: 'Reset to default 5 families' });
    }

    if (!body.name) {
      return NextResponse.json({ error: 'Family name is required' }, { status: 400 });
    }

    const family = {
      id: body.id || crypto.randomUUID(),
      name: body.name,
      motto: body.motto || '',
      description: body.description || '',
      origin: body.origin || '',
      establishedYear: body.establishedYear ? Number(body.establishedYear) : undefined,
      badgeColor: body.badgeColor || '#38bdf8',
      members: body.members || [],
    };

    const saved = await addOrUpdateFamily(family);
    return NextResponse.json({ success: true, family: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
