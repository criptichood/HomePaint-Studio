import { NextRequest, NextResponse } from 'next/server';
import { designPrompts } from '@/prompts/designPrompt';
import {
  extractGeneratedImageBase64,
  GEMINI_IMAGE_MODEL,
  getGeminiClient,
  stripDataUrlPrefix,
} from '@/lib/gemini';
import { designRequestSchema } from '@/lib/gemini-schemas';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = designRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid design request.' },
        { status: 400 }
      );
    }

    const { base64ImageData, mimeType, designPrompt, projectType } = parsed.data;
    const promptTemplate = projectType === 'exterior' ? designPrompts.exterior : designPrompts.interior;
    const promptText = promptTemplate.replace('{designPrompt}', designPrompt);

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
          { text: promptText },
        ],
      },
    });

    const imageBase64 = extractGeneratedImageBase64(response);
    if (!imageBase64) {
      return NextResponse.json(
        { error: 'The AI did not return an image. It might have refused the request or could not fulfill it.' },
        { status: 422 }
      );
    }

    return NextResponse.json({ imageBase64 });
  } catch (error) {
    console.error('Error in /api/gemini/design:', error);
    const message = error instanceof Error ? error.message : '';
    if (message.includes('SAFETY')) {
      return NextResponse.json(
        { error: 'The request was blocked due to safety settings. Please try a different image or prompt.' },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to generate the design suggestion. Please try again later.' },
      { status: 500 }
    );
  }
}
