import React from 'react';
import { useAppContext } from '../contexts/AppContext';

export const Header: React.FC = () => {
  const { activeProject, handleBackToProjects, setIsTourActive } = useAppContext();
  const projectName = activeProject?.name || null;
  const onBack = handleBackToProjects;
  const onStartTour = () => setIsTourActive(true);

  return (
    <header className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-20">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 hidden sm:block">
              HomePaint Studio
            </h1>
            {projectName && (
                <>
                    <span className="text-gray-300 font-light hidden sm:block">/</span>
                    <span className="text-xl font-semibold text-gray-600 truncate">{projectName}</span>
                </>
            )}
        </div>
        <div className="flex items-center gap-4">
            {projectName && (
                <>
                    <button
                      onClick={onStartTour}
                      title="Start a Guided Tour"
                      className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors bg-gray-100 hover:bg-blue-100 px-3 py-2 rounded-lg"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.79 4 4 0 .863-.27 1.66-.744 2.267l-1.162 1.162M12 17h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      <span className="hidden md:inline">Tour</span>
                    </button>
                    <button 
                        onClick={onBack}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors bg-gray-100 hover:bg-blue-100 px-3 py-2 rounded-lg"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"></path></svg>
                        Projects
                    </button>
                </>
            )}
        </div>
      </div>
    </header>
  );
};
