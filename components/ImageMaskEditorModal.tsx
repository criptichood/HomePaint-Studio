import React, { useRef, useEffect, useState, useCallback, MouseEvent as ReactMouseEvent } from 'react';

interface ImageMaskEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (maskBase64: string) => void;
  sourceImage: string;
  initialMask?: string | null;
}

const ControlButton: React.FC<{ onClick?: () => void; children: React.ReactNode; isActive?: boolean; title: string }> = ({ onClick, children, isActive, title }) => (
    <button
        onClick={onClick}
        title={title}
        className={`p-3 rounded-lg transition-colors ${isActive ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
    >
        {children}
    </button>
);

const ImageMaskEditorModal: React.FC<ImageMaskEditorModalProps> = ({ isOpen, onClose, onSave, sourceImage, initialMask }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(40);
  const [isErasing, setIsErasing] = useState(false);

  const getCanvasCtx = (canvas: HTMLCanvasElement | null) => canvas?.getContext('2d');

  const resizeCanvases = useCallback(() => {
    const container = containerRef.current;
    const imageCanvas = imageCanvasRef.current;
    const drawingCanvas = drawingCanvasRef.current;
    if (container && imageCanvas && drawingCanvas) {
      const { clientWidth, clientHeight } = container;
      imageCanvas.width = clientWidth;
      imageCanvas.height = clientHeight;
      drawingCanvas.width = clientWidth;
      drawingCanvas.height = clientHeight;
    }
  }, []);

  const drawSourceImage = useCallback(() => {
    const ctx = getCanvasCtx(imageCanvasRef.current);
    const canvas = imageCanvasRef.current;
    if (!ctx || !canvas) return;
    const img = new Image();
    img.onload = () => {
        const canvasAspectRatio = canvas.width / canvas.height;
        const imageAspectRatio = img.naturalWidth / img.naturalHeight;
        let drawWidth = canvas.width;
        let drawHeight = canvas.height;
        let x = 0;
        let y = 0;

        if (imageAspectRatio > canvasAspectRatio) {
            drawHeight = canvas.width / imageAspectRatio;
            y = (canvas.height - drawHeight) / 2;
        } else {
            drawWidth = canvas.height * imageAspectRatio;
            x = (canvas.width - drawWidth) / 2;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, drawWidth, drawHeight);
    };
    img.src = sourceImage;
  }, [sourceImage]);

  const drawInitialMask = useCallback(() => {
    const ctx = getCanvasCtx(drawingCanvasRef.current);
    const canvas = drawingCanvasRef.current;
    if (!ctx || !canvas || !initialMask) return;
    const maskImg = new Image();
    maskImg.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);
    };
    maskImg.src = initialMask;
  }, [initialMask]);


  useEffect(() => {
    if (isOpen) {
        resizeCanvases();
        drawSourceImage();
        drawInitialMask();
        window.addEventListener('resize', resizeAndRedraw);
    }
    return () => window.removeEventListener('resize', resizeAndRedraw);
  }, [isOpen, sourceImage, initialMask]);
  
  const resizeAndRedraw = () => {
      resizeCanvases();
      drawSourceImage();
      drawInitialMask();
  }

  const getCoordinates = (e: ReactMouseEvent<HTMLCanvasElement> | globalThis.MouseEvent): { x: number; y: number } | null => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const draw = (e: ReactMouseEvent<HTMLCanvasElement> | globalThis.MouseEvent) => {
    if (!isDrawing) return;
    const ctx = getCanvasCtx(drawingCanvasRef.current);
    const pos = getCoordinates(e);
    if (!ctx || !pos) return;

    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isErasing) {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; // Red-500 with opacity
    }
    
    ctx.beginPath();
    if(lastPos.current) {
        ctx.moveTo(lastPos.current.x, lastPos.current.y);
    }
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();

    lastPos.current = pos;
  };
  
  const handleMouseDown = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if(e.button !== 0) return;
    setIsDrawing(true);
    lastPos.current = getCoordinates(e);
  };
  
  const handleMouseUp = () => {
    setIsDrawing(false);
    lastPos.current = null;
  };

  const handleClear = () => {
    const ctx = getCanvasCtx(drawingCanvasRef.current);
    const canvas = drawingCanvasRef.current;
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };
  
  const handleSave = () => {
    const canvas = drawingCanvasRef.current;
    if (canvas) {
        const imageToSave = canvas.toDataURL('image/png');
        onSave(imageToSave);
        onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
        className="fixed inset-0 bg-black/80 z-50 flex flex-col p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mask-editor-title"
    >
      <header className="flex-shrink-0 flex items-center justify-between bg-gray-800 text-white p-3 rounded-t-lg">
        <h2 id="mask-editor-title" className="text-lg font-bold">Interactive Paint Mask Editor</h2>
        <div className="flex items-center gap-4">
            <button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">Save & Close</button>
            <button onClick={onClose} className="text-gray-300 hover:text-white" aria-label="Close editor">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
        </div>
      </header>

      <div className="flex-grow flex items-stretch min-h-0">
          <aside className="flex-shrink-0 bg-gray-700 p-4 flex flex-col items-center gap-6">
              <h3 className="text-white font-semibold">Tools</h3>
              <div className="flex flex-col gap-3">
                <ControlButton onClick={() => setIsErasing(false)} isActive={!isErasing} title="Paint Brush">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </ControlButton>
                 <ControlButton onClick={() => setIsErasing(true)} isActive={isErasing} title="Eraser">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                </ControlButton>
              </div>
              <div className="flex flex-col items-center gap-2 text-white">
                  <label htmlFor="brushSize" className="text-sm">Size: {brushSize}px</label>
                  <input
                      type="range"
                      id="brushSize"
                      min="5"
                      max="100"
                      step="5"
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-24"
                  />
              </div>
              <ControlButton onClick={handleClear} title="Clear Mask">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </ControlButton>
          </aside>
          
          <main ref={containerRef} className="flex-grow bg-gray-900 relative cursor-crosshair">
            <canvas ref={imageCanvasRef} className="absolute top-0 left-0" />
            <canvas 
                ref={drawingCanvasRef} 
                className="absolute top-0 left-0"
                onMouseDown={handleMouseDown}
                onMouseMove={draw}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            />
          </main>
      </div>
    </div>
  );
};

export default ImageMaskEditorModal;