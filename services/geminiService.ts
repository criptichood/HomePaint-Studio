async function postGeminiEndpoint<TResponse>(endpoint: string, payload: unknown): Promise<TResponse> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => ({}))) as { error?: string } & TResponse;

  if (!response.ok) {
    throw new Error(body.error || 'Request failed. Please try again later.');
  }

  return body;
}

/**
 * Sends an image, a prompt, project type, and an optional mask to the server API to be virtually repainted.
 */
export const repaintImage = async (
  base64ImageData: string,
  mimeType: string,
  prompt: string,
  projectType: 'exterior' | 'interior',
  base64MaskData?: string | null
): Promise<string> => {
  const data = await postGeminiEndpoint<{ imageBase64: string }>('/api/gemini/repaint', {
    base64ImageData,
    mimeType,
    prompt,
    projectType,
    base64MaskData: base64MaskData ?? null,
  });
  return data.imageBase64;
};

/**
 * Sends an image and a design prompt to the server API for creative modification.
 */
export const generateDesign = async (
  base64ImageData: string,
  mimeType: string,
  designPrompt: string,
  projectType: 'exterior' | 'interior'
): Promise<string> => {
  const data = await postGeminiEndpoint<{ imageBase64: string }>('/api/gemini/design', {
    base64ImageData,
    mimeType,
    designPrompt,
    projectType,
  });
  return data.imageBase64;
};

/**
 * Sends an image to the server API to remove its background.
 */
export const removeBackground = async (
  base64ImageData: string,
  mimeType: string
): Promise<string> => {
  const data = await postGeminiEndpoint<{ imageBase64: string }>('/api/gemini/remove-background', {
    base64ImageData,
    mimeType,
  });
  return data.imageBase64;
};

/**
 * Sends an image to the server API to be cleaned, plastered, and primed.
 */
export const prepareWalls = async (
  base64ImageData: string,
  mimeType: string,
  cleanupPrompt: string,
  projectType: 'exterior' | 'interior'
): Promise<string> => {
  const data = await postGeminiEndpoint<{ imageBase64: string }>('/api/gemini/prepare-walls', {
    base64ImageData,
    mimeType,
    cleanupPrompt,
    projectType,
  });
  return data.imageBase64;
};

/**
 * Estimates the dimensions of a house exterior or room interior from an image.
 */
export const estimateProjectDimensions = async (
  base64ImageData: string,
  mimeType: string,
  projectType: 'exterior' | 'interior'
): Promise<{
  wallLength: number;
  wallHeight: number;
  numWalls: number;
  doorsCount: number;
  windowsCount: number;
  wallCondition: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  notes: string;
}> => {
  return postGeminiEndpoint('/api/gemini/estimate-dimensions', {
    base64ImageData,
    mimeType: mimeType || 'image/png',
    projectType,
  });
};

/**
 * Synchronizes and estimates dimensions across multiple views using the server API.
 */
export const syncMultiViewDimensionsWithAI = async (
  views: { id: string; name: string; base64: string; mimeType: string }[],
  projectType: 'exterior' | 'interior'
): Promise<{
  viewDimensions: Record<
    string,
    {
      wallLength: number;
      wallHeight: number;
      doorsCount: number;
      windowsCount: number;
    }
  >;
  consistencyNotes: string;
  overlappingElements: string[];
}> => {
  return postGeminiEndpoint('/api/gemini/sync-views', {
    views,
    projectType,
  });
};

/**
 * Uses the server API to analyze an image and return normalized styleable architectural polygons.
 */
export const detectLayout = async (
  base64ImageData: string,
  mimeType: string,
  projectType: 'exterior' | 'interior'
): Promise<{
  sections: {
    id: string;
    type: 'roof' | 'wall' | 'door' | 'trim' | 'ceiling';
    label: string;
    polygon: [number, number][];
  }[];
}> => {
  return postGeminiEndpoint('/api/gemini/detect-layout', {
    base64ImageData,
    mimeType: mimeType || 'image/png',
    projectType,
  });
};