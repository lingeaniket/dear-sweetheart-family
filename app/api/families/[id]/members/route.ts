import { NextResponse } from 'next/server';
import { addMember, getFamilyById } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login to add members.' }, { status: 401 });
    }

    const { id } = await props.params;
    const family = await getFamilyById(id);
    if (!family) {
      return NextResponse.json({ error: 'Family not found' }, { status: 404 });
    }

    const body = await request.json();
    if (!body.firstName || !body.gender) {
      return NextResponse.json({ error: 'First name and gender are required' }, { status: 400 });
    }

    const newMember = await addMember(id, {
      ...body,
      generation: Number(body.generation) || 1,
      isLiving: body.isLiving ?? !body.deathDate,
    });

    return NextResponse.json({ success: true, member: newMember });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
