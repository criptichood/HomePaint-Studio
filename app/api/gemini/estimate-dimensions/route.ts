import { NextRequest, NextResponse } from 'next/server';
import {
  GEMINI_VISION_MODEL,
  getGeminiClient,
  parseJsonFromModelText,
  stripDataUrlPrefix,
} from '@/lib/gemini';
import { estimateDimensionsRequestSchema } from '@/lib/gemini-schemas';

type WallCondition = 'Excellent' | 'Good' | 'Fair' | 'Poor';
const VALID_CONDITIONS: readonly WallCondition[] = ['Excellent', 'Good', 'Fair', 'Poor'];

export async function POST(req: NextRequest) {
  let projectType: 'exterior' | 'interior' = 'exterior';

  try {
    const body = await req.json();
    const parsed = estimateDimensionsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid dimension estimation request.' },
        { status: 400 }
      );
    }

    projectType = parsed.data.projectType;
    const { base64ImageData, mimeType } = parsed.data;

    const prompt = `
You are an expert residential painting estimator and professional surveyor.
Analyze the provided image of a ${projectType === 'interior' ? 'room interior' : 'house exterior'}.
Provide a realistic estimate of the physical dimensions, surface count, door count, window count, and wall condition.

Since we cannot convert this 2D photo into a precise blueprint easily, use architectural rules of thumb:
- For an interior room: standard heights are 8 to 10 ft. Standard wall lengths are 12 to 25 ft. A room typically has 4 main walls, 1-2 doors, and 1-3 windows.
- For an exterior facade: standard single-story wall heights are 9 to 12 ft, two-story is 18 to 24 ft. Standard length of a visible facade wall is 20 to 60 ft. Count the visible windows and doors, and guess the total based on standard house sizes.
- Assess the condition:
  - 'Excellent': New construction, pristine surfaces.
  - 'Good': Normal slight wear, minor tape or scuffs.
  - 'Fair': Some minor cracks, peeling spots, or many screw holes.
  - 'Poor': Visibly peeling paint, holes, severe mold/dirt, or cracked plaster.

Your output must be a valid JSON object matching this schema precisely:
{
  "wallLength": number,
  "wallHeight": number,
  "numWalls": number,
  "doorsCount": number,
  "windowsCount": number,
  "wallCondition": "Excellent" | "Good" | "Fair" | "Poor",
  "notes": string
}

Return ONLY the JSON string. Do not wrap it in markdown block quotes.
`;

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: GEMINI_VISION_MODEL,
      contents: [
        {
          inlineData: {
            data: stripDataUrlPrefix(base64ImageData),
            mimeType,
          },
        },
        prompt,
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const result = parseJsonFromModelText(response.text) as Record<string, unknown>;
    const condition = VALID_CONDITIONS.includes(result.wallCondition as WallCondition)
      ? (result.wallCondition as WallCondition)
      : 'Good';

    return NextResponse.json({
      wallLength: Math.round(Number(result.wallLength)) || (projectType === 'interior' ? 15 : 40),
      wallHeight: Math.round(Number(result.wallHeight)) || (projectType === 'interior' ? 9 : 12),
      numWalls: Math.round(Number(result.numWalls)) || (projectType === 'interior' ? 4 : 2),
      doorsCount: Math.round(Number(result.doorsCount)) || 1,
      windowsCount: Math.round(Number(result.windowsCount)) || 2,
      wallCondition: condition,
      notes: typeof result.notes === 'string' && result.notes.trim()
        ? result.notes
        : 'Estimate generated from visual image analysis.',
    });
  } catch (error) {
    console.error('Error in /api/gemini/estimate-dimensions:', error);
    return NextResponse.json({
      wallLength: projectType === 'interior' ? 15 : 40,
      wallHeight: projectType === 'interior' ? 9 : 12,
      numWalls: projectType === 'interior' ? 4 : 2,
      doorsCount: 1,
      windowsCount: 2,
      wallCondition: 'Good' as const,
      notes: 'Standard dimensions applied due to visual estimation timeout or error.',
    });
  }
}
