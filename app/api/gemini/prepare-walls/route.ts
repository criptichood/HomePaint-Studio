import { NextRequest, NextResponse } from 'next/server';
import { preparePrompts } from '@/prompts/preparePrompt';
import {
  extractGeneratedImageBase64,
  GEMINI_IMAGE_MODEL,
  getGeminiClient,
  stripDataUrlPrefix,
} from '@/lib/gemini';
import { prepareWallsRequestSchema } from '@/lib/gemini-schemas';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = prepareWallsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid wall preparation request.' },
        { status: 400 }
      );
    }

    const { base64ImageData, mimeType, cleanupPrompt, projectType } = parsed.data;
    const userInstruction = cleanupPrompt
      ? `\n\nSpecific Custom Cleanup Instructions:\nIn addition to general cleanup, specifically address the following: "${cleanupPrompt}".`
      : '';
    const basePrompt = projectType === 'interior' ? preparePrompts.interior : preparePrompts.exterior;
    const systemPrompt = `${basePrompt}${userInstruction}`;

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
          { text: systemPrompt },
        ],
      },
    });

    const imageBase64 = extractGeneratedImageBase64(response);
    if (!imageBase64) {
      return NextResponse.json(
        { error: 'The AI did not return an image. It might have been unable to process the wall preparation request.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ imageBase64 });
  } catch (error) {
    console.error('Error in /api/gemini/prepare-walls:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.includes('SAFETY')) {
      return NextResponse.json(
        { error: 'The request was blocked due to safety settings. Please try a different image or prompt.' },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to prepare the walls. Please try again later.' },
      { status: 500 }
    );
  }
}
