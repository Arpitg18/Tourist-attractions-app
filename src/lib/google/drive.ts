import { Readable } from 'stream';
import { getDriveClient } from './auth';
import { createServerClient } from '@/lib/supabase/server';

export async function ensureUserDriveFolder(
  accessToken: string,
  userId: string
): Promise<string> {
  const db = createServerClient();
  const { data: profile } = await db
    .from('user_profiles')
    .select('drive_folder_id')
    .eq('id', userId)
    .single();

  if (profile?.drive_folder_id) return profile.drive_folder_id;

  // Create a ReceiptTracker folder in the user's Drive
  const drive = getDriveClient(accessToken);
  const folder = await drive.files.create({
    requestBody: {
      name: 'ReceiptTracker',
      mimeType: 'application/vnd.google-apps.folder',
    },
    fields: 'id',
  });

  const folderId = folder.data.id!;

  await db
    .from('user_profiles')
    .upsert({ id: userId, drive_folder_id: folderId });

  return folderId;
}

export async function uploadReceiptToDrive(
  accessToken: string,
  userId: string,
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<{ fileId: string; webViewLink: string }> {
  const folderId = await ensureUserDriveFolder(accessToken, userId);
  const drive = getDriveClient(accessToken);

  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: Readable.from(fileBuffer),
    },
    fields: 'id,webViewLink',
  });

  // Make file readable by Vision API service account
  await drive.permissions.create({
    fileId: response.data.id!,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return {
    fileId: response.data.id!,
    webViewLink: response.data.webViewLink!,
  };
}

export async function getDriveFileBytes(
  accessToken: string,
  fileId: string
): Promise<Buffer> {
  const drive = getDriveClient(accessToken);
  const response = await drive.files.get(
    { fileId, alt: 'media' },
    { responseType: 'arraybuffer' }
  );
  return Buffer.from(response.data as ArrayBuffer);
}
