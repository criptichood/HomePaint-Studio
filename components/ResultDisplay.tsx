import React, { useEffect, useRef, useState } from 'react';
import ZoomableImage from './ZoomableImage';
import ImageComparisonSlider from './ImageComparisonSlider';
import type { DesignChatMessage } from '../types';
import { useAppContext } from '../contexts/AppContext';
import PaintEstimator from './PaintEstimator';


// =================================================================
// Custom hook for cycling through messages
// =================================================================
const useCyclingMessages = (messages: string[], interval: number, enabled: boolean): string => {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (!enabled) {
            // Reset index when loading stops to start from the beginning next time
            setIndex(0);
            return;
        }

        const timerId = setInterval(() => {
            setIndex(prevIndex => (prevIndex + 1) % messages.length);
        }, interval);

        return () => clearInterval(timerId);
    }, [enabled, messages, interval]);
    
    return messages[index];
};

const PREPARE_MESSAGES = [
    'Analyzing image for surfaces...',
    'Identifying removable objects...',
    'Smoothing out imperfections...',
    'Applying virtual primer coat...',
    'Finalizing the prepared surface...',
];

const PAINT_MESSAGES = [
    'Analyzing image composition...',
    'Masking architectural elements...',
    'Applying base color coat...',
    'Rendering lighting and shadows...',
    'Adding realistic surface textures...',
    'Finalizing the new look...',
];

// =================================================================
// Design Chat View Component
// =================================================================
interface DesignChatViewProps {
  history: DesignChatMessage[] | null;
  sourceImage: string;
  isLoading: boolean;
  error: string | null;
}

const ChatLoadingSpinner: React.FC = () => (
    <svg className="animate-spin h-6 w-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const DesignChatView: React.FC<DesignChatViewProps> = ({ history, sourceImage, isLoading, error }) => {
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history, isLoading]);

    const hasHistory = history && history.length > 0;

    return (
        <div className="w-full aspect-[4/3] bg-gray-100 rounded-xl overflow-y-auto shadow-inner border border-gray-200 p-4 flex flex-col gap-4">
            {!hasHistory && (
                 <div className="flex-grow flex flex-col items-center justify-center text-center">
                    <img src={sourceImage} alt="Source for design" className="max-h-[60%] rounded-lg shadow-md mb-4" />
                    <h3 className="text-lg font-medium text-gray-700">Start your design conversation</h3>
                    <p className="text-gray-500">Use the input on the left to describe a change.</p>
                </div>
            )}

            {hasHistory && history.map((item, index) => (
                <React.Fragment key={index}>
                    <div className="self-end max-w-[80%]">
                        <div className="bg-blue-600 text-white rounded-xl rounded-br-none p-3 shadow">
                            <p>{item.prompt}</p>
                        </div>
                    </div>
                    <div className="self-start max-w-[80%]">
                         <div className="bg-white p-2 rounded-xl rounded-bl-none shadow border">
                            <img src={item.image} alt={`Design step for: ${item.prompt}`} className="rounded-lg w-full" />
                        </div>
                    </div>
                </React.Fragment>
            ))}

            {isLoading && (
                 <div className="self-start">
                     <div className="bg-white p-3 rounded-xl rounded-bl-none shadow border flex items-center gap-3">
                        <ChatLoadingSpinner />
                        <span className="text-gray-600 font-medium">Generating...</span>
                    </div>
                </div>
            )}
            
            {error && (
                <div className="self-start w-full">
                    <div className="bg-red-100 border border-red-300 text-red-800 p-3 rounded-xl shadow">
                        <p className="font-bold">An error occurred</p>
                        <p className="text-sm">{error}</p>
                    </div>
                </div>
            )}

            <div ref={chatEndRef} />
        </div>
    );
};


// =================================================================
// Main Result Display Component
// =================================================================

const LoadingSpinner: React.FC = () => (
    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const TabButton: React.FC<{ title: string; isActive: boolean; onClick: () => void }> = ({ title, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`flex-1 py-2 text-sm font-semibold rounded-t-lg transition-colors focus:outline-none ${
            isActive ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
        }`}
        aria-pressed={isActive}
    >
        {title}
    </button>
);

const ResultDisplay: React.FC = () => {
  const { 
    activeProject,
    updateActiveProject,
    isPreparingWalls,
    isLoading,
    error,
    isDesignLoading,
    designError,
    handleUseAsSource
  } = useAppContext();

  const [isDownloadingComparison, setIsDownloadingComparison] = useState(false);
  const prepareMessage = useCyclingMessages(PREPARE_MESSAGES, 2500, isPreparingWalls);
  const paintMessage = useCyclingMessages(PAINT_MESSAGES, 2500, isLoading);

  if (!activeProject) return null; // Should not happen if this component is rendered

  const {
    originalImage,
    preparedImage,
    generatedImage,
    designImage,
    designChatHistory,
    activeTab
  } = activeProject;

  const onTabChange = (tab: 'paint' | 'design' | 'prepare' | 'estimator') => updateActiveProject({ activeTab: tab });

  const handleDownload = (imageToDownload: string | null, tab: 'paint' | 'prepare') => {
    if (!imageToDownload) return;

    const link = document.createElement('a');
    link.href = imageToDownload;
    const fileName = `${tab}-result.png`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleComparisonDownload = (imageToDownload: string | null, tab: 'paint' | 'prepare') => {
    if (!originalImage || !imageToDownload || isDownloadingComparison) return;

    setIsDownloadingComparison(true);

    const worker = new Worker(new URL('../workers/comparisonWorker.ts', import.meta.url), {
      type: 'module',
    });
    
    worker.onmessage = (event: MessageEvent<Blob | { error: string }>) => {
      if (event.data instanceof Blob) {
        const url = URL.createObjectURL(event.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = `comparison-${tab}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (event.data.error) {
        console.error("Worker error:", event.data.error);
        alert(`Sorry, there was an error creating the comparison image: ${event.data.error}`);
      }
      
      setIsDownloadingComparison(false);
      worker.terminate();
    };
    
    worker.onerror = (error) => {
      console.error("Failed to start or run comparison worker", error);
      alert("Sorry, there was an error creating the comparison image.");
      setIsDownloadingComparison(false);
      worker.terminate();
    };

    worker.postMessage({
      beforeSrc: originalImage,
      afterSrc: imageToDownload
    });
  };

  const renderContent = () => {
    if (!originalImage) return null;

    if (activeTab === 'estimator') {
        return <PaintEstimator />;
    }

    if (activeTab === 'design') {
        const chatSourceImage = generatedImage || preparedImage || originalImage;
        return (
            <DesignChatView 
                history={designChatHistory}
                sourceImage={chatSourceImage}
                isLoading={isDesignLoading}
                error={designError}
            />
        );
    }

    const isPrepareTab = activeTab === 'prepare';
    const imageToDownload = isPrepareTab ? preparedImage : generatedImage;
    const currentIsLoading = isPrepareTab ? isPreparingWalls : isLoading;
    const currentError = isPrepareTab ? error : (activeTab === 'paint' ? error : null);
    
    let currentLoadingMessage = '';
    let currentLoadingSubMessage = '';
    let placeholderText = '';

    if (isPrepareTab) {
        currentLoadingMessage = 'Preparing walls...';
        currentLoadingSubMessage = prepareMessage;
        placeholderText = 'Click "Prepare Walls" to see the result.';
    } else { // Paint tab
        currentLoadingMessage = 'Applying paint...';
        currentLoadingSubMessage = paintMessage;
        placeholderText = 'Select a color to see the paint result.';
    }
    const showPlaceholder = !currentIsLoading && !currentError && !imageToDownload;

    return (
      <>
        <div className="relative">
            {imageToDownload ? (
                <div key={imageToDownload} className="animate-fade-in">
                    <ImageComparisonSlider
                        beforeImage={originalImage}
                        afterImage={imageToDownload}
                    />
                </div>
            ) : (
                <ZoomableImage src={originalImage} alt="Original house" />
            )}
            
            {imageToDownload && (
                <div className="absolute right-2 top-2 flex gap-2 z-20">
                    <button
                        onClick={() => handleDownload(imageToDownload, activeTab)}
                        className="p-2 text-gray-600 bg-white/70 backdrop-blur-sm hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all shadow-md"
                        title="Download 'After' Image"
                        aria-label="Download generated image"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    </button>
                    <button
                        onClick={() => handleComparisonDownload(imageToDownload, activeTab)}
                        className="p-2 text-gray-600 bg-white/70 backdrop-blur-sm hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all shadow-md w-9 h-9 flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                        title="Download Comparison"
                        aria-label="Download side-by-side comparison image"
                        disabled={isDownloadingComparison}
                    >
                       {isDownloadingComparison ? (
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"></path></svg>
                      )}
                    </button>
                </div>
            )}

            {(currentIsLoading || currentError) && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm rounded-xl p-4">
                {currentIsLoading && (
                  <>
                    <div className="flex items-center bg-gray-800/90 text-white py-2 px-4 rounded-lg shadow-lg animate-pulse">
                        <LoadingSpinner />
                        <span className="font-semibold">{currentLoadingMessage}</span>
                    </div>
                    <p key={currentLoadingSubMessage} className="text-gray-800 font-medium text-sm mt-4 text-center animate-fade-in w-full max-w-sm">
                        {currentLoadingSubMessage}
                    </p>
                  </>
                )}
                {currentError && (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-red-100/90 rounded-xl p-4">
                        <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        <h4 className="mt-2 text-lg font-bold text-red-800">An Error Occurred</h4>
                        <p className="mt-1 text-sm text-red-700 text-center">{currentError}</p>
                    </div>
                )}
              </div>
            )}

            {showPlaceholder && (
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900/95 backdrop-blur-md text-white py-2 px-5 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2 max-w-[90%] text-center border border-gray-700/50 z-10 transition-all hover:bg-black">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                {placeholderText}
              </div>
            )}
        </div>
        
        {imageToDownload && (
            <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-fade-in print:hidden">
                <div className="flex-1 min-w-0 max-w-full">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                        {isPrepareTab ? 'Preparation Prompt' : 'Paint Palette / Scheme'}
                    </h4>
                    <p className="text-sm font-semibold text-gray-700 break-words whitespace-normal leading-relaxed">
                        {isPrepareTab 
                            ? (activeProject.cleanupPrompt || 'Standard wall preparation and cleaning') 
                            : (activeProject.selectedPaletteName ? `${activeProject.selectedPaletteName} Palette` : 'Custom Color Scheme')}
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
                    <button
                        onClick={() => handleUseAsSource(imageToDownload)}
                        className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-4 rounded-lg shadow-md transition-all flex items-center justify-center gap-1.5 hover:shadow-lg hover:-translate-y-0.5"
                        title="Set this prepared/painted image as the new starting image"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h5M20 20v-5h-5m5-11l-4 4m0 0l-4-4m4 4V3" />
                        </svg>
                        Use as Source
                    </button>
                </div>
            </div>
        )}
      </>
    );
  };


  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 print:p-0 print:border-none print:shadow-none">
        {renderContent()}
    </div>
  );
};

export default ResultDisplay;
