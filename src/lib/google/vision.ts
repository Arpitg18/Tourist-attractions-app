import { GoogleAuth } from 'google-auth-library';

const VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';

export async function extractTextFromImage(imageBase64: string): Promise<string> {
  const credentials = JSON.parse(process.env.GOOGLE_VISION_SERVICE_ACCOUNT!);
  const auth = new GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/cloud-vision'],
  });

  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  const token = tokenResponse.token;

  const response = await fetch(VISION_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        {
          image: { content: imageBase64 },
          features: [{ type: 'TEXT_DETECTION', maxResults: 1 }],
        },
      ],
    }),
  });

  if (!response.ok) throw new Error(`Vision API error: ${response.status}`);
  const data = await response.json();
  return data.responses?.[0]?.fullTextAnnotation?.text ?? '';
}
