import { GoogleGenAI, type GenerateContentResponse } from '@google/genai';

export const GEMINI_IMAGE_MODEL = 'gemini-3.1-flash-lite-image';
export const GEMINI_VISION_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not configured.');
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  return cachedClient;
}

export function stripDataUrlPrefix(input: string): string {
  const commaIndex = input.indexOf(',');
  return commaIndex >= 0 ? input.slice(commaIndex + 1) : input;
}

export function extractGeneratedImageBase64(response: GenerateContentResponse): string | null {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.thought) continue;
    if (part.inlineData?.data) {
      return part.inlineData.data;
    }
  }
  return null;
}

export function parseJsonFromModelText(rawText: string | undefined): unknown {
  const trimmed = rawText?.trim() ?? '{}';
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  return JSON.parse(cleaned);
}
