import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  const db = createServerClient();
  let query = db
    .from('expenses')
    .select('*')
    .eq('user_id', session.userId)
    .order('expense_date', { ascending: false });

  if (start) query = query.gte('expense_date', start);
  if (end) query = query.lte('expense_date', end);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const db = createServerClient();

  const { data, error } = await db
    .from('expenses')
    .insert({
      user_id: session.userId,
      category: body.category,
      amount: body.amount,
      currency: body.currency,
      description: body.description,
      person_name: body.personName,
      comments: body.comments,
      ez_link_ref: body.ezLinkRef,
      expense_date: body.expenseDate,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}
