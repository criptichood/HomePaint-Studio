import React from 'react';
import { useAppContext } from '../contexts/AppContext';

const WallPreparer: React.FC = () => {
  const { activeProject, updateActiveProject, handlePrepareWalls, isPreparingWalls, isAnyLoading } = useAppContext();
  const prompt = activeProject?.cleanupPrompt || '';
  
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="cleanup-prompt" className="text-sm font-semibold text-gray-800">
        Additional Cleanup (Optional)
      </label>
      <textarea
        id="cleanup-prompt"
        value={prompt}
        onChange={(e) => updateActiveProject({ cleanupPrompt: e.target.value })}
        disabled={isAnyLoading}
        placeholder="e.g., Remove the ladder and the pile of sand on the left."
        className="w-full h-24 p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow disabled:bg-gray-100 disabled:cursor-not-allowed"
        aria-label="Additional cleanup instructions"
      />
      <button
        onClick={handlePrepareWalls}
        disabled={isAnyLoading}
        className="w-full bg-yellow-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-yellow-600 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
      >
        {isPreparingWalls ? (
          <>
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Preparing...
          </>
        ) : (
          'Prepare Walls for Painting'
        )}
      </button>
       <p className="text-xs text-center text-gray-500 mt-1">Smooths walls, removes debris, and applies a primer.</p>
    </div>
  );
};

export default WallPreparer;
