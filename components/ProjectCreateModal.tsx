import React, { useState, useEffect, useRef } from 'react';

interface ProjectCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, type: 'exterior' | 'interior') => void;
  defaultName: string;
}

interface TypeButtonProps {
  type: 'exterior' | 'interior';
  label: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onSelect: (type: 'exterior' | 'interior') => void;
}

const TypeButton: React.FC<TypeButtonProps> = ({ type, label, icon, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(type)}
    className={`flex-1 p-3 border-2 rounded-lg text-center transition-all ${
      isSelected
        ? 'bg-blue-100 border-blue-600 text-blue-800 ring-2 ring-blue-500 ring-offset-1'
        : 'bg-gray-50 border-gray-300 text-gray-800 hover:border-blue-400 hover:bg-blue-50'
    }`}
  >
    <div className="flex items-center justify-center gap-2">
      {icon}
      <span className="font-semibold">{label}</span>
    </div>
  </button>
);

const ProjectCreateModal: React.FC<ProjectCreateModalProps> = ({ isOpen, onClose, onCreate, defaultName }) => {
  const [name, setName] = useState(defaultName);
  const [projectType, setProjectType] = useState<'exterior' | 'interior'>('exterior');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(defaultName);
      setProjectType('exterior');
      setTimeout(() => inputRef.current?.select(), 100);
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onCreate(name.trim(), projectType);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-modal-title"
    >
      <div
        className="bg-white rounded-xl shadow-2xl max-w-md w-full animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <div className="p-6">
            <h3 className="text-lg leading-6 font-bold text-gray-900" id="create-modal-title">
              Create New Project
            </h3>
            <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Project Type</label>
                <div className="flex gap-4">
                   <TypeButton
                     type="exterior"
                     label="Exterior"
                     isSelected={projectType === 'exterior'}
                     onSelect={setProjectType}
                     icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>}
                   />
                   <TypeButton
                     type="interior"
                     label="Interior"
                     isSelected={projectType === 'interior'}
                     onSelect={setProjectType}
                     icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path></svg>}
                   />
                </div>
            </div>
            <div className="mt-4">
              <label htmlFor="projectName" className="block text-sm font-medium text-gray-700">
                Project Name
              </label>
              <input
                ref={inputRef}
                type="text"
                id="projectName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                required
              />
            </div>
          </div>
          <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse rounded-b-xl">
            <button
              type="submit"
              className="w-full inline-flex justify-center rounded-lg border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
            >
              Create Project
            </button>
            <button
              type="button"
              className="mt-3 w-full inline-flex justify-center rounded-lg border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectCreateModal;