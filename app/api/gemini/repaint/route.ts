import { NextRequest, NextResponse } from 'next/server';
import { paintPrompts } from '@/prompts/paintPrompt';
import {
  extractGeneratedImageBase64,
  GEMINI_IMAGE_MODEL,
  getGeminiClient,
  stripDataUrlPrefix,
} from '@/lib/gemini';
import { repaintRequestSchema } from '@/lib/gemini-schemas';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = repaintRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid repaint request.' },
        { status: 400 }
      );
    }

    const { base64ImageData, mimeType, prompt, projectType, base64MaskData } = parsed.data;
    const systemPrompt = base64MaskData
      ? `${paintPrompts.mask}\n\nUser Instructions: "${prompt}"`
      : `${projectType === 'interior' ? paintPrompts.interior : paintPrompts.exterior}\n\nUser Instructions: "${prompt}"`;

    const parts: Array<{ inlineData: { data: string; mimeType: string } } | { text: string }> = [
      {
        inlineData: {
          data: stripDataUrlPrefix(base64ImageData),
          mimeType,
        },
      },
    ];

    if (base64MaskData) {
      parts.push({
        inlineData: {
          data: stripDataUrlPrefix(base64MaskData),
          mimeType: 'image/png',
        },
      });
    }

    parts.push({ text: systemPrompt });

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_IMAGE_MODEL,
      contents: { parts },
    });

    const imageBase64 = extractGeneratedImageBase64(response);
    if (!imageBase64) {
      return NextResponse.json(
        { error: 'The AI did not return an image. It might have refused the request.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ imageBase64 });
  } catch (error) {
    console.error('Error in /api/gemini/repaint:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.includes('SAFETY')) {
      return NextResponse.json(
        { error: 'The request was blocked due to safety settings. Please try a different image.' },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to repaint the image. Please try again later.' },
      { status: 500 }
    );
  }
}
