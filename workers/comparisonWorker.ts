// This is a web worker, so we can't access the DOM directly.
// We use `self` to refer to the global scope of the worker.

self.onmessage = async (event: MessageEvent<{ beforeSrc: string; afterSrc: string }>) => {
  const { beforeSrc, afterSrc } = event.data;

  try {
    // 1. Fetch both images and create ImageBitmaps
    // This is more efficient in a worker than using HTMLImageElement
    const [beforeResponse, afterResponse] = await Promise.all([
      fetch(beforeSrc),
      fetch(afterSrc)
    ]);
    
    if (!beforeResponse.ok || !afterResponse.ok) {
        throw new Error('Failed to fetch one or both images.');
    }

    const [beforeBlob, afterBlob] = await Promise.all([
        beforeResponse.blob(),
        afterResponse.blob()
    ]);

    const [beforeBitmap, afterBitmap] = await Promise.all([
      createImageBitmap(beforeBlob),
      createImageBitmap(afterBlob),
    ]);
    
    const imageWidth = beforeBitmap.width;
    const imageHeight = beforeBitmap.height;
    const labelSpace = 60;

    // 2. Create an OffscreenCanvas
    const canvas = new OffscreenCanvas(imageWidth * 2, imageHeight + labelSpace);
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Could not get OffscreenCanvas context.');
    }

    // 3. Perform the drawing operations
    // Fill background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw images
    ctx.drawImage(beforeBitmap, 0, labelSpace);
    ctx.drawImage(afterBitmap, imageWidth, labelSpace);

    // Add text labels
    ctx.fillStyle = '#111827'; // text-gray-900
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Before', imageWidth / 2, labelSpace / 2);
    ctx.fillText('After', imageWidth + imageWidth / 2, labelSpace / 2);

    // 4. Convert canvas to a Blob
    const resultBlob = await canvas.convertToBlob({ type: 'image/png' });
    
    if (!resultBlob) {
        throw new Error('Failed to convert canvas to blob.');
    }

    // 5. Post the Blob back to the main thread
    self.postMessage(resultBlob);
    
    // Close the worker to free up resources
    self.close();

  } catch (error) {
    // If something goes wrong, post an error message back
    const errorMessage = error instanceof Error ? error.message : 'An unknown worker error occurred.';
    self.postMessage({ error: errorMessage });
    self.close();
  }
};

// Add a dummy export to satisfy TypeScript's module requirement.
export {};
