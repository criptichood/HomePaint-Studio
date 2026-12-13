import React, { useState, useLayoutEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

interface TourStep {
  selector: string;
  title: string;
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
  {
    selector: '[data-tour="step-1-upload"]',
    title: '1. Upload Your Photo',
    content: 'Start by uploading a clear photo of your house or room. You can click here or drag and drop an image.',
    position: 'right',
  },
  {
    selector: '[data-tour="step-2-prepare"]',
    title: '2. Prepare the Surface',
    content: 'Our AI can automatically clean up your image, remove clutter, and prime the walls to ensure the best results.',
    position: 'right',
  },
  {
    selector: '[data-tour="step-3-masking"]',
    title: '3. Interactive Masking',
    content: 'For maximum precision, you can create a mask to tell the AI exactly which areas you want to paint.',
    position: 'right',
  },
  {
    selector: '[data-tour="step-4-paint"]',
    title: '4. Choose Your Paint',
    content: 'Select from our curated color palettes or pick your own custom colors. Then, click "Apply Paint" to see the magic happen!',
    position: 'right',
  },
  {
    selector: '[data-tour="step-5-design"]',
    title: '5. Explore Design Ideas',
    content: 'Want to do more than just paint? Describe any change you can imagine, like adding a window or changing the landscaping.',
    position: 'right',
  },
  {
    selector: '[data-tour="step-6-results"]',
    title: '6. View Your Results',
    content: 'Your generated images will appear here. Use the slider to compare the before and after, and download your creations.',
    position: 'left',
  },
  {
    selector: '[data-tour="step-7-gallery"]',
    title: '7. Project Gallery',
    content: 'All of your generated images are automatically saved here. You can view, download, or even reuse an image as a new starting point.',
    position: 'top',
  },
];

interface TourGuideProps {
  isActive: boolean;
  onEndTour: () => void;
}

const TourGuide: React.FC<TourGuideProps> = ({ isActive, onEndTour }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const currentStep = TOUR_STEPS[stepIndex];

  useLayoutEffect(() => {
    if (!isActive) {
      setTargetRect(null);
      return;
    }

    const targetElement = document.querySelector<HTMLElement>(currentStep.selector);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      
      const updateRect = () => {
        const rect = targetElement.getBoundingClientRect();
        setTargetRect(rect);
      };

      const timeoutId = setTimeout(updateRect, 300); // Allow scroll to finish
      
      window.addEventListener('resize', updateRect);

      return () => {
        clearTimeout(timeoutId);
        window.removeEventListener('resize', updateRect);
      };
    } else {
      handleNext();
    }
  }, [isActive, stepIndex]);

  const handleNext = () => {
    if (stepIndex < TOUR_STEPS.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      handleEnd();
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  };
  
  const handleEnd = () => {
      setStepIndex(0);
      onEndTour();
  }

  if (!isActive || !targetRect) return null;

  const tooltipStyle: React.CSSProperties = {};
  const tooltipPosition = currentStep.position || 'bottom';
  
  const tooltipWidth = 320; // Fixed width for easier calculation
  const tooltipHeight = tooltipRef.current?.offsetHeight || 150;
  const margin = 15;

  switch(tooltipPosition) {
      case 'top':
          tooltipStyle.top = targetRect.top - tooltipHeight - margin;
          tooltipStyle.left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
          break;
      case 'bottom':
          tooltipStyle.top = targetRect.bottom + margin;
          tooltipStyle.left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
          break;
      case 'left':
          tooltipStyle.top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
          tooltipStyle.left = targetRect.left - tooltipWidth - margin;
          break;
      case 'right':
          tooltipStyle.top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
          tooltipStyle.left = targetRect.right + margin;
          break;
  }
  
  // Clamp position to be within viewport
  tooltipStyle.top = Math.max(margin, Math.min(tooltipStyle.top, window.innerHeight - tooltipHeight - margin));
  tooltipStyle.left = Math.max(margin, Math.min(tooltipStyle.left, window.innerWidth - tooltipWidth - margin));


  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-black/60" onClick={handleEnd} />
      
      <div
        className="absolute transition-all duration-300 ease-in-out bg-transparent pointer-events-none rounded-lg"
        style={{
          top: `${targetRect.top - 5}px`,
          left: `${targetRect.left - 5}px`,
          width: `${targetRect.width + 10}px`,
          height: `${targetRect.height + 10}px`,
          boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
        }}
      />
      
      <div
        ref={tooltipRef}
        className="absolute bg-white rounded-lg shadow-2xl p-5 animate-fade-in"
        style={{...tooltipStyle, width: `${tooltipWidth}px`}}
      >
        <h3 className="font-bold text-lg text-gray-800 mb-2">{currentStep.title}</h3>
        <p className="text-sm text-gray-600">{currentStep.content}</p>
        <div className="flex justify-between items-center mt-4">
          <span className="text-xs text-gray-500 font-semibold">{stepIndex + 1} / {TOUR_STEPS.length}</span>
          <div className="flex gap-2">
            <button onClick={handleEnd} className="px-3 py-1 text-sm font-medium text-gray-700 hover:text-red-600">
              End Tour
            </button>
            {stepIndex > 0 && (
                <button onClick={handlePrev} className="px-3 py-1 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                    Back
                </button>
            )}
            <button onClick={handleNext} className="px-4 py-1 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
              {stepIndex === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TourGuide;
