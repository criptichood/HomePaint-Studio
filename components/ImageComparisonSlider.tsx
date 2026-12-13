import React, { useState, useRef, useCallback, MouseEvent, TouchEvent, useEffect } from 'react';

interface ImageComparisonSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
}

const ImageComparisonSlider: React.FC<ImageComparisonSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'BEFORE',
  afterLabel = 'AFTER',
}) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = (x / rect.width) * 100;
    setSliderPosition(percent);
  }, []);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    handleMove(e.clientX);
  };
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    setIsDragging(true);
    handleMove(e.touches[0].clientX);
  };

  const handleUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  const handleSlide = useCallback((e: globalThis.MouseEvent | globalThis.TouchEvent) => {
    if(!isDragging) return;
    if ('touches' in e) {
        handleMove(e.touches[0].clientX);
    } else {
        handleMove(e.clientX);
    }
  }, [isDragging, handleMove]);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleSlide);
      document.addEventListener('touchmove', handleSlide);
      document.addEventListener('mouseup', handleUp);
      document.addEventListener('touchend', handleUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleSlide);
      document.removeEventListener('touchmove', handleSlide);
      document.removeEventListener('mouseup', handleUp);
      document.removeEventListener('touchend', handleUp);
    };
  }, [isDragging, handleSlide, handleUp]);


  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[4/3] select-none cursor-ew-resize overflow-hidden rounded-xl"
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      <img
        src={beforeImage}
        alt="Before"
        className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none"
        draggable={false}
      />
      <div
        className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
      >
        <img
          src={afterImage}
          alt="After"
          className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
        <div className="absolute top-2 right-2 bg-black/50 text-white text-xs font-bold py-1 px-2 rounded-md pointer-events-none z-10">
          {afterLabel}
        </div>
      </div>
      <div
        className="absolute top-0 bottom-0 w-1 bg-white/70 backdrop-blur-sm pointer-events-none -translate-x-1/2"
        style={{ left: `${sliderPosition}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white rounded-full h-10 w-10 shadow-lg flex items-center justify-center text-gray-600 ring-4 ring-white/50">
          <svg className="w-6 h-6 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4"></path></svg>
        </div>
      </div>
       <div className="absolute top-2 left-2 bg-black/50 text-white text-xs font-bold py-1 px-2 rounded-md pointer-events-none z-10">
          {beforeLabel}
       </div>
    </div>
  );
};

export default ImageComparisonSlider;
