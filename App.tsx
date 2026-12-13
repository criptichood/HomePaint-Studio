'use client';

import React, { lazy, Suspense, useId, useState, useRef } from 'react';
import { EXTERIOR_PALETTES, INTERIOR_PALETTES, EXTERIOR_DESIGN_SUGGESTIONS, INTERIOR_DESIGN_SUGGESTIONS } from './constants';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import { Header } from './components/Header';
import { HowItWorks } from './components/HowItWorks';
import { Footer } from './components/Footer';
import DesignGenerator from './components/DesignGenerator';
import PaintGenerator from './components/PaintGenerator';
import WallPreparer from './components/WallPreparer';
import PaletteSelector from './components/HousePaletteSelector';
import CustomColorPicker from './components/CustomColorPicker';
import { InteractiveColorPicker } from './components/InteractiveColorPicker';
import InfoTooltip from './components/InfoTooltip';
import { useAppContext } from './contexts/AppContext';

// =================================================================
// LAZY-LOADED COMPONENTS
// =================================================================
const Gallery = lazy(() => import('./components/Gallery'));
const ImageModal = lazy(() => import('./components/ImageModal'));
const ProjectDashboard = lazy(() => import('./components/ProjectDashboard'));
const ImageMaskEditorModal = lazy(() => import('./components/ImageMaskEditorModal'));
const TourGuide = lazy(() => import('./components/TourGuide'));
const ConfirmationModal = lazy(() => import('./components/ConfirmationModal'));
const ProjectCreateModal = lazy(() => import('./components/ProjectCreateModal'));


// =================================================================
// LOADING FALLBACK COMPONENTS
// =================================================================

const MainContentLoader: React.FC = () => (
    <div className="flex justify-center items-center py-24">
        <div className="text-center">
            <svg className="animate-spin mx-auto h-12 w-12 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-4 text-gray-600">Loading...</p>
        </div>
    </div>
);

const ModalLoader: React.FC = () => (
    <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-[999]">
        <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    </div>
);


const AccordionSection: React.FC<{ titleContent: React.ReactNode; children: React.ReactNode; startOpen?: boolean; className?: string }> = ({ titleContent, children, startOpen = false, className = 'mt-6' }) => {
    const [isOpen, setIsOpen] = useState(startOpen);
    const contentRef = useRef<HTMLDivElement>(null);
    const uniqueId = useId();

    const handleHeaderClick = () => {
        if (window.innerWidth < 768) {
            setIsOpen(!isOpen);
        }
    };

    return (
        <div className={`${className} border-t`}>
            <div className="pt-6">
                <div
                    onClick={handleHeaderClick}
                    className="w-full flex justify-between items-start text-left md:cursor-default focus:outline-none cursor-pointer md:cursor-auto"
                >
                    <div className="flex-grow">{titleContent}</div>
                    <div className="md:hidden flex-shrink-0 ml-4 pt-1">
                        <svg className={`w-6 h-6 text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                </div>
            </div>
            
            <div
                ref={contentRef}
                id={`${uniqueId}-content`}
                className="overflow-hidden transition-all duration-500 ease-in-out md:!h-auto md:!opacity-100 md:!overflow-visible"
                style={{ 
                    height: isOpen ? contentRef.current?.scrollHeight ?? 'auto' : 0,
                    opacity: isOpen ? 1 : 0
                }}
            >
                <div className="pt-4 pb-2">
                    {children}
                </div>
            </div>
        </div>
    );
};

const PaintModeTab: React.FC<{ title: string; isActive: boolean; onClick: () => void; disabled: boolean }> = ({ title, isActive, onClick, disabled }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`flex-1 py-2 px-4 text-sm font-semibold rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 ${
            isActive ? 'bg-blue-600 text-white shadow' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
        }`}
    >
        {title}
    </button>
);


const App: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const {
    isDbInitialized,
    projects,
    activeProject,
    viewingImage,
    isRemovingBackground,
    isPreparingWalls,
    isLoading,
    isDesignLoading,
    isCreateModalOpen,
    projectToDelete,
    imageToReuse,
    isMaskEditorOpen,
    isTourActive,
    isAnyLoading,
    setIsCreateModalOpen,
    setIsMaskEditorOpen,
    setIsTourActive,
    setViewingImage,
    executeCreateProject,
    executeDeleteProject,
    closeDeleteConfirmation,
    updateActiveProject,
    executeReuseImage,
    closeReuseConfirmation,
    handleSwitchToPaletteMode,
    handleSwitchToCustomMode,
    handleSwitchToInteractiveMode,
    handleSuggestDesign,
    handleRemoveBackground,
  } = useAppContext();
  
  if (!isDbInitialized) {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
                <svg className="animate-spin mx-auto h-12 w-12 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="mt-4 text-gray-600">Loading projects...</p>
            </div>
        </div>
    );
  }

  const isInterior = activeProject?.projectType === 'interior';
  const palettes = isInterior ? INTERIOR_PALETTES : EXTERIOR_PALETTES;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="print:hidden">
        <Header />
      </div>
      <main className="flex-grow w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 py-8 md:py-12 print:p-0">
        <Suspense fallback={<MainContentLoader />}>
            {!activeProject ? (
              <ProjectDashboard />
            ) : (
              <div className="w-full max-w-[1400px] mx-auto print:max-w-none">
                <div className="print:hidden">
                  {!activeProject.originalImage && <HowItWorks />}
                </div>

                {/* Top-Level Workspace Navigation Header */}
                {activeProject.originalImage && (
                  <div className="bg-white border border-gray-200 rounded-xl p-1.5 shadow-sm print:hidden mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-1 p-1">
                      <button
                        onClick={() => updateActiveProject({ activeTab: 'prepare' })}
                        className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                          activeProject.activeTab === 'prepare'
                            ? 'bg-blue-600 text-white shadow'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        🧼 Surface Prep
                      </button>
                      <button
                        onClick={() => updateActiveProject({ activeTab: 'paint' })}
                        className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                          (!activeProject.activeTab || activeProject.activeTab === 'paint')
                            ? 'bg-blue-600 text-white shadow'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
                        🎨 Paint & Colors
                      </button>
                      <button
                        onClick={() => updateActiveProject({ activeTab: 'design' })}
                        className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                          activeProject.activeTab === 'design'
                            ? 'bg-blue-600 text-white shadow'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                        ✨ Explore Design
                      </button>
                      <button
                        onClick={() => updateActiveProject({ activeTab: 'estimator' })}
                        className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                          activeProject.activeTab === 'estimator'
                            ? 'bg-blue-600 text-white shadow'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                        📊 Cost Estimator
                      </button>
                    </div>

                    <div className="px-4 py-2 bg-blue-50 text-blue-800 text-xs font-bold rounded-lg border border-blue-100 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                      Project: {activeProject.name || 'Untitled'}
                    </div>
                  </div>
                )}

                {(() => {
                  const rawTab = activeProject.activeTab as string | undefined;
                  const activeTab: 'paint' | 'design' | 'prepare' | 'estimator' =
                    rawTab === 'prepare' || rawTab === 'design' || rawTab === 'estimator' ? rawTab : 'paint';
                  const showSidebar = activeTab !== 'estimator';
                  const mainContainerClass = !showSidebar 
                    ? "md:col-span-12 print:w-full print:p-0 animate-fade-in"
                    : isSidebarCollapsed
                      ? "md:col-span-11 print:w-full print:p-0 transition-all duration-300"
                      : "md:col-span-8 lg:col-span-9 print:w-full print:p-0 transition-all duration-300";

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start print:block relative">
                      {showSidebar && (
                        <div 
                          className={`relative print:hidden transition-all duration-300 ease-in-out ${
                            isSidebarCollapsed 
                              ? 'md:col-span-1 bg-white p-3 rounded-xl shadow-md border border-gray-200 md:sticky md:top-8 flex flex-col items-center gap-6 py-6' 
                              : 'md:col-span-4 lg:col-span-3 bg-white p-6 rounded-xl shadow-lg border border-gray-200 md:sticky md:top-8'
                          }`}
                          data-tour="step-1-upload"
                        >
                          {/* Floating Toggle Collapse Button */}
                          {activeProject.originalImage && (
                            <button
                              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                              className="absolute -right-3.5 top-6 bg-white border border-gray-200 text-gray-500 hover:text-blue-600 p-1.5 rounded-full shadow-md z-10 hover:scale-110 transition-all focus:outline-none"
                              title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                              aria-label={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                            >
                              {isSidebarCollapsed ? (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                              ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                              )}
                            </button>
                          )}

                          {isSidebarCollapsed ? (
                            /* COLLAPSED SIDEBAR - QUICK ACTIONS & STATUS INDICATORS */
                            <div className="flex flex-col items-center gap-4 w-full">
                              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 select-none">Menu</div>
                              
                              <button
                                onClick={() => updateActiveProject({ activeTab: 'prepare' })}
                                className={`p-2.5 rounded-lg transition-all ${activeTab === 'prepare' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}
                                title="Prepare Surface"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                              </button>

                              <button
                                onClick={() => updateActiveProject({ activeTab: 'paint' })}
                                className={`p-2.5 rounded-lg transition-all ${activeTab === 'paint' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}
                                title="Choose & Apply Paint"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
                              </button>

                              <button
                                onClick={() => updateActiveProject({ activeTab: 'design' })}
                                className={`p-2.5 rounded-lg transition-all ${activeTab === 'design' ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-100'}`}
                                title="Explore Design Ideas"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                              </button>

                              <button
                                onClick={() => updateActiveProject({ activeTab: 'estimator' })}
                                className="p-2.5 rounded-lg transition-all text-gray-500 hover:bg-gray-100"
                                title="Cost Estimator"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                              </button>
                            </div>
                          ) : (
                            /* EXPANDED SIDEBAR WITH SEGMENTED MODULES */
                            <div className="space-y-6">
                              {!activeProject.originalImage ? (
                                <div>
                                  <h2 className="text-xl font-bold text-gray-800 mb-2">Upload Photo</h2>
                                  <p className="text-sm text-gray-500 mb-4">{isInterior ? 'Choose a clear, well-lit picture of a room.' : 'Choose a clear, front-facing picture of a house.'}</p>
                                  <ImageUploader />
                                </div>
                              ) : (
                                <>
                                  {/* --- PREPARE TAB SIDEBAR CONTENT --- */}
                                  {activeTab === 'prepare' && (
                                    <div className="space-y-6 animate-fade-in">
                                      {/* Source Image Card + Background Removal */}
                                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-inner">
                                        <h3 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-2">Source Image</h3>
                                        <div className="flex items-center gap-3">
                                          <div className="w-16 h-12 bg-gray-200 rounded overflow-hidden relative border border-gray-300">
                                            <img src={activeProject.originalImage} className="w-full h-full object-cover" alt="Source" />
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-gray-700 truncate">{isInterior ? 'Room Interior' : 'House Exterior'}</p>
                                            <p className="text-[10px] text-gray-400">Ready for preparation</p>
                                          </div>
                                        </div>
                                        
                                        <div className="mt-4 pt-4 border-t border-gray-200">
                                          <button
                                              onClick={handleRemoveBackground}
                                              disabled={isAnyLoading}
                                              className="w-full bg-indigo-600 text-white font-semibold py-2 px-3 rounded-lg hover:bg-indigo-700 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                          >
                                              {isRemovingBackground ? (
                                                  <>
                                                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                      </svg>
                                                      Removing Background...
                                                  </>
                                              ) : (
                                                  <>
                                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                      Remove Background
                                                  </>
                                              )}
                                          </button>
                                          <p className="text-[10px] text-center text-gray-500 mt-1.5">Isolate walls or structural elements automatically.</p>
                                        </div>

                                        <div className="mt-3 pt-3 border-t border-gray-200">
                                          <ImageUploader />
                                        </div>
                                      </div>

                                      {/* Wall Preparation Controls */}
                                      <div className="border-t border-gray-100 pt-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <h2 className="text-xl font-bold text-gray-800">Prepare Surface</h2>
                                            <InfoTooltip text="Preparing walls removes clutter, smooths surfaces, and applies a virtual primer. This creates a clean canvas for the most realistic paint results." />
                                        </div>
                                        <p className="text-sm text-gray-500 mb-4">{isInterior ? 'Declutter and prime the room for a perfect finish.' : 'Clean and prime the walls for a perfect finish.'}</p>
                                        <WallPreparer />
                                      </div>
                                    </div>
                                  )}

                                  {/* --- PAINT TAB SIDEBAR CONTENT --- */}
                                  {activeTab === 'paint' && (
                                    <div className="space-y-6 animate-fade-in">
                                      {/* Interactive Masking Panel */}
                                      <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <h2 className="text-xl font-bold text-gray-800">Interactive Masking</h2>
                                            <InfoTooltip text="Use the masking tool to 'paint' over the exact areas you want to change. This tells the AI to only modify the highlighted regions, giving you precise control over the final result." />
                                        </div>
                                        <p className="text-sm text-gray-500 mb-4">Precisely select areas to paint for maximum accuracy.</p>
                                        
                                        <div className="flex flex-col items-center gap-3">
                                            {activeProject.paintMask && (
                                                <div className="w-full aspect-video rounded-lg overflow-hidden border-2 border-dashed p-1 bg-gray-50">
                                                    <img src={activeProject.paintMask} alt="Paint mask preview" className="w-full h-full object-contain"/>
                                                </div>
                                            )}
                                             <button
                                                onClick={() => setIsMaskEditorOpen(true)}
                                                disabled={isAnyLoading}
                                                className="w-full bg-gray-700 text-white font-semibold py-2.5 px-4 rounded-lg hover:bg-gray-800 text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                                                {activeProject.paintMask ? 'Edit Paint Mask' : 'Draw Paint Mask'}
                                            </button>
                                            {activeProject.paintMask && (
                                                <button onClick={() => updateActiveProject({ paintMask: null })} className="text-xs text-red-500 hover:text-red-700 font-semibold">
                                                    Remove Mask
                                                </button>
                                            )}
                                        </div>
                                      </div>

                                      {/* Choose Paint Color Controls */}
                                      <div className="border-t border-gray-100 pt-4">
                                        <h2 className="text-xl font-bold text-gray-800 mb-2">Choose Paint</h2>
                                        <p className="text-sm text-gray-500 mb-4">Select a curated palette, custom colors, or paint segments instantly in real-time.</p>
                                        
                                        <div className="flex gap-2 mb-4 p-1 bg-gray-100 rounded-lg">
                                            <PaintModeTab
                                                title="Palettes"
                                                isActive={activeProject.paintMode === 'palette'}
                                                onClick={handleSwitchToPaletteMode}
                                                disabled={isAnyLoading}
                                            />
                                            <PaintModeTab
                                                title="Custom"
                                                isActive={activeProject.paintMode === 'custom'}
                                                onClick={handleSwitchToCustomMode}
                                                disabled={isAnyLoading}
                                            />
                                            <PaintModeTab
                                                title="Real-Time"
                                                isActive={activeProject.paintMode === 'interactive'}
                                                onClick={handleSwitchToInteractiveMode}
                                                disabled={isAnyLoading}
                                            />
                                        </div>
                                        
                                        {activeProject.paintMode === 'palette' && (
                                             <PaletteSelector palettes={palettes} />
                                        )}
                                        {activeProject.paintMode === 'custom' && (
                                             <CustomColorPicker
                                                 wallLabel={isInterior ? 'Main Wall Color' : 'Wall Color'}
                                                 trimLabel={isInterior ? 'Trim & Ceiling Color' : 'Trim Color'}
                                                 accentLabel={isInterior ? 'Accent Wall Color' : 'Accent Color (e.g., Door)'}
                                             />
                                        )}
                                        {activeProject.paintMode === 'interactive' && (
                                             <InteractiveColorPicker />
                                        )}

                                        {activeProject.paintMode !== 'interactive' && (
                                            <PaintGenerator buttonText={isInterior ? 'Apply Paint to Room' : 'Apply Paint to House'} />
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {/* --- DESIGN TAB SIDEBAR CONTENT --- */}
                                  {activeTab === 'design' && (
                                    <div className="space-y-4 animate-fade-in">
                                      <div className="flex justify-between items-start w-full mb-2">
                                        <div>
                                          <h2 className="text-xl font-bold text-gray-800">Explore Design</h2>
                                          <p className="text-sm text-gray-500 mt-1">Describe a change you'd like to see.</p>
                                        </div>
                                        <button
                                          onClick={() => handleSuggestDesign()}
                                          disabled={isAnyLoading}
                                          title="Suggest a random idea"
                                          aria-label="Suggest a random design idea"
                                          className="p-2 rounded-full text-gray-500 hover:bg-yellow-100 hover:text-yellow-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                                        >
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
                                        </button>
                                      </div>
                                      <DesignGenerator placeholder={isInterior ? 'e.g., add a gallery wall with black and white photos' : 'e.g., add a stone veneer to the bottom half'} />
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* MAIN PREVIEW COLUMN */}
                      <div className={mainContainerClass}>
                        {activeProject.originalImage ? (
                           <div data-tour="step-6-results">
                             <ResultDisplay />
                           </div>
                        ) : (
                          <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-200 flex items-center justify-center h-[500px]">
                              <div className="text-center">
                                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  <h3 className="mt-2 text-lg font-medium text-gray-900">Image Preview</h3>
                                  <p className="mt-1 text-sm text-gray-500">Upload an image to get started.</p>
                              </div>
                          </div>
                        )}
                        {activeProject.originalImage && activeTab !== 'estimator' && (
                          <div data-tour="step-7-gallery" className="print:hidden">
                            <Suspense fallback={<div className="text-center p-8 mt-8 bg-white rounded-xl shadow-lg border">Loading Gallery...</div>}>
                              <Gallery />
                            </Suspense>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
        </Suspense>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
      
      <Suspense fallback={<ModalLoader />}>
        <TourGuide isActive={isTourActive} onEndTour={() => setIsTourActive(false)} />

        {activeProject?.originalImage && (
          <ImageMaskEditorModal 
              isOpen={isMaskEditorOpen}
              onClose={() => setIsMaskEditorOpen(false)}
              onSave={(mask) => updateActiveProject({ paintMask: mask })}
              sourceImage={activeProject.originalImage}
              initialMask={activeProject.paintMask}
          />
        )}

        <ProjectCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={executeCreateProject}
          defaultName={`New Project ${projects.length + 1}`}
        />

        <ConfirmationModal
          isOpen={!!projectToDelete}
          onClose={closeDeleteConfirmation}
          onConfirm={executeDeleteProject}
          title="Delete Project"
          message={
            <>
              <p>Are you sure you want to delete the project named <strong className="font-bold">{projectToDelete?.name}</strong>?</p>
              <p className="mt-2 text-sm text-red-700">This action is permanent and cannot be undone.</p>
            </>
          }
          confirmText="Yes, Delete Project"
        />

        <ConfirmationModal
          isOpen={!!imageToReuse}
          onClose={closeReuseConfirmation}
          onConfirm={executeReuseImage}
          title="Reuse Image as Source"
          message={
            <>
              <p className="font-semibold">This will replace your current source image.</p>
              <p className="mt-2">All subsequent results (prepared, painted, designed) will be cleared. This action cannot be undone.</p>
            </>
          }
          confirmText="Yes, Reuse Image"
          confirmButtonClass="bg-green-600 hover:bg-green-700 focus:ring-green-500"
        />

        {viewingImage && (
          <ImageModal
            image={viewingImage}
            onClose={() => setViewingImage(null)}
          />
        )}
      </Suspense>
    </div>
  );
};

export default App;
