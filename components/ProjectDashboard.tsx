import React, { useState, useRef } from 'react';
import type { Project } from '../types';
import { useAppContext } from '../contexts/AppContext';

interface ProjectCardProps {
    project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
    const { handleLoadProject, handleDeleteProject, handleRenameProject, handleExportProject, exportingProjectId } = useAppContext();
    const [menuOpen, setMenuOpen] = useState(false);
    const isExporting = exportingProjectId === project.id;
    return (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex flex-col group">
            <div className="relative aspect-video bg-gray-100">
                {project.thumbnail || project.originalImage ? (
                    <img src={project.thumbnail || project.originalImage} alt={project.name} className="w-full h-full object-cover"/>
                ) : (
                     <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                )}
                 {isExporting && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 transition-opacity">
                        <div className="flex items-center gap-3 text-gray-800 font-semibold">
                            <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Exporting...
                        </div>
                    </div>
                )}
                 <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                 <h3 className="absolute bottom-2 left-4 text-white font-bold text-lg truncate" title={project.name}>{project.name}</h3>
            </div>
            <div className="p-4 flex-grow flex flex-col justify-between">
                <div>
                     <p className="text-xs text-gray-500">Last updated: {new Date(project.updatedAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center justify-between mt-4">
                     <button onClick={() => handleLoadProject(project)} className="w-full bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed" disabled={isExporting}>
                        Continue Project
                    </button>
                    <div className="relative ml-2">
                        <button onClick={() => setMenuOpen(!menuOpen)} onBlur={() => setTimeout(() => setMenuOpen(false), 150)} className="p-2 rounded-full text-gray-500 hover:bg-gray-200 transition-colors disabled:opacity-50" disabled={isExporting}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg>
                        </button>
                        {menuOpen && (
                             <div className="absolute right-0 bottom-full mb-2 w-32 bg-white rounded-md shadow-xl border z-10">
                                <button onClick={() => { handleRenameProject(project.id, project.name); setMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Rename</button>
                                <button onClick={() => { handleExportProject(project.id); setMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Export</button>
                                <button onClick={() => { handleDeleteProject(project.id); setMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Delete</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const NewProjectCard: React.FC = () => {
    const { handleCreateProject } = useAppContext();
    return (
        <button onClick={handleCreateProject} className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 flex flex-col items-center justify-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="mt-4 text-lg font-semibold text-gray-700">Create New Project</p>
            <p className="mt-1 text-sm text-gray-500">Start a new painting or design idea.</p>
        </button>
    );
}

const ImportProjectCard: React.FC = () => {
    const { handleImportProject } = useAppContext();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleCardClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            handleImportProject(file);
        }
        // Reset the input value to allow importing the same file again
        if(event.target) {
            event.target.value = '';
        }
    };

    return (
        <>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="application/json,.json"
            />
            <button 
                onClick={handleCardClick} 
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-green-500 hover:bg-green-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 flex flex-col items-center justify-center"
            >
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                <p className="mt-4 text-lg font-semibold text-gray-700">Import Project</p>
                <p className="mt-1 text-sm text-gray-500">Load a project from a .json file.</p>
            </button>
        </>
    );
}


const ProjectDashboard: React.FC = () => {
    const { projects } = useAppContext();
    return (
        <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900">Your Projects</h2>
                <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-500">
                    Create a new project or continue where you left off. All progress is saved automatically.
                </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                <NewProjectCard />
                <ImportProjectCard />
                {projects.map(project => (
                    <ProjectCard 
                        key={project.id} 
                        project={project}
                    />
                ))}
            </div>
        </div>
    );
};

export default ProjectDashboard;