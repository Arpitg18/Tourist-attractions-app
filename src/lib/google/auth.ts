import { google } from 'googleapis';

// Returns an OAuth2 client for user-delegated Drive access
export function getDriveClient(accessToken: string) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  auth.setCredentials({ access_token: accessToken });
  return google.drive({ version: 'v3', auth });
}

// Returns a JWT client for Vision API (service account)
export function getVisionAuth() {
  const credentials = JSON.parse(process.env.GOOGLE_VISION_SERVICE_ACCOUNT!);
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/cloud-vision'],
  });
}
