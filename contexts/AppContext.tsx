'use client';

import React, { useState, useCallback, useEffect, useMemo, createContext, useContext } from 'react';
import { repaintImage, generateDesign, removeBackground, prepareWalls, detectLayout } from '../services/geminiService';
// FIX: Added EXTERIOR_DESIGN_SUGGESTIONS and INTERIOR_DESIGN_SUGGESTIONS to imports for use in the design suggestion handler.
import { EXTERIOR_PALETTES, INTERIOR_PALETTES, EXTERIOR_DESIGN_SUGGESTIONS, INTERIOR_DESIGN_SUGGESTIONS } from '../constants';
import type { PaintPalette, GalleryImage, Project, DesignChatMessage } from '../types';
import * as dbService from '../services/dbService';
import * as loggingService from '../services/loggingService';

// Custom hook for debouncing a value
const useDebounce = <T,>(value: T, delay: number): T => {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
};


// Define the shape of the context's value
interface AppContextType {
  isDbInitialized: boolean;
  projects: Project[];
  activeProject: Project | null;
  galleryImages: GalleryImage[];
  viewingImage: GalleryImage | null;
  isLoading: boolean;
  isDesignLoading: boolean;
  isRemovingBackground: boolean;
  isPreparingWalls: boolean;
  isDetectingLayout: boolean;
  error: string | null;
  designError: string | null;
  isCreateModalOpen: boolean;
  projectToDelete: Project | null;
  imageToReuse: GalleryImage | null;
  isMaskEditorOpen: boolean;
  isTourActive: boolean;
  isAnyLoading: boolean;
  exportingProjectId: number | null;
  selectedLayoutSectionId: string | null;
  setSelectedLayoutSectionId: (id: string | null) => void;
  
  // State Setters
  setIsCreateModalOpen: (isOpen: boolean) => void;
  setIsMaskEditorOpen: (isOpen: boolean) => void;
  setIsTourActive: (isActive: boolean) => void;
  setViewingImage: (image: GalleryImage | null) => void;
  
  // Project Management
  loadProjects: () => Promise<void>;
  loadGalleryImages: (projectId: number) => Promise<void>;
  handleCreateProject: () => void;
  executeCreateProject: (name: string, projectType: 'exterior' | 'interior') => Promise<void>;
  handleLoadProject: (project: Project) => void;
  handleBackToProjects: () => void;
  handleDeleteProject: (id: number) => void;
  executeDeleteProject: () => Promise<void>;
  closeDeleteConfirmation: () => void;
  handleRenameProject: (id: number, currentName: string) => Promise<void>;
  handleExportProject: (id: number) => void;
  handleImportProject: (file: File) => Promise<void>;
  updateActiveProject: (updates: Partial<Project>) => void;
  handleSwitchView: (viewId: string) => void;
  
  // Image & AI Handlers
  handleImageUpload: (file: File) => void;
  handlePaletteSelect: (palette: PaintPalette) => void;
  handleCustomColorChange: (newColors: { wall: string; trim: string; accent: string; }) => void;
  handleSwitchToPaletteMode: () => void;
  handleSwitchToCustomMode: () => void;
  handleSwitchToInteractiveMode: () => void;
  handleApplyPaint: () => Promise<void>;
  handleSendDesignChatMessage: () => Promise<void>;
  handleRemoveBackground: () => Promise<void>;
  handlePrepareWalls: () => Promise<void>;
  handleDetectLayout: () => Promise<void>;
  
  // Gallery Handlers
  handleDeleteImage: (id: number) => Promise<void>;
  handleReuseImage: (image: GalleryImage) => void;
  executeReuseImage: () => void;
  closeReuseConfirmation: () => void;
  handleUseAsSource: (imageSrc: string) => Promise<void>;
  handleAssignImageToView: (viewId: string, base64: string) => void;
  
  // Design Suggestions
  handleSuggestDesign: () => void;
}

// Create the context
const AppContext = createContext<AppContextType | null>(null);

// Create the provider component
export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDbInitialized, setIsDbInitialized] = useState<boolean>(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [viewingImage, setViewingImage] = useState<GalleryImage | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDesignLoading, setIsDesignLoading] = useState<boolean>(false);
  const [isRemovingBackground, setIsRemovingBackground] = useState<boolean>(false);
  const [isPreparingWalls, setIsPreparingWalls] = useState<boolean>(false);
  const [isDetectingLayout, setIsDetectingLayout] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [designError, setDesignError] = useState<string | null>(null);

  // --- Modal States ---
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [imageToReuse, setImageToReuse] = useState<GalleryImage | null>(null);
  const [isMaskEditorOpen, setIsMaskEditorOpen] = useState<boolean>(false);

  // --- Export State ---
  const [exportingProjectId, setExportingProjectId] = useState<number | null>(null);

  // --- Tour State ---
  const [isTourActive, setIsTourActive] = useState<boolean>(false);
  const [selectedLayoutSectionId, setSelectedLayoutSectionId] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const allProjects = await dbService.getProjects();
      setProjects(allProjects);
    } catch (err) {
      console.error("Failed to load projects", err);
      loggingService.logError(err, { action: 'loadProjects' });
    }
  }, []);

  // --- DB Initialization, Global Error Handling, and Project Loading ---
  useEffect(() => {
    const globalErrorHandler = (event: ErrorEvent) => { loggingService.logError(event.error, { source: 'global-error-handler' }); };
    const unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
        const error = event.reason instanceof Error ? event.reason : new Error(JSON.stringify(event.reason));
        loggingService.logError(error, { source: 'global-unhandled-rejection' });
    };
    window.addEventListener('error', globalErrorHandler);
    window.addEventListener('unhandledrejection', unhandledRejectionHandler);
    const initialize = async () => {
      try {
        loggingService.init();
        await dbService.initDB();
        await loadProjects();
      } catch (err) {
        console.error("Failed to initialize database", err);
        setError("Could not load saved projects. Functionality may be limited.");
        loggingService.logError(err, { action: 'initDB' });
      } finally {
        setIsDbInitialized(true);
      }
    };
    initialize();
    return () => {
        window.removeEventListener('error', globalErrorHandler);
        window.removeEventListener('unhandledrejection', unhandledRejectionHandler);
    };
  }, [loadProjects]);

  const loadGalleryImages = useCallback(async (projectId: number) => {
    if (!isDbInitialized) return;
    try {
      const images = await dbService.getImagesForProject(projectId);
      setGalleryImages(images);
    } catch (err) {
      console.error("Failed to load images from DB", err);
      setError("Failed to load saved images.");
      loggingService.logError(err, { action: 'loadGalleryImages', projectId });
    }
  }, [isDbInitialized]);
  
  useEffect(() => {
    if (activeProject) {
        loadGalleryImages(activeProject.id);
    } else {
        setGalleryImages([]);
    }
  }, [activeProject, loadGalleryImages]);

  // --- Auto-saving Active Project ---
  const debouncedActiveProject = useDebounce(activeProject, 500);
  useEffect(() => {
    const saveProject = async () => {
        if (debouncedActiveProject && isDbInitialized) {
            try {
                await dbService.updateProject({ ...debouncedActiveProject, updatedAt: Date.now() });
                setProjects(prevProjects => prevProjects.map(p => p.id === debouncedActiveProject.id ? { ...debouncedActiveProject, updatedAt: Date.now()} : p));
            } catch (err) {
                console.error("Failed to auto-save project", err);
                loggingService.logError(err, { action: 'autoSaveProject', projectId: debouncedActiveProject.id });
            }
        }
    };
    saveProject();
  }, [debouncedActiveProject, isDbInitialized]);

  // --- Project Management Handlers ---
  const handleCreateProject = () => setIsCreateModalOpen(true);

  const executeCreateProject = useCallback(async (name: string, projectType: 'exterior' | 'interior') => {
    try {
        const palettes = projectType === 'interior' ? INTERIOR_PALETTES : EXTERIOR_PALETTES;
        const isInterior = projectType === 'interior';
        const defaultViews = isInterior ? [
          { id: 'living', name: 'Living Room', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'bedroom', name: 'Bedroom', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'kitchen', name: 'Kitchen', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'entrance', name: 'Entrance / Lobby', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null }
        ] : [
          { id: 'front', name: 'Front View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'back', name: 'Back View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'left', name: 'Left View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'right', name: 'Right View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
          { id: 'roof', name: 'Roof / Top View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null }
        ];
        const newProject: Omit<Project, 'id'> = { name, createdAt: Date.now(), updatedAt: Date.now(), projectType, activeViewId: isInterior ? 'living' : 'front', views: defaultViews, originalImage: null, originalImageMimeType: null, thumbnail: null, preparedImage: null, generatedImage: null, designImage: null, paintMask: null, selectedPaletteName: palettes[0].name, paintPrompt: '', designPrompt: '', designChatHistory: null, cleanupPrompt: '', activeTab: 'paint', paintMode: 'palette', customColors: { wall: '#F2F0E9', trim: '#343331', accent: '#8B4513' }};
        const id = await dbService.addProject(newProject);
        const createdProject = { ...newProject, id };
        setProjects(prev => [createdProject, ...prev]);
        setActiveProject(createdProject);
        setIsCreateModalOpen(false);
    } catch (err) {
        console.error("Failed to create project", err);
        setError("Could not create the project. Please try again.");
        loggingService.logError(err, { action: 'executeCreateProject' });
    }
  }, []);

  const handleLoadProject = useCallback((project: Project) => {
    const initializedProject = { ...project };
    if (!initializedProject.views || initializedProject.views.length === 0) {
      const isInterior = initializedProject.projectType === 'interior';
      initializedProject.activeViewId = isInterior ? 'living' : 'front';
      initializedProject.views = isInterior ? [
        { id: 'living', name: 'Living Room', originalImage: project.originalImage, preparedImage: project.preparedImage, generatedImage: project.generatedImage, paintMask: project.paintMask },
        { id: 'bedroom', name: 'Bedroom', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
        { id: 'kitchen', name: 'Kitchen', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
        { id: 'entrance', name: 'Entrance / Lobby', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null }
      ] : [
        { id: 'front', name: 'Front View', originalImage: project.originalImage, preparedImage: project.preparedImage, generatedImage: project.generatedImage, paintMask: project.paintMask },
        { id: 'back', name: 'Back View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
        { id: 'left', name: 'Left View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
        { id: 'right', name: 'Right View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null },
        { id: 'roof', name: 'Roof / Top View', originalImage: null, preparedImage: null, generatedImage: null, paintMask: null }
      ];
    } else if (initializedProject.projectType === 'exterior' && !initializedProject.views.find(v => v.id === 'roof')) {
      // Add roof slot to existing exterior projects for backwards compatibility
      initializedProject.views.push({
        id: 'roof',
        name: 'Roof / Top View',
        originalImage: null,
        preparedImage: null,
        generatedImage: null,
        paintMask: null
      });
    }
    setActiveProject(initializedProject);
  }, []);
  
  const handleBackToProjects = useCallback(() => {
    setActiveProject(null);
    setError(null);
    setDesignError(null);
  }, []);

  const handleDeleteProject = useCallback((id: number) => {
    const project = projects.find(p => p.id === id);
    if(project) setProjectToDelete(project);
  }, [projects]);
  
  const executeDeleteProject = useCallback(async () => {
    if (!projectToDelete) return;
    try {
        await dbService.deleteProject(projectToDelete.id);
        setProjects(prev => prev.filter(p => p.id !== projectToDelete.id));
        if (activeProject?.id === projectToDelete.id) setActiveProject(null);
    } catch (err) {
        console.error("Failed to delete project", err);
        setError("Could not delete the project. Please try again.");
        loggingService.logError(err, { action: 'executeDeleteProject', projectId: projectToDelete.id });
    } finally {
        setProjectToDelete(null);
    }
  }, [projectToDelete, activeProject]);
  
  const handleRenameProject = useCallback(async (id: number, currentName: string) => {
    const newName = window.prompt("Enter the new project name:", currentName);
    if (newName && newName !== currentName) {
        try {
            const projectToUpdate = projects.find(p => p.id === id);
            if (projectToUpdate) {
                const updatedProject = { ...projectToUpdate, name: newName, updatedAt: Date.now() };
                await dbService.updateProject(updatedProject);
                setProjects(prev => prev.map(p => p.id === id ? updatedProject : p));
                if (activeProject?.id === id) setActiveProject(updatedProject);
            }
        } catch (err) {
            console.error("Failed to rename project", err);
            setError("Failed to rename the project.");
            loggingService.logError(err, { action: 'handleRenameProject', projectId: id });
        }
    }
  }, [projects, activeProject]);

  const handleExportProject = useCallback((projectId: number) => {
    // Set the loading state immediately. This will trigger a re-render to show the spinner.
    setExportingProjectId(projectId);

    // Defer the actual export logic to the next event loop tick.
    // This gives React time to update the UI before the potentially blocking export work begins.
    setTimeout(async () => {
      try {
          const data = await dbService.getProjectWithImages(projectId);
          const jsonString = JSON.stringify(data, null, 2);
          const blob = new Blob([jsonString], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          
          const link = document.createElement('a');
          const safeName = data.project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
          link.download = `${safeName}_project_export.json`;
          link.href = url;
          
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          URL.revokeObjectURL(url);
      } catch (err) {
          console.error("Failed to export project", err);
          setError("Could not export the project. Please try again.");
          loggingService.logError(err, { action: 'handleExportProject', projectId });
      } finally {
          // Clear the loading state after the export is done or fails.
          setExportingProjectId(null);
      }
    }, 50); // A small delay ensures the render happens.
  }, [setError]);

  const handleImportProject = useCallback(async (file: File) => {
    if (!file) return;

    if (file.type !== 'application/json') {
      alert('Invalid file type. Please select a .json file.');
      return;
    }

    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          throw new Error('File is empty.');
        }
        const data = JSON.parse(text);

        // Robust validation
        if (!data || typeof data !== 'object' || !data.project || typeof data.project !== 'object' || !Array.isArray(data.images)) {
          throw new Error('Invalid project file format. The file must contain a "project" object and an "images" array.');
        }
        
        // Check for a key property to ensure it's likely our project file
        if (typeof data.project.name !== 'string' || typeof data.project.projectType !== 'string') {
           throw new Error('Project data is missing required fields (e.g., name, projectType).');
        }

        await dbService.importProject(data.project, data.images);
        
        // Refresh the project list from the DB
        await loadProjects();
        alert(`Project "${data.project.name}" imported successfully!`);

      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to parse or import the project file.');
        console.error("Import failed:", error);
        alert(`Error importing project: ${error.message}`);
        loggingService.logError(error, { action: 'handleImportProject' });
      }
    };

    reader.onerror = () => {
      const error = new Error("Failed to read the file.");
      console.error("File reading error:", reader.error);
      alert(error.message);
      loggingService.logError(error, { action: 'handleImportProject.reader.onerror' });
    };

    reader.readAsText(file);
  }, [loadProjects]);


  // --- Editor State and Handlers ---
  const updateActiveProject = useCallback((updates: Partial<Project>) => {
    setActiveProject(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      // Keep views array synchronized with top-level images
      if (updated.views && updated.views.length > 0) {
        const currentId = updated.activeViewId || (updated.projectType === 'interior' ? 'living' : 'front');
        updated.views = updated.views.map(v => {
          if (v.id === currentId) {
            return {
              ...v,
              originalImage: updated.originalImage,
              preparedImage: updated.preparedImage,
              generatedImage: updated.generatedImage,
              paintMask: updated.paintMask
            };
          }
          return v;
        });
      }
      return updated;
    });
  }, []);

  const handleSwitchView = useCallback((viewId: string) => {
    setActiveProject(prev => {
      if (!prev || !prev.views) return null;

      // 1. Sync current top-level images to current active view in the array
      const currentActiveId = prev.activeViewId || (prev.projectType === 'interior' ? 'living' : 'front');
      const updatedViews = prev.views.map(v => {
        if (v.id === currentActiveId) {
          return {
            ...v,
            originalImage: prev.originalImage,
            preparedImage: prev.preparedImage,
            generatedImage: prev.generatedImage,
            paintMask: prev.paintMask
          };
        }
        return v;
      });

      // 2. Find target view's data
      const targetView = updatedViews.find(v => v.id === viewId);
      if (!targetView) return prev;

      // 3. Update state with target view loaded into top-level fields
      return {
        ...prev,
        activeViewId: viewId,
        views: updatedViews,
        originalImage: targetView.originalImage,
        preparedImage: targetView.preparedImage,
        generatedImage: targetView.generatedImage,
        paintMask: targetView.paintMask,
        thumbnail: targetView.generatedImage || targetView.preparedImage || targetView.originalImage || prev.thumbnail
      };
    });
  }, []);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64Image = reader.result as string;
      if (activeProject) {
        const palettes = activeProject.projectType === 'interior' ? INTERIOR_PALETTES : EXTERIOR_PALETTES;
        updateActiveProject({ originalImage: base64Image, originalImageMimeType: file.type, thumbnail: base64Image, preparedImage: null, generatedImage: null, designImage: null, paintMask: null, selectedPaletteName: palettes[0].name, paintPrompt: '', designPrompt: '', designChatHistory: null, cleanupPrompt: '', activeTab: 'paint', paintMode: 'palette', customColors: { wall: '#F2F0E9', trim: '#343331', accent: '#8B4513' } });
        await dbService.addImage({ projectId: activeProject.id, base64: base64Image, sourceImageBase64: base64Image, type: 'upload', promptOrColor: 'Original Image', timestamp: Date.now() });
        await loadGalleryImages(activeProject.id);
      }
      setError(null);
      setDesignError(null);
    };
    reader.onerror = () => {
      const error = new Error("Failed to read the image file.");
      setError(error.message);
      loggingService.logError(error, { action: 'handleImageUpload.reader.onerror' });
    };
    reader.readAsDataURL(file);
  }, [activeProject, loadGalleryImages, updateActiveProject]);

  const handlePaletteSelect = useCallback((palette: PaintPalette) => {
    if (!activeProject) return;
    const { colors } = palette;
    let instructions: string[];
    if (activeProject.projectType === 'interior') {
        instructions = [`Apply a new paint scheme to this room.`, `Use '${colors.wall.name}' for the main walls.`, `Paint the ceiling, baseboards, and any window or door trim with '${colors.trim.name}'.`, `Use '${colors.accent.name}' for an accent wall if one is prominent or suitable.`];
    } else {
        instructions = [`Apply a new paint scheme to this house.`, `Use '${colors.wall.name}' for the main exterior walls.`, `Paint the window trim, fascia, and soffits with '${colors.trim.name}'.`, `The front door should be painted in '${colors.accent.name}'.`];
        if (colors.roof) instructions.push(`If a roof is clearly visible and can be repainted, color it with '${colors.roof.name}'.`);
    }
    const prompt = instructions.join(' ');
    updateActiveProject({ selectedPaletteName: palette.name, paintPrompt: prompt, activeTab: 'paint', paintMode: 'palette' });
  }, [activeProject, updateActiveProject]);

  const handleCustomColorChange = useCallback((newColors: { wall: string; trim: string; accent: string; }) => {
    if (!activeProject) return;
    const { wall, trim, accent } = newColors;
    const isValid = (c: string) => /^#[0-9a-fA-F]{6}$/i.test(c);
    let prompt = activeProject.paintPrompt || '';
    if (isValid(wall) && isValid(trim) && isValid(accent)) {
        let instructions: string[];
        if (activeProject.projectType === 'interior') {
            instructions = [`Apply a new paint scheme to this room.`, `Use the color with hex code '${wall}' for the main walls.`, `Paint the ceiling, baseboards, and any window or door trim with the color '${trim}'.`, `Use the color '${accent}' for an accent wall if one is prominent or suitable.`];
        } else {
            instructions = [`Apply a new paint scheme to this house.`, `Use the color with hex code '${wall}' for the main exterior walls.`, `Paint the window trim, fascia, and soffits with the color '${trim}'.`, `The front door should be painted in the color '${accent}'.`];
        }
        prompt = instructions.join(' ');
    }
    updateActiveProject({ customColors: newColors, paintPrompt: prompt, selectedPaletteName: null, paintMode: 'custom' });
  }, [activeProject, updateActiveProject]);

  const handleSwitchToPaletteMode = useCallback(() => {
    if (!activeProject) return;
    const palettes = activeProject.projectType === 'interior' ? INTERIOR_PALETTES : EXTERIOR_PALETTES;
    const currentPalette = palettes.find(p => p.name === activeProject.selectedPaletteName) || palettes[0];
    handlePaletteSelect(currentPalette);
  }, [activeProject, handlePaletteSelect]);

  const handleSwitchToCustomMode = useCallback(() => {
    if (!activeProject) return;
    handleCustomColorChange(activeProject.customColors);
  }, [activeProject, handleCustomColorChange]);

  const handleSwitchToInteractiveMode = useCallback(() => {
    updateActiveProject({ paintMode: 'interactive' });
  }, [updateActiveProject]);


  const handleApplyPaint = useCallback(async () => {
    if (!activeProject || !activeProject.originalImage || !activeProject.paintPrompt) { setError("Please provide painting instructions before applying paint."); return; }
    const sourceImage = activeProject.preparedImage || activeProject.originalImage;
    setIsLoading(true);
    setError(null);
    updateActiveProject({ generatedImage: null, activeTab: 'paint' });
    try {
      const base64Data = sourceImage.split(',')[1];
      const resultBase64 = await repaintImage(base64Data, 'image/png', activeProject.paintPrompt, activeProject.projectType, activeProject.paintMask);
      const newImageWithMime = `data:image/png;base64,${resultBase64}`;
      updateActiveProject({ generatedImage: newImageWithMime, thumbnail: newImageWithMime });
      await dbService.addImage({ projectId: activeProject.id, base64: newImageWithMime, sourceImageBase64: sourceImage, type: 'paint', promptOrColor: activeProject.selectedPaletteName ? `${activeProject.selectedPaletteName} Palette` : 'Custom Colors', timestamp: Date.now() });
      await loadGalleryImages(activeProject.id);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('An unknown error occurred.');
      setError(error.message);
      loggingService.logError(error, { action: 'handleApplyPaint', projectId: activeProject.id, paintMode: activeProject.paintMode });
    } finally { setIsLoading(false); }
  }, [activeProject, loadGalleryImages, updateActiveProject]);

  const handleSendDesignChatMessage = useCallback(async () => {
    if (!activeProject || !activeProject.designPrompt) { setDesignError("Please enter a design idea before generating."); return; }
    const sourceImage = activeProject.designImage || activeProject.generatedImage || activeProject.preparedImage || activeProject.originalImage;
    if (!sourceImage) return;
    updateActiveProject({ activeTab: 'design' });
    setIsDesignLoading(true);
    setDesignError(null);
    try {
        const base64Data = sourceImage.split(',')[1];
        const resultBase64 = await generateDesign(base64Data, 'image/png', activeProject.designPrompt, activeProject.projectType);
        const newImageWithMime = `data:image/png;base64,${resultBase64}`;
        const newChatItem: DesignChatMessage = { prompt: activeProject.designPrompt, image: newImageWithMime };
        const newHistory = [...(activeProject.designChatHistory || []), newChatItem];
        updateActiveProject({ designImage: newImageWithMime, designChatHistory: newHistory, designPrompt: '', thumbnail: newImageWithMime });
        await dbService.addImage({ projectId: activeProject.id, base64: newImageWithMime, sourceImageBase64: sourceImage, type: 'design', promptOrColor: activeProject.designPrompt, timestamp: Date.now() });
        await loadGalleryImages(activeProject.id);
    } catch (err) {
        const error = err instanceof Error ? err : new Error('An unknown error occurred.');
        setDesignError(error.message);
        loggingService.logError(error, { action: 'handleSendDesignChatMessage', projectId: activeProject.id });
    } finally { setIsDesignLoading(false); }
  }, [activeProject, loadGalleryImages, updateActiveProject]);

  const handleRemoveBackground = useCallback(async () => {
    if (!activeProject || !activeProject.originalImage || !activeProject.originalImageMimeType) return;
    setIsRemovingBackground(true);
    setError(null);
    setDesignError(null);
    try {
        const base64Data = activeProject.originalImage.split(',')[1];
        const resultBase64 = await removeBackground(base64Data, activeProject.originalImageMimeType);
        const newImageWithMime = `data:image/png;base64,${resultBase64}`;
        updateActiveProject({ originalImage: newImageWithMime, originalImageMimeType: 'image/png', thumbnail: newImageWithMime, preparedImage: null, generatedImage: null, designImage: null });
    } catch (err) {
        const error = err instanceof Error ? err : new Error('An unknown error occurred during background removal.');
        setError(error.message);
        loggingService.logError(error, { action: 'handleRemoveBackground', projectId: activeProject.id });
    } finally { setIsRemovingBackground(false); }
  }, [activeProject, updateActiveProject]);
  
  const handlePrepareWalls = useCallback(async () => {
    if (!activeProject || !activeProject.originalImage || !activeProject.originalImageMimeType) return;
    updateActiveProject({ activeTab: 'prepare' });
    setIsPreparingWalls(true);
    setError(null);
    setDesignError(null);
    try {
        const base64Data = activeProject.originalImage.split(',')[1];
        const resultBase64 = await prepareWalls(base64Data, activeProject.originalImageMimeType, activeProject.cleanupPrompt, activeProject.projectType);
        const newImageWithMime = `data:image/png;base64,${resultBase64}`;
        updateActiveProject({ preparedImage: newImageWithMime, generatedImage: null, designImage: null, thumbnail: newImageWithMime });
        await dbService.addImage({ projectId: activeProject.id, base64: newImageWithMime, sourceImageBase64: activeProject.originalImage, type: 'prepare', promptOrColor: activeProject.cleanupPrompt || 'Standard preparation', timestamp: Date.now() });
        await loadGalleryImages(activeProject.id);
    } catch (err) {
        const error = err instanceof Error ? err : new Error('An unknown error occurred during wall preparation.');
        setError(error.message);
        loggingService.logError(error, { action: 'handlePrepareWalls', projectId: activeProject.id });
    } finally { setIsPreparingWalls(false); }
  }, [activeProject, loadGalleryImages, updateActiveProject]);

  const handleDetectLayout = useCallback(async () => {
    if (!activeProject || !activeProject.originalImage) return;
    setIsDetectingLayout(true);
    setError(null);
    try {
      const sourceImage = activeProject.preparedImage || activeProject.originalImage;
      const mimeType = activeProject.originalImageMimeType || 'image/png';
      const result = await detectLayout(sourceImage, mimeType, activeProject.projectType);
      
      updateActiveProject({
        detectedLayout: result,
        paintedLayoutColors: {}
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to detect layout. Please try again.');
      setError(error.message);
      loggingService.logError(error, { action: 'handleDetectLayout', projectId: activeProject.id });
    } finally {
      setIsDetectingLayout(false);
    }
  }, [activeProject, updateActiveProject]);

  const handleDeleteImage = useCallback(async (id: number) => {
    if (!activeProject) return;
    if (window.confirm('Are you sure you want to delete this creation? This cannot be undone.')) {
      try {
        await dbService.deleteImage(id);
        const images = await dbService.getImagesForProject(activeProject.id);
        setGalleryImages(images);
        const newThumbnail = images.length > 0 ? images[0].base64 : activeProject.originalImage;
        updateActiveProject({ thumbnail: newThumbnail });
        if (viewingImage?.id === id) setViewingImage(null);
      } catch (err) {
          setError('Could not delete the image. Please try again.');
          loggingService.logError(err, { action: 'handleDeleteImage', imageId: id, projectId: activeProject.id });
      }
    }
  }, [activeProject, viewingImage, updateActiveProject]);

  const handleReuseImage = useCallback((image: GalleryImage) => setImageToReuse(image), []);

  const executeReuseImage = useCallback(() => {
    if (!imageToReuse || !activeProject) return;
    const palettes = activeProject.projectType === 'interior' ? INTERIOR_PALETTES : EXTERIOR_PALETTES;
    updateActiveProject({ originalImage: imageToReuse.base64, originalImageMimeType: 'image/png', thumbnail: imageToReuse.base64, preparedImage: null, generatedImage: null, designImage: null, designChatHistory: null, paintMask: null, selectedPaletteName: palettes?.[0].name, paintPrompt: '', designPrompt: '', cleanupPrompt: '', activeTab: 'paint' });
    setError(null);
    setDesignError(null);
    setImageToReuse(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [imageToReuse, activeProject, updateActiveProject]);

  const handleUseAsSource = useCallback(async (imageSrc: string) => {
    if (!activeProject) return;
    const palettes = activeProject.projectType === 'interior' ? INTERIOR_PALETTES : EXTERIOR_PALETTES;
    updateActiveProject({
      originalImage: imageSrc,
      originalImageMimeType: 'image/png',
      thumbnail: imageSrc,
      preparedImage: null,
      generatedImage: null,
      designImage: null,
      designChatHistory: null,
      paintMask: null,
      selectedPaletteName: palettes?.[0]?.name || null,
      paintPrompt: '',
      designPrompt: '',
      cleanupPrompt: '',
      activeTab: 'paint'
    });
    setError(null);
    setDesignError(null);
    try {
      await dbService.addImage({
        projectId: activeProject.id,
        base64: imageSrc,
        sourceImageBase64: imageSrc,
        type: 'upload',
        promptOrColor: 'Set as Source',
        timestamp: Date.now()
      });
      await loadGalleryImages(activeProject.id);
    } catch (err) {
      console.error("Failed to add set source image to DB", err);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeProject, updateActiveProject, loadGalleryImages]);

  const handleAssignImageToView = useCallback((viewId: string, base64: string) => {
    setActiveProject(prev => {
      if (!prev || !prev.views) return null;
      const updatedViews = prev.views.map(v => {
        if (v.id === viewId) {
          return {
            ...v,
            originalImage: base64,
            preparedImage: null,
            generatedImage: null,
            paintMask: null
          };
        }
        return v;
      });

      const currentActiveId = prev.activeViewId || (prev.projectType === 'interior' ? 'living' : 'front');
      const isTargetActive = viewId === currentActiveId;

      return {
        ...prev,
        views: updatedViews,
        originalImage: isTargetActive ? base64 : prev.originalImage,
        preparedImage: isTargetActive ? null : prev.preparedImage,
        generatedImage: isTargetActive ? null : prev.generatedImage,
        paintMask: isTargetActive ? null : prev.paintMask,
        thumbnail: isTargetActive ? base64 : prev.thumbnail
      };
    });
  }, []);
  
  const handleSuggestDesign = useCallback(() => {
    if (!activeProject) return;
    // FIX: Corrected the source for design suggestions from paint palettes to the appropriate design suggestion arrays.
    const suggestions = activeProject.projectType === 'interior' ? INTERIOR_DESIGN_SUGGESTIONS : EXTERIOR_DESIGN_SUGGESTIONS;
    const randomIndex = Math.floor(Math.random() * suggestions.length);
    updateActiveProject({ designPrompt: suggestions[randomIndex] });
  }, [activeProject, updateActiveProject]);

  const isAnyLoading = useMemo(() => isLoading || isDesignLoading || isRemovingBackground || isPreparingWalls || isDetectingLayout, [isLoading, isDesignLoading, isRemovingBackground, isPreparingWalls, isDetectingLayout]);

  // Memoize the context value to prevent unnecessary re-renders
  const value = useMemo(() => ({
    isDbInitialized, projects, activeProject, galleryImages, viewingImage, isLoading, isDesignLoading,
    isRemovingBackground, isPreparingWalls, isDetectingLayout, error, designError, isCreateModalOpen, projectToDelete,
    imageToReuse, isMaskEditorOpen, isTourActive, isAnyLoading, exportingProjectId,
    selectedLayoutSectionId, setSelectedLayoutSectionId,
    setIsCreateModalOpen, setIsMaskEditorOpen, setIsTourActive, setViewingImage,
    loadProjects, loadGalleryImages, handleCreateProject, executeCreateProject, handleLoadProject,
    handleBackToProjects, handleDeleteProject, executeDeleteProject, closeDeleteConfirmation: () => setProjectToDelete(null),
    handleRenameProject, handleExportProject, handleImportProject, updateActiveProject, handleSwitchView, handleImageUpload, handlePaletteSelect,
    handleCustomColorChange, handleSwitchToPaletteMode, handleSwitchToCustomMode, handleSwitchToInteractiveMode, handleApplyPaint,
    handleSendDesignChatMessage, handleRemoveBackground, handlePrepareWalls, handleDetectLayout, handleDeleteImage,
    handleReuseImage, executeReuseImage, closeReuseConfirmation: () => setImageToReuse(null),
    handleUseAsSource,
    handleAssignImageToView,
    handleSuggestDesign,
  }), [
      isDbInitialized, projects, activeProject, galleryImages, viewingImage, isLoading, isDesignLoading,
      isRemovingBackground, isPreparingWalls, isDetectingLayout, error, designError, isCreateModalOpen, projectToDelete,
      imageToReuse, isMaskEditorOpen, isTourActive, isAnyLoading, exportingProjectId,
      selectedLayoutSectionId,
      loadProjects, loadGalleryImages, executeCreateProject, handleLoadProject,
      handleBackToProjects, executeDeleteProject,
      handleRenameProject, handleExportProject, handleImportProject, updateActiveProject, handleSwitchView, handleImageUpload, handlePaletteSelect,
      handleCustomColorChange, handleSwitchToPaletteMode, handleSwitchToCustomMode, handleSwitchToInteractiveMode, handleApplyPaint,
      handleSendDesignChatMessage, handleRemoveBackground, handlePrepareWalls, handleDetectLayout, handleDeleteImage,
      handleReuseImage, executeReuseImage, handleUseAsSource, handleAssignImageToView, handleSuggestDesign,
      setError
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Create a custom hook for easy consumption
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
