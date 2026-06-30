import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { uploadReceiptToDrive } from '@/lib/google/drive';

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = `receipt-${Date.now()}-${file.name}`;

  const { fileId, webViewLink } = await uploadReceiptToDrive(
    session.accessToken,
    session.userId,
    buffer,
    file.type,
    fileName
  );

  return NextResponse.json({ fileId, webViewLink });
}
