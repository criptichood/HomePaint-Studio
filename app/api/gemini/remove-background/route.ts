import { NextRequest, NextResponse } from 'next/server';
import {
  extractGeneratedImageBase64,
  GEMINI_IMAGE_MODEL,
  getGeminiClient,
  stripDataUrlPrefix,
} from '@/lib/gemini';
import { removeBackgroundRequestSchema } from '@/lib/gemini-schemas';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = removeBackgroundRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid background removal request.' },
        { status: 400 }
      );
    }

    const { base64ImageData, mimeType } = parsed.data;
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              data: stripDataUrlPrefix(base64ImageData),
              mimeType,
            },
          },
          {
            text: 'Isolate the main subject in this image (e.g., house, room interior) and remove the entire background (sky, trees, ground, other rooms, etc.). The output must be a PNG image with a fully transparent background. Do not alter the subject itself.',
          },
        ],
      },
    });

    const imageBase64 = extractGeneratedImageBase64(response);
    if (!imageBase64) {
      return NextResponse.json(
        { error: 'The AI did not return an image. It might have been unable to process the background removal.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ imageBase64 });
  } catch (error) {
    console.error('Error in /api/gemini/remove-background:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.includes('SAFETY')) {
      return NextResponse.json(
        { error: 'The request was blocked due to safety settings. Please try a different image.' },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to remove the background. Please try again later.' },
      { status: 500 }
    );
  }
}
