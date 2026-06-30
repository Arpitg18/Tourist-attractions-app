import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { getDriveFileBytes } from '@/lib/google/drive';
import { extractTextFromImage } from '@/lib/google/vision';
import { parseReceiptText } from '@/lib/ocr/parser';

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { fileId } = await req.json();
  if (!fileId) return NextResponse.json({ error: 'fileId required' }, { status: 400 });

  const imageBuffer = await getDriveFileBytes(session.accessToken, fileId);
  const base64 = imageBuffer.toString('base64');
  const rawText = await extractTextFromImage(base64);
  const parsed = parseReceiptText(rawText);

  return NextResponse.json({ rawText, parsed });
}
