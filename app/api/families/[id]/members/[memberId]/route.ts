import { NextResponse } from 'next/server';
import { updateMember, deleteMember, getFamilyById } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  request: Request,
  props: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login to update members.' }, { status: 401 });
    }

    const { id, memberId } = await props.params;
    const body = await request.json();

    const updated = await updateMember(id, memberId, {
      ...body,
      generation: body.generation ? Number(body.generation) : undefined,
    });

    return NextResponse.json({ success: true, member: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login to delete members.' }, { status: 401 });
    }

    const { id, memberId } = await props.params;
    const deleted = await deleteMember(id, memberId);

    if (!deleted) {
      return NextResponse.json({ error: 'Failed to delete member or member not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Member deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
