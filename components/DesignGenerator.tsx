import React from 'react';
import { useAppContext } from '../contexts/AppContext';

interface DesignGeneratorProps {
  placeholder?: string;
}

const DesignGenerator: React.FC<DesignGeneratorProps> = ({ placeholder }) => {
  const { activeProject, updateActiveProject, handleSendDesignChatMessage, isDesignLoading, isAnyLoading } = useAppContext();
  const prompt = activeProject?.designPrompt || '';
  const isChatStarted = !!activeProject?.designChatHistory?.length;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isAnyLoading && prompt) {
        handleSendDesignChatMessage();
      }
    }
  };
  
  return (
    <div className="flex flex-col gap-4">
      <textarea
        value={prompt}
        onChange={(e) => updateActiveProject({ designPrompt: e.target.value })}
        onKeyDown={handleKeyDown}
        disabled={isAnyLoading}
        placeholder={placeholder || "e.g., add a stone veneer to the bottom half of the house"}
        className="w-full h-24 p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow disabled:bg-gray-100 disabled:cursor-not-allowed"
        aria-label="Design idea prompt"
      />
      <button
        onClick={handleSendDesignChatMessage}
        disabled={isAnyLoading || !prompt}
        className="w-full bg-green-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
      >
        {isDesignLoading ? (
          <>
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generating...
          </>
        ) : (
          isChatStarted ? 'Send Message' : 'Generate Design'
        )}
      </button>
    </div>
  );
};

export default DesignGenerator;
