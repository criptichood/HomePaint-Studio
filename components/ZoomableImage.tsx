import React, { useState, useRef, useEffect, MouseEvent, TouchEvent } from 'react';
import { useAppContext } from '../contexts/AppContext';

interface ZoomableImageProps {
  src: string;
  alt: string;
}

const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt }) => {
  const { activeProject, selectedLayoutSectionId, setSelectedLayoutSectionId } = useAppContext();
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: globalThis.WheelEvent) => {
      // Prevent browser default scroll and propagation
      e.preventDefault();
      e.stopPropagation();
      const scaleAmount = -e.deltaY * 0.005;
      
      setTransform(prev => {
        const newScale = Math.min(Math.max(1, prev.scale + scaleAmount), 5);
        
        let newX = prev.x;
        let newY = prev.y;
        if (newScale < prev.scale) {
          const maxOffset = (newScale - 1) * container.clientWidth / (2 * newScale);
          newX = Math.max(-maxOffset, Math.min(maxOffset, prev.x));
          newY = Math.max(-maxOffset, Math.min(maxOffset, prev.y));
        }
        return { scale: newScale, x: newX, y: newY };
      });
    };

    const onTouchMove = (e: globalThis.TouchEvent) => {
      if (transform.scale > 1) {
        // Prevent background page from moving/scrolling on mobile touch-drag
        e.preventDefault();
        e.stopPropagation();
      }
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('touchmove', onTouchMove);
    };
  }, [transform.scale]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    // If clicking a polygon element, do not trigger dragging to keep click responsive
    if ((e.target as HTMLElement).tagName.toLowerCase() === 'polygon') return;
    if (transform.scale === 1) return;
    e.preventDefault();
    setIsDragging(true);
    setStartPos({
      x: e.clientX - transform.x,
      y: e.clientY - transform.y,
    });
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;

    const maxOffset = (transform.scale - 1) * container.clientWidth / (2 * transform.scale);

    const newX = Math.max(-maxOffset, Math.min(maxOffset, e.clientX - startPos.x));
    const newY = Math.max(-maxOffset, Math.min(maxOffset, e.clientY - startPos.y));
    
    setTransform(prev => ({ ...prev, x: newX, y: newY }));
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName.toLowerCase() === 'polygon') return;
    if (transform.scale === 1 || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setIsDragging(true);
    setStartPos({
      x: touch.clientX - transform.x,
      y: touch.clientY - transform.y,
    });
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const container = containerRef.current;
    if (!container) return;

    const touch = e.touches[0];
    const maxOffset = (transform.scale - 1) * container.clientWidth / (2 * transform.scale);

    const newX = Math.max(-maxOffset, Math.min(maxOffset, touch.clientX - startPos.x));
    const newY = Math.max(-maxOffset, Math.min(maxOffset, touch.clientY - startPos.y));
    
    setTransform(prev => ({ ...prev, x: newX, y: newY }));
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const resetTransform = () => {
    setTransform({ scale: 1, x: 0, y: 0 });
  };
  
  const adjustScale = (amount: number) => {
    const newScale = Math.min(Math.max(1, transform.scale + amount), 5);
    setTransform(prev => ({...prev, scale: newScale}));
  };

  const cursorClass = transform.scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default';
  const detectedSections = activeProject?.detectedLayout?.sections || [];

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden shadow-inner border border-gray-200 group ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUpOrLeave}
    >
      <div
        className="absolute top-0 left-0 w-full h-full transition-transform duration-100 ease-out"
        style={{
          transform: `scale(${transform.scale}) translate(${transform.x / transform.scale}px, ${transform.y / transform.scale}px)`,
          transformOrigin: 'center center',
          willChange: 'transform'
        }}
      >
        <img
          src={src}
          alt={alt}
          className="absolute top-0 left-0 w-full h-full object-cover"
        />

        {/* Interactive SVG Overlay */}
        {detectedSections.length > 0 && (
          <svg
            className="absolute top-0 left-0 w-full h-full pointer-events-auto select-none"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {detectedSections.map((sec) => {
              const pointsStr = sec.polygon.map(p => `${p[0]},${p[1]}`).join(' ');
              const isHovered = hoveredSectionId === sec.id;
              const isSelected = selectedLayoutSectionId === sec.id;
              const color = activeProject?.paintedLayoutColors?.[sec.id] || 'transparent';

              return (
                <polygon
                  key={sec.id}
                  points={pointsStr}
                  fill={color === 'transparent' ? 'transparent' : color}
                  fillOpacity={color === 'transparent' ? (isHovered ? 0.25 : 0) : 0.7}
                  stroke={isSelected ? '#3b82f6' : (isHovered ? '#60a5fa' : 'rgba(255, 255, 255, 0.45)')}
                  strokeWidth={isSelected ? 1.5 : (isHovered ? 1.0 : 0.35)}
                  className="transition-all duration-150 cursor-pointer pointer-events-auto"
                  style={{
                    mixBlendMode: 'multiply',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedLayoutSectionId(sec.id);
                  }}
                  onMouseEnter={() => setHoveredSectionId(sec.id)}
                  onMouseLeave={() => setHoveredSectionId(null)}
                />
              );
            })}
          </svg>
        )}
      </div>

      {/* Floater UI Tooltip for Hovered/Selected architectural section */}
      {hoveredSectionId && detectedSections.length > 0 && (
        <div className="absolute top-3 left-3 bg-gray-900/85 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs pointer-events-none transition-all shadow-md border border-gray-700 font-sans flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <span>Click to Paint: <strong>{detectedSections.find(s => s.id === hoveredSectionId)?.label}</strong></span>
        </div>
      )}

      {selectedLayoutSectionId && detectedSections.length > 0 && !hoveredSectionId && (
        <div className="absolute top-3 left-3 bg-blue-600/95 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs pointer-events-none transition-all shadow-md border border-blue-500 font-sans flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white" />
          <span>Active Section: <strong>{detectedSections.find(s => s.id === selectedLayoutSectionId)?.label}</strong></span>
        </div>
      )}

      <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <button onClick={() => adjustScale(-0.5)} disabled={transform.scale <= 1} className="w-8 h-8 flex items-center justify-center bg-gray-800/60 text-white rounded-full hover:bg-gray-800/80 disabled:opacity-50 disabled:cursor-not-allowed text-xl font-bold">-</button>
        <button onClick={() => adjustScale(0.5)} disabled={transform.scale >= 5} className="w-8 h-8 flex items-center justify-center bg-gray-800/60 text-white rounded-full hover:bg-gray-800/80 disabled:opacity-50 disabled:cursor-not-allowed text-xl font-bold">+</button>
        <button onClick={resetTransform} disabled={transform.scale === 1 && transform.x === 0 && transform.y === 0} className="w-8 h-8 flex items-center justify-center bg-gray-800/60 text-white rounded-full hover:bg-gray-800/80 disabled:opacity-50 disabled:cursor-not-allowed">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5M4 20h5v-5M20 4h-5v5"></path></svg>
        </button>
      </div>
    </div>
  );
};

export default ZoomableImage;