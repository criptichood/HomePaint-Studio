import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { getClosestPaintMatches } from '../lib/paintBrands';
import { estimateProjectDimensions, syncMultiViewDimensionsWithAI } from '../services/geminiService';
import { ColorSegment, BreakdownItem } from '../types';

interface PrepTask {
  id: string;
  name: string;
  baseCost: number;
  laborHours: number;
  description: string;
}

const PREP_TASKS: PrepTask[] = [
  {
    id: 'scraping',
    name: 'Scrape Loose Paint',
    baseCost: 35,
    laborHours: 2.5,
    description: 'Scrapes away peeling, bubbling, or flaking old coatings.'
  },
  {
    id: 'patching',
    name: 'Patch Holes & Cracks',
    baseCost: 20,
    laborHours: 2.0,
    description: 'Spackles, plasters, or applies joint compound to fill holes.'
  },
  {
    id: 'sanding',
    name: 'Sanding & Smoothing',
    baseCost: 15,
    laborHours: 1.5,
    description: 'Sands all surfaces flat to ensure maximum topcoat adhesion.'
  },
  {
    id: 'caulking',
    name: 'Caulk Joints & Trim Gaps',
    baseCost: 25,
    laborHours: 1.0,
    description: 'Applies flexible paintable caulk along baseboards and molding.'
  },
  {
    id: 'masking',
    name: 'Tape & Mask Areas',
    baseCost: 30,
    laborHours: 1.5,
    description: 'Precision applies high-grade painter\'s tape and drop cloths.'
  },
  {
    id: 'priming',
    name: 'Apply High-Bond Primer',
    baseCost: 75,
    laborHours: 3.5,
    description: 'Base coat to seal raw drywall, patches, or mask deep colors.'
  }
];

const SHEEN_DESCRIPTIONS: Record<string, string> = {
  'Flat / Matte': 'Non-reflective velvet finish, best for ceilings and low-traffic walls.',
  'Eggshell': 'Soft, low-sheen velvet look. Easy to wipe, standard for bedrooms.',
  'Satin': 'Slightly reflective pearl sheen. Extremely durable, ideal for halls & kitchens.',
  'Semi-Gloss': 'Sleek reflection, highly durable and scrubbable. Best for doors and trim.',
  'High-Gloss': 'Brilliant glass-like shine, maximum moisture block. Highlights details.'
};

interface EstimatorState {
  useMultiViewCalculations?: boolean;
  viewDimensions?: Record<string, {
    wallLength: number;
    wallHeight: number;
    doorsCount: number;
    windowsCount: number;
  }>;
  wallLength: number;
  wallHeight: number;
  numWalls: number;
  doorsCount: number;
  windowsCount: number;
  coats: number;
  coveragePerGallon: number;
  costPerGallonWall: number;
  costPerGallonTrim: number;
  costPerGallonAccent: number;
  laborRatePerHour: number;
  laborHoursEstimated: number;
  taxRate: number;
  markupPercent: number;
  notes: string;
  clientName?: string;
  clientPhone?: string;
  clientAddress?: string;
  wallSheen?: string;
  trimSheen?: string;
  accentSheen?: string;
  wallCondition?: string;
  selectedPrepTasks?: string[];
  signatureData?: string;
  colorSegments?: ColorSegment[];
  breakdownItems?: BreakdownItem[];
  consistencyNotes?: string;
  overlappingElements?: string[];
}

const DEFAULT_ESTIMATOR_STATE: EstimatorState = {
  useMultiViewCalculations: true,
  viewDimensions: {
    front: { wallLength: 20, wallHeight: 10, doorsCount: 1, windowsCount: 2 },
    back: { wallLength: 20, wallHeight: 10, doorsCount: 1, windowsCount: 2 },
    left: { wallLength: 15, wallHeight: 10, doorsCount: 0, windowsCount: 1 },
    right: { wallLength: 15, wallHeight: 10, doorsCount: 0, windowsCount: 1 },
    living: { wallLength: 16, wallHeight: 9, doorsCount: 1, windowsCount: 2 },
    bedroom: { wallLength: 14, wallHeight: 9, doorsCount: 1, windowsCount: 1 },
    kitchen: { wallLength: 12, wallHeight: 9, doorsCount: 0, windowsCount: 1 },
    entrance: { wallLength: 10, wallHeight: 9, doorsCount: 1, windowsCount: 0 },
  },
  wallLength: 20,
  wallHeight: 10,
  numWalls: 4,
  doorsCount: 2,
  windowsCount: 4,
  coats: 2,
  coveragePerGallon: 350,
  costPerGallonWall: 45,
  costPerGallonTrim: 55,
  costPerGallonAccent: 60,
  laborRatePerHour: 50,
  laborHoursEstimated: 16,
  taxRate: 8.5,
  markupPercent: 15,
  notes: 'Estimate includes all surface preparation, priming, paint application, and workspace cleanup.',
  clientName: '',
  clientPhone: '',
  clientAddress: '',
  wallSheen: 'Satin',
  trimSheen: 'Semi-Gloss',
  accentSheen: 'Eggshell',
  wallCondition: 'Good',
  selectedPrepTasks: ['masking', 'patching'],
  signatureData: '',
};

const getInitialColorSegments = (activeProject: any, state: any): ColorSegment[] => {
  const activeColors = activeProject?.customColors || { wall: '#F2F0E9', trim: '#343331', accent: '#8B4513' };
  return [
    {
      id: 'wall',
      name: 'Wall Color',
      hex: activeColors.wall || '#F2F0E9',
      sheen: state.wallSheen || 'Satin',
      costPerGallon: state.costPerGallonWall || 45,
      areaPercentage: 100
    },
    {
      id: 'trim',
      name: 'Trim Color',
      hex: activeColors.trim || '#343331',
      sheen: state.trimSheen || 'Semi-Gloss',
      costPerGallon: state.costPerGallonTrim || 55,
      areaPercentage: 15
    },
    {
      id: 'accent',
      name: 'Accent Color',
      hex: activeColors.accent || '#8B4513',
      sheen: state.accentSheen || 'Eggshell',
      costPerGallon: state.costPerGallonAccent || 60,
      areaPercentage: 10
    }
  ];
};

const generateAutoBreakdownItems = (
  netArea: number,
  coats: number,
  coveragePerGallon: number,
  colorSegments: ColorSegment[],
  selectedPrepTasks: string[],
  laborHoursEstimated: number,
  laborRatePerHour: number
): BreakdownItem[] => {
  const items: BreakdownItem[] = [];

  // 1. Add paint materials from color segments
  colorSegments.forEach(seg => {
    const segArea = netArea * (seg.areaPercentage / 100) * coats;
    const gallons = Math.max(1, Math.ceil(segArea / coveragePerGallon));
    items.push({
      id: `paint_${seg.id}`,
      type: 'material',
      name: `${seg.name} Paint (${seg.sheen})`,
      quantity: gallons,
      unit: 'gal',
      unitCost: seg.costPerGallon,
      totalCost: gallons * seg.costPerGallon,
      isAuto: true
    });
  });

  // 2. Prep Materials and Labor
  const activePrepDetails = PREP_TASKS.filter(task => selectedPrepTasks?.includes(task.id));
  activePrepDetails.forEach(task => {
    if (task.baseCost > 0) {
      items.push({
        id: `prep_material_${task.id}`,
        type: 'material',
        name: `${task.name} Materials`,
        quantity: 1,
        unit: 'lot',
        unitCost: task.baseCost,
        totalCost: task.baseCost,
        isAuto: true
      });
    }
    if (task.laborHours > 0) {
      items.push({
        id: `prep_labor_${task.id}`,
        type: 'labor',
        name: `${task.name} Labor`,
        quantity: task.laborHours,
        unit: 'hrs',
        unitCost: laborRatePerHour,
        totalCost: task.laborHours * laborRatePerHour,
        isAuto: true
      });
    }
  });

  // 3. Base Paint Labor
  if (laborHoursEstimated > 0) {
    items.push({
      id: 'base_labor',
      type: 'labor',
      name: 'Base Paint Labor',
      quantity: laborHoursEstimated,
      unit: 'hrs',
      unitCost: laborRatePerHour,
      totalCost: laborHoursEstimated * laborRatePerHour,
      isAuto: true
    });
  }

  return items;
};

export const PaintEstimator: React.FC = () => {
  const { activeProject, updateActiveProject } = useAppContext();
  const isInterior = activeProject?.projectType === 'interior';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Load initial state from active project estimator data or fallback to defaults
  const [state, setState] = useState<EstimatorState>(() => {
    let baseState = DEFAULT_ESTIMATOR_STATE;
    if (activeProject?.estimator) {
      baseState = { ...DEFAULT_ESTIMATOR_STATE, ...activeProject.estimator };
    }
    
    // Initialize colorSegments if not present
    if (!baseState.colorSegments) {
      baseState.colorSegments = getInitialColorSegments(activeProject, baseState);
    }
    
    // Initialize breakdownItems if not present
    if (!baseState.breakdownItems || baseState.breakdownItems.length === 0) {
      const grossArea = baseState.wallLength * baseState.wallHeight * baseState.numWalls;
      const doorsArea = baseState.doorsCount * 21;
      const windowsArea = baseState.windowsCount * 15;
      const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
      
      baseState.breakdownItems = generateAutoBreakdownItems(
        netArea,
        baseState.coats,
        baseState.coveragePerGallon,
        baseState.colorSegments,
        baseState.selectedPrepTasks || [],
        baseState.laborHoursEstimated,
        baseState.laborRatePerHour
      );
    }
    
    return baseState;
  });

  const [isSaved, setIsSaved] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isSyncingViews, setIsSyncingViews] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [activeStep, setActiveStep] = useState(0);

  const handleAIMultiViewSync = async () => {
    if (!activeProject) return;
    setIsSyncingViews(true);
    setSyncStatus('Gathering project views...');
    
    try {
      const viewsToAnalyze: { id: string; name: string; base64: string; mimeType: string }[] = [];
      
      if (activeProject.views && activeProject.views.length > 0) {
        activeProject.views.forEach(v => {
          if (v.originalImage) {
            viewsToAnalyze.push({
              id: v.id,
              name: v.name,
              base64: v.originalImage,
              mimeType: 'image/png'
            });
          }
        });
      }
      
      if (viewsToAnalyze.length === 0 && activeProject.originalImage) {
        viewsToAnalyze.push({
          id: activeProject.activeViewId || (isInterior ? 'living' : 'front'),
          name: isInterior ? 'Main Room' : 'Front View',
          base64: activeProject.originalImage,
          mimeType: activeProject.originalImageMimeType || 'image/png'
        });
      }
      
      if (viewsToAnalyze.length === 0) {
        alert('Please upload at least one image/view first to use AI Sync.');
        setIsSyncingViews(false);
        return;
      }
      
      setSyncStatus('Analyzing adjacent perspectives with Gemini multimodal vision...');
      const result = await syncMultiViewDimensionsWithAI(viewsToAnalyze, activeProject.projectType);
      
      setSyncStatus('Harmonizing overlapping elements and aligning eave depths...');
      
      setState(prev => {
        const newState = {
          ...prev,
          viewDimensions: result.viewDimensions,
          consistencyNotes: result.consistencyNotes,
          overlappingElements: result.overlappingElements
        };
        
        const activeViewIds = isInterior 
          ? ['living', 'bedroom', 'kitchen', 'entrance']
          : ['front', 'back', 'left', 'right'];
          
        let totalNetArea = 0;
        activeViewIds.forEach(viewId => {
          const v = newState.viewDimensions?.[viewId] || { wallLength: 0, wallHeight: 0, doorsCount: 0, windowsCount: 0 };
          const gross = v.wallLength * v.wallHeight;
          const doors = v.doorsCount * 21;
          const windows = v.windowsCount * 15;
          totalNetArea += Math.max(0, gross - doors - windows);
        });
        
        newState.breakdownItems = generateAutoBreakdownItems(
          totalNetArea,
          newState.coats,
          newState.coveragePerGallon,
          newState.colorSegments || getInitialColorSegments(activeProject, newState),
          newState.selectedPrepTasks || [],
          newState.laborHoursEstimated,
          newState.laborRatePerHour
        );
        
        return newState;
      });
      
      setIsSaved(false);
      setSyncStatus('');
    } catch (err) {
      console.error("Multi-view sync error:", err);
      alert('Failed to synchronize views. Please adjust measurements manually.');
    } finally {
      setIsSyncingViews(false);
    }
  };

  const handleAIEstimate = async () => {
    if (!activeProject?.originalImage) return;
    setIsEstimating(true);
    try {
      const parts = activeProject.originalImage.split(',');
      const base64Data = parts[1];
      const mimeType = activeProject.originalImageMimeType || 'image/png';
      
      const result = await estimateProjectDimensions(base64Data, mimeType, activeProject.projectType);
      
      setState(prev => {
        const newState = {
          ...prev,
          wallLength: result.wallLength,
          wallHeight: result.wallHeight,
          numWalls: result.numWalls,
          doorsCount: result.doorsCount,
          windowsCount: result.windowsCount,
          wallCondition: result.wallCondition,
          notes: result.notes
        };
        
        let prepTasks: string[] = [];
        if (result.wallCondition === 'Excellent') {
          prepTasks = ['masking'];
        } else if (result.wallCondition === 'Good') {
          prepTasks = ['masking', 'patching'];
        } else if (result.wallCondition === 'Fair') {
          prepTasks = ['masking', 'patching', 'sanding'];
        } else if (result.wallCondition === 'Poor') {
          prepTasks = ['scraping', 'patching', 'sanding', 'caulking', 'masking', 'priming'];
        }
        newState.selectedPrepTasks = prepTasks;
        
        // Re-generate breakdown items when dimensions are updated by AI
        const grossArea = newState.wallLength * newState.wallHeight * newState.numWalls;
        const doorsArea = newState.doorsCount * 21;
        const windowsArea = newState.windowsCount * 15;
        const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
        
        newState.breakdownItems = generateAutoBreakdownItems(
          netArea,
          newState.coats,
          newState.coveragePerGallon,
          newState.colorSegments || getInitialColorSegments(activeProject, newState),
          newState.selectedPrepTasks,
          newState.laborHoursEstimated,
          newState.laborRatePerHour
        );
        
        return newState;
      });
      setIsSaved(false);
    } catch (err) {
      console.error(err);
      alert('Failed to analyze the photo. Please enter your dimensions manually.');
    } finally {
      setIsEstimating(false);
    }
  };

  // Sync state with active project if estimator changes externally
  useEffect(() => {
    if (activeProject?.estimator) {
      setState(prev => {
        const baseState = { ...DEFAULT_ESTIMATOR_STATE, ...activeProject.estimator };
        if (!baseState.colorSegments) {
          baseState.colorSegments = getInitialColorSegments(activeProject, baseState);
        }
        if (!baseState.breakdownItems || baseState.breakdownItems.length === 0) {
          const grossArea = baseState.wallLength * baseState.wallHeight * baseState.numWalls;
          const doorsArea = baseState.doorsCount * 21;
          const windowsArea = baseState.windowsCount * 15;
          const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
          
          baseState.breakdownItems = generateAutoBreakdownItems(
            netArea,
            baseState.coats,
            baseState.coveragePerGallon,
            baseState.colorSegments,
            baseState.selectedPrepTasks || [],
            baseState.laborHoursEstimated,
            baseState.laborRatePerHour
          );
        }
        return baseState;
      });
    } else {
      // Empty/new estimator initialization
      setState(prev => {
        const baseState = { ...DEFAULT_ESTIMATOR_STATE };
        baseState.colorSegments = getInitialColorSegments(activeProject, baseState);
        
        const grossArea = baseState.wallLength * baseState.wallHeight * baseState.numWalls;
        const doorsArea = baseState.doorsCount * 21;
        const windowsArea = baseState.windowsCount * 15;
        const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
        
        baseState.breakdownItems = generateAutoBreakdownItems(
          netArea,
          baseState.coats,
          baseState.coveragePerGallon,
          baseState.colorSegments,
          baseState.selectedPrepTasks || [],
          baseState.laborHoursEstimated,
          baseState.laborRatePerHour
        );
        return baseState;
      });
    }
  }, [activeProject?.id]);

  // Load signature on mount or project change if it exists
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (state.signatureData) {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0);
          };
          img.src = state.signatureData;
        }
      }
    }
  }, [state.signatureData, activeProject?.id, activeStep]);

  const handleChange = (field: keyof EstimatorState, value: any) => {
    setIsSaved(false);
    setState(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleColorSegmentChange = (id: string, field: keyof ColorSegment, value: any) => {
    setIsSaved(false);
    setState(prev => {
      const updatedSegments = (prev.colorSegments || []).map(seg => {
        if (seg.id === id) {
          return { ...seg, [field]: value };
        }
        return seg;
      });

      const updatedState = { ...prev, colorSegments: updatedSegments };
      const changedSeg = updatedSegments.find(s => s.id === id);
      if (changedSeg) {
        if (id === 'wall') {
          if (field === 'sheen') updatedState.wallSheen = value;
          if (field === 'costPerGallon') updatedState.costPerGallonWall = value;
        } else if (id === 'trim') {
          if (field === 'sheen') updatedState.trimSheen = value;
          if (field === 'costPerGallon') updatedState.costPerGallonTrim = value;
        } else if (id === 'accent') {
          if (field === 'sheen') updatedState.accentSheen = value;
          if (field === 'costPerGallon') updatedState.costPerGallonAccent = value;
        }
      }
      return updatedState;
    });
  };

  const addColorSegment = () => {
    setIsSaved(false);
    setState(prev => {
      const newId = `custom_${Date.now()}`;
      const newSegment: ColorSegment = {
        id: newId,
        name: `Accent ${((prev.colorSegments || []).length - 1) || 2} Color`,
        hex: '#3b82f6',
        sheen: 'Satin',
        costPerGallon: 50,
        areaPercentage: 10
      };
      return {
        ...prev,
        colorSegments: [...(prev.colorSegments || []), newSegment]
      };
    });
  };

  const deleteColorSegment = (id: string) => {
    setIsSaved(false);
    setState(prev => ({
      ...prev,
      colorSegments: (prev.colorSegments || []).filter(seg => seg.id !== id)
    }));
  };

  const handleBreakdownItemChange = (id: string, field: keyof BreakdownItem, value: any) => {
    setIsSaved(false);
    setState(prev => {
      const updatedItems = (prev.breakdownItems || []).map(item => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          const qty = field === 'quantity' ? Number(value) : updated.quantity;
          const cost = field === 'unitCost' ? Number(value) : updated.unitCost;
          updated.totalCost = qty * cost;
          return updated;
        }
        return item;
      });
      return {
        ...prev,
        breakdownItems: updatedItems
      };
    });
  };

  const addBreakdownItem = (type: 'material' | 'labor') => {
    setIsSaved(false);
    setState(prev => {
      const newItem: BreakdownItem = {
        id: `item_${Date.now()}`,
        type,
        name: type === 'material' ? 'Custom Material' : 'Custom Labor',
        quantity: 1,
        unit: type === 'material' ? 'pcs' : 'hrs',
        unitCost: type === 'material' ? 25 : prev.laborRatePerHour,
        totalCost: type === 'material' ? 25 : prev.laborRatePerHour
      };
      return {
        ...prev,
        breakdownItems: [...(prev.breakdownItems || []), newItem]
      };
    });
  };

  const deleteBreakdownItem = (id: string) => {
    setIsSaved(false);
    setState(prev => ({
      ...prev,
      breakdownItems: (prev.breakdownItems || []).filter(item => item.id !== id)
    }));
  };

  const handleRecalculateBreakdown = () => {
    setIsSaved(false);
    setState(prev => {
      const activeViewIds = isInterior 
        ? ['living', 'bedroom', 'kitchen', 'entrance']
        : ['front', 'back', 'left', 'right'];

      let grossArea = 0;
      let doorsCount = 0;
      let windowsCount = 0;

      if (prev.useMultiViewCalculations && prev.viewDimensions) {
        activeViewIds.forEach(viewId => {
          const v = prev.viewDimensions?.[viewId] || { wallLength: 0, wallHeight: 0, doorsCount: 0, windowsCount: 0 };
          grossArea += v.wallLength * v.wallHeight;
          doorsCount += v.doorsCount;
          windowsCount += v.windowsCount;
        });
      } else {
        grossArea = prev.wallLength * prev.wallHeight * prev.numWalls;
        doorsCount = prev.doorsCount;
        windowsCount = prev.windowsCount;
      }

      const doorsArea = doorsCount * 21;
      const windowsArea = windowsCount * 15;
      const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
      
      const newItems = generateAutoBreakdownItems(
        netArea,
        prev.coats,
        prev.coveragePerGallon,
        prev.colorSegments || [],
        prev.selectedPrepTasks || [],
        prev.laborHoursEstimated,
        prev.laborRatePerHour
      );
      return {
        ...prev,
        breakdownItems: newItems
      };
    });
  };

  const handleWallConditionChange = (condition: string) => {
    let prepTasks: string[] = [];
    if (condition === 'Excellent') {
      prepTasks = ['masking'];
    } else if (condition === 'Good') {
      prepTasks = ['masking', 'patching'];
    } else if (condition === 'Fair') {
      prepTasks = ['masking', 'patching', 'sanding'];
    } else if (condition === 'Poor') {
      prepTasks = ['scraping', 'patching', 'sanding', 'caulking', 'masking', 'priming'];
    }
    setIsSaved(false);
    setState(prev => ({
      ...prev,
      wallCondition: condition,
      selectedPrepTasks: prepTasks
    }));
  };

  const togglePrepTask = (taskId: string) => {
    setIsSaved(false);
    const currentTasks = state.selectedPrepTasks || [];
    const updatedTasks = currentTasks.includes(taskId)
      ? currentTasks.filter(id => id !== taskId)
      : [...currentTasks, taskId];
    handleChange('selectedPrepTasks', updatedTasks);
  };

  // Surface Area Calculations
  const activeViewIds = isInterior 
    ? ['living', 'bedroom', 'kitchen', 'entrance']
    : ['front', 'back', 'left', 'right'];

  let grossArea = 0;
  let doorsCount = 0;
  let windowsCount = 0;

  if (state.useMultiViewCalculations && state.viewDimensions) {
    activeViewIds.forEach(viewId => {
      const v = state.viewDimensions?.[viewId] || { wallLength: 0, wallHeight: 0, doorsCount: 0, windowsCount: 0 };
      grossArea += v.wallLength * v.wallHeight;
      doorsCount += v.doorsCount;
      windowsCount += v.windowsCount;
    });
  } else {
    grossArea = state.wallLength * state.wallHeight * state.numWalls;
    doorsCount = state.doorsCount;
    windowsCount = state.windowsCount;
  }

  const doorsArea = doorsCount * 21; // 21 sq ft per door
  const windowsArea = windowsCount * 15; // 15 sq ft per window
  const netArea = Math.max(0, grossArea - doorsArea - windowsArea);
  
  // Total area to paint based on number of coats
  const totalPaintArea = netArea * state.coats;
  
  // Gallons calculations
  const wallGallons = Math.ceil(totalPaintArea / state.coveragePerGallon);
  // Assume trim is 15% of the main wall paint area for a standard room/house
  const trimArea = netArea * 0.15 * state.coats;
  const trimGallons = Math.max(1, Math.ceil(trimArea / state.coveragePerGallon));
  // Assume accent is 10% of main wall area
  const accentArea = netArea * 0.10 * state.coats;
  const accentGallons = Math.max(1, Math.ceil(accentArea / state.coveragePerGallon));

  // Prep Task Addons
  const activePrepDetails = PREP_TASKS.filter(task => state.selectedPrepTasks?.includes(task.id));
  const prepMaterialCost = activePrepDetails.reduce((sum, task) => sum + task.baseCost, 0);
  const prepLaborHours = activePrepDetails.reduce((sum, task) => sum + task.laborHours, 0);

  // Paint Material Costs & Labor Costs computed directly from live-editable breakdownItems
  const materialSubtotal = (state.breakdownItems || []).reduce((sum, item) => item.type === 'material' ? sum + item.totalCost : sum, 0);
  const laborCost = (state.breakdownItems || []).reduce((sum, item) => item.type === 'labor' ? sum + item.totalCost : sum, 0);
  const totalLaborHours = (state.breakdownItems || []).reduce((sum, item) => item.type === 'labor' && item.unit === 'hrs' ? sum + item.quantity : sum, 0);

  // Subtotal before markup & tax
  const subtotal = materialSubtotal + laborCost;

  // Markup
  const markupAmount = (subtotal * state.markupPercent) / 100;
  const subtotalWithMarkup = subtotal + markupAmount;

  // Tax
  const taxAmount = (subtotalWithMarkup * state.taxRate) / 100;

  // Grand Total
  const grandTotal = subtotalWithMarkup + taxAmount;

  const handleSave = () => {
    if (!activeProject) return;
    updateActiveProject({
      estimator: state
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Canvas Drawing Methods for Signature
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a'; // Deep indigo slate color

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
    
    if ('touches' in e) {
      e.preventDefault();
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveSignature();
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    handleChange('signatureData', '');
  };

  const saveSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    // Directly set in state & update project locally to keep in sync
    setIsSaved(false);
    setState(prev => ({ ...prev, signatureData: dataUrl }));
  };

  // Get current active project colors for swatch preview
  const activeColors = activeProject?.customColors || { wall: '#F2F0E9', trim: '#343331', accent: '#8B4513' };

  // Calculate matching commercial paint options
  const wallMatch = getClosestPaintMatches(activeColors.wall, 1)[0];
  const trimMatch = getClosestPaintMatches(activeColors.trim, 1)[0];
  const accentMatch = getClosestPaintMatches(activeColors.accent, 1)[0];

  const activeImageSrc = activeProject?.generatedImage || activeProject?.preparedImage || activeProject?.originalImage || '';

  return (
    <div className="bg-white rounded-xl shadow border border-gray-100 p-6 space-y-8 print:border-none print:shadow-none print:p-0">
      
      {/* Header with actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 pb-4 gap-4 print:hidden">
        <div>
          <h3 className="text-xl font-bold text-gray-800">Contractor Estimator Suite</h3>
          <p className="text-sm text-gray-500">Calculate paint coverage, paint sheens, prep requirements, and generate contract quotes.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto flex-wrap">
          <button
            onClick={handleAIEstimate}
            disabled={isEstimating || !activeProject?.originalImage}
            className="flex-1 sm:flex-none bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed py-2 px-4 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {isEstimating ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Analyzing Photo...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                </svg>
                ✨ AI Estimate from Photo
              </>
            )}
          </button>
          <button
            onClick={handleSave}
            className={`flex-1 sm:flex-none py-2 px-4 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
              isSaved 
                ? 'bg-green-600 text-white' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isSaved ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                Saved!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"></path></svg>
                Save Estimate
              </>
            )}
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 sm:flex-none bg-gray-100 text-gray-700 hover:bg-gray-200 py-2 px-4 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-3a2 2 0 00-2-2H9a2 2 0 00-2 2v3a2 2 0 002 2zm5-17V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            Print Contract Quote
          </button>
        </div>
      </div>

      {/* Estimator Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:block">
        
        {/* Input Form Column (Left) */}
        <div className="lg:col-span-7 space-y-6 print:hidden">
          
          {/* Visual Source Image Preview with CAD Blueprint Overlay */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-gray-700 flex items-center gap-1.5 uppercase tracking-wider">
              <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              📏 Image Measurement Blueprint
            </h4>
            
            <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-slate-900 group shadow-md max-w-xl mx-auto">
              {activeImageSrc ? (
                <img src={activeImageSrc} alt="Estimated Surface" className="w-full aspect-[4/3] object-cover opacity-80" />
              ) : (
                <div className="w-full aspect-[4/3] bg-slate-800 flex flex-col items-center justify-center text-slate-400 text-sm p-6 text-center">
                  <svg className="w-8 h-8 text-slate-500 mb-2 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                  No active project image found to estimate. Please upload a house photo first!
                </div>
              )}
              
              {/* Grid overlay to look like a blueprint */}
              <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>

              {/* Active Source Badge */}
              <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-full text-white text-[10px] font-bold border border-slate-700/50 shadow flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500 shadow animate-pulse"></span>
                Active: {activeProject?.generatedImage ? 'Painted Scheme' : activeProject?.preparedImage ? 'Prepared Surface' : 'Original Photo'}
              </div>

              {/* CAD measurement overlay - Horizontal Ruler (Length) */}
              <div className="absolute left-8 right-8 bottom-4 flex flex-col items-center pointer-events-none">
                <div className="w-full h-px bg-yellow-400 relative flex items-center justify-between">
                  <span className="absolute left-0 -top-1.5 font-bold text-yellow-400 text-xs">&lt;</span>
                  <span className="bg-slate-900/95 backdrop-blur text-yellow-400 px-2 py-0.5 rounded-full text-[10px] font-bold border border-yellow-400/50 shadow font-mono -translate-y-1/2">
                    ↔️ {state.useMultiViewCalculations ? 'Aggregated Length' : `Length: ${state.wallLength} ft`}
                  </span>
                  <span className="absolute right-0 -top-1.5 font-bold text-yellow-400 text-xs">&gt;</span>
                </div>
              </div>

              {/* CAD measurement overlay - Vertical Ruler (Height) */}
              <div className="absolute top-12 bottom-12 right-4 flex items-center justify-center pointer-events-none">
                <div className="h-full w-px bg-yellow-400 relative flex flex-col justify-between items-center">
                  <span className="absolute top-0 -left-1 font-bold text-yellow-400 text-[10px]">▲</span>
                  <span className="bg-slate-900/95 backdrop-blur text-yellow-400 px-2 py-0.5 rounded-full text-[10px] font-bold border border-yellow-400/50 shadow font-mono rotate-90 origin-center whitespace-nowrap">
                    ↕️ {state.useMultiViewCalculations ? 'Avg Height' : `Height: ${state.wallHeight} ft`}
                  </span>
                  <span className="absolute bottom-0 -left-1 font-bold text-yellow-400 text-[10px]">▼</span>
                </div>
              </div>

              {/* Pins and indicators */}
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5 max-w-[70%]">
                <span className="bg-slate-900/95 backdrop-blur-md text-slate-200 px-2 py-0.5 rounded text-[10px] font-bold border border-slate-700/50 shadow-sm">
                  🚪 {doorsCount} Doors
                </span>
                <span className="bg-slate-900/95 backdrop-blur-md text-slate-200 px-2 py-0.5 rounded text-[10px] font-bold border border-slate-700/50 shadow-sm">
                  🪟 {windowsCount} Windows
                </span>
                <span className="bg-slate-900/95 backdrop-blur-md text-slate-200 px-2 py-0.5 rounded text-[10px] font-bold border border-slate-700/50 shadow-sm">
                  🧱 {state.useMultiViewCalculations ? activeViewIds.length : state.numWalls} Walls
                </span>
              </div>

              {/* Area Callout Badge */}
              <div className="absolute top-3 right-3 bg-emerald-600/95 backdrop-blur-sm text-white px-2.5 py-1 rounded-lg text-[10px] font-extrabold border border-emerald-500/50 shadow flex flex-col items-end leading-none">
                <span className="text-[8px] uppercase tracking-wider text-emerald-100 opacity-90">Calculated Area</span>
                <span className="mt-0.5 font-mono text-xs">{netArea.toLocaleString()} SQ FT</span>
              </div>
            </div>
          </div>

          {/* Stepper Horizontal Progress Bar */}
          <div className="flex items-center justify-between p-2.5 bg-gray-50 border border-gray-200 rounded-xl">
            {[
              { label: 'Dimensions', desc: 'L x H & counts' },
              { label: 'Paint Specs', desc: 'Coats & sheens' },
              { label: 'Surface Prep', desc: 'Condition & tasks' },
              { label: 'Authorization', desc: 'Labor & sign-off' },
            ].map((step, idx) => {
              const isCompleted = idx < activeStep;
              const isActive = idx === activeStep;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className="flex-1 flex flex-col md:flex-row items-center gap-2 text-center md:text-left focus:outline-none group p-1 transition-all"
                >
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                    isActive 
                      ? 'bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-100' 
                      : isCompleted
                        ? 'bg-green-100 border-green-200 text-green-700'
                        : 'bg-white border-gray-300 text-gray-400 group-hover:border-gray-400'
                  }`}>
                    {isCompleted ? (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                    ) : idx + 1}
                  </span>
                  <div className="hidden md:block">
                    <p className={`text-xs font-bold leading-none ${isActive ? 'text-indigo-600' : 'text-gray-500'}`}>{step.label}</p>
                    <p className="text-[9px] text-gray-400 mt-0.5 leading-none">{step.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stepper Content Rendering */}
          <div className="space-y-6">

            {activeStep === 0 && (
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 space-y-4 animate-fade-in">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h4 className="text-md font-bold text-gray-700 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">1</span>
                    Surface Area Dimensions
                  </h4>
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">Step 1 of 4</span>
                </div>

                {/* Mode Selector */}
                <div className="flex bg-gray-200 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSaved(false);
                      setState(prev => ({ ...prev, useMultiViewCalculations: false }));
                    }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                      !state.useMultiViewCalculations ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    Standard Single-View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSaved(false);
                      setState(prev => ({ ...prev, useMultiViewCalculations: true }));
                    }}
                    className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                      state.useMultiViewCalculations ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    Detailed Multi-View ({isInterior ? 'Rooms' : 'Sides'})
                  </button>
                </div>

                {state.useMultiViewCalculations ? (
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold text-gray-500 leading-normal">
                      Specify custom measurements for each section of the project. This matches our 3D Model viewer sections and calculates precise totals automatically.
                    </p>

                    {/* AI Sync Button Panel */}
                    <div className="bg-gradient-to-br from-indigo-950 to-slate-900 text-white rounded-xl p-4 shadow-md space-y-3 relative overflow-hidden border border-indigo-500/20">
                      <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none">
                        <svg className="w-24 h-24 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2L2 22h20L12 2z" />
                        </svg>
                      </div>
                      
                      <div className="flex justify-between items-start">
                        <div>
                          <h5 className="text-[11px] font-extrabold tracking-wider text-indigo-300 uppercase">AI-Powered Multi-View Sync</h5>
                          <p className="text-[10px] text-slate-300 mt-1 leading-normal">
                            Use Gemini multimodal vision to analyze and synchronize dimensions across all views.
                          </p>
                        </div>
                        <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">
                          Phase 3 AI
                        </span>
                      </div>

                      {isSyncingViews ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                            <svg className="animate-spin h-3.5 w-3.5 text-indigo-400" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>{syncStatus || 'Analyzing multi-view perspectives...'}</span>
                          </div>
                          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                            <div className="bg-indigo-400 h-full rounded-full animate-pulse" style={{ width: '75%' }}></div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAIMultiViewSync}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all border border-indigo-400/20"
                        >
                          <svg className="w-3.5 h-3.5 text-yellow-300 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          🪄 AI Sync Adjacent Perspectives
                        </button>
                      )}

                      {/* Display Consistency Notes if present */}
                      {state.consistencyNotes && (
                        <div className="bg-slate-900/80 rounded-lg p-3 border border-slate-700/50 space-y-2 text-[10px]">
                          <div className="flex items-center gap-1.5 text-indigo-300 font-bold">
                            <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            <span>AI Spatial Alignment Log</span>
                          </div>
                          <p className="text-slate-300 leading-relaxed font-medium">
                            {state.consistencyNotes}
                          </p>
                          {state.overlappingElements && state.overlappingElements.length > 0 && (
                            <div className="pt-2 border-t border-slate-700/50 space-y-1">
                              <span className="text-[9px] text-indigo-400 font-extrabold uppercase tracking-wider">Overlapping Elements:</span>
                              <ul className="list-disc list-inside text-slate-400 space-y-0.5 leading-normal">
                                {state.overlappingElements.map((el, i) => (
                                  <li key={i}>{el}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
                      {activeViewIds.map(viewId => {
                        const v = state.viewDimensions?.[viewId] || { wallLength: 0, wallHeight: 0, doorsCount: 0, windowsCount: 0 };
                        const sectionArea = Math.max(0, (v.wallLength * v.wallHeight) - (v.doorsCount * 21) - (v.windowsCount * 15));
                        
                        const updateViewField = (field: string, val: number) => {
                          setIsSaved(false);
                          setState(prev => {
                            const dims = prev.viewDimensions || {};
                            const cur = dims[viewId] || { wallLength: 0, wallHeight: 0, doorsCount: 0, windowsCount: 0 };
                            return {
                              ...prev,
                              viewDimensions: {
                                ...dims,
                                [viewId]: {
                                  ...cur,
                                  [field]: val
                                }
                              }
                            };
                          });
                        };

                        return (
                          <div key={viewId} className="p-3 bg-white rounded-xl border border-gray-200 hover:border-indigo-200 transition-all shadow-sm">
                            <div className="flex justify-between items-center mb-2 pb-1 border-b border-gray-100">
                              <span className="text-xs font-bold text-slate-800 capitalize flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                                {viewId === 'front' ? 'Front Side' : viewId === 'back' ? 'Back Side' : viewId === 'left' ? 'Left Side' : viewId === 'right' ? 'Right Side' : viewId} View
                              </span>
                              <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                {sectionArea.toLocaleString()} SQ FT
                              </span>
                            </div>

                            <div className="grid grid-cols-4 gap-2">
                              <div>
                                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Length (ft)</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={v.wallLength}
                                  onChange={(e) => updateViewField('wallLength', Math.max(0, Number(e.target.value)))}
                                  className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Height (ft)</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={v.wallHeight}
                                  onChange={(e) => updateViewField('wallHeight', Math.max(0, Number(e.target.value)))}
                                  className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Doors</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={v.doorsCount}
                                  onChange={(e) => updateViewField('doorsCount', Math.max(0, Number(e.target.value)))}
                                  className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Windows</label>
                                <input
                                  type="number"
                                  min="0"
                                  value={v.windowsCount}
                                  onChange={(e) => updateViewField('windowsCount', Math.max(0, Number(e.target.value)))}
                                  className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Wall Length (ft)</label>
                        <input
                          type="number"
                          min="1"
                          value={state.wallLength}
                          onChange={(e) => handleChange('wallLength', Math.max(1, Number(e.target.value)))}
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Wall Height (ft)</label>
                        <input
                          type="number"
                          min="1"
                          value={state.wallHeight}
                          onChange={(e) => handleChange('wallHeight', Math.max(1, Number(e.target.value)))}
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Number of Walls</label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={state.numWalls}
                          onChange={(e) => handleChange('numWalls', Math.max(1, Number(e.target.value)))}
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Doors Count (-21 sq ft ea)</label>
                        <input
                          type="number"
                          min="0"
                          value={state.doorsCount}
                          onChange={(e) => handleChange('doorsCount', Math.max(0, Number(e.target.value)))}
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Windows Count (-15 sq ft ea)</label>
                        <input
                          type="number"
                          min="0"
                          value={state.windowsCount}
                          onChange={(e) => handleChange('windowsCount', Math.max(0, Number(e.target.value)))}
                          className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5 shadow"
                  >
                    Next: Paint Specs
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 space-y-4 animate-fade-in">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h4 className="text-md font-bold text-gray-700 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">2</span>
                    Color Segments & Paint Specs
                  </h4>
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">Step 2 of 4</span>
                </div>

                {/* Base specifications */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-3.5 rounded-lg border border-gray-200">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Number of Coats</label>
                    <select
                      value={state.coats}
                      onChange={(e) => {
                        const coatsVal = Number(e.target.value);
                        handleChange('coats', coatsVal);
                      }}
                      className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={1}>1 Coat</option>
                      <option value={2}>2 Coats (Recommended)</option>
                      <option value={3}>3 Coats</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Coverage / Gal (sq ft)</label>
                    <input
                      type="number"
                      min="100"
                      max="600"
                      value={state.coveragePerGallon}
                      onChange={(e) => handleChange('coveragePerGallon', Math.max(1, Number(e.target.value)))}
                      className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                {/* Color segments manager */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Color Segments Breakdown</span>
                    <button
                      type="button"
                      onClick={addColorSegment}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-3 py-1.5 transition-all flex items-center gap-1 border border-indigo-200"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                      Add Color Segment
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {(state.colorSegments || []).map((seg) => (
                      <div key={seg.id} className="bg-white p-3.5 rounded-lg border border-gray-200 shadow-sm relative group hover:border-indigo-200 transition-all">
                        
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                          {/* Segment name & picker */}
                          <div className="md:col-span-4 space-y-1">
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Segment Name</label>
                            <div className="flex items-center gap-2">
                              <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-gray-300 flex-shrink-0 shadow-inner">
                                <input
                                  type="color"
                                  value={seg.hex}
                                  onChange={(e) => handleColorSegmentChange(seg.id, 'hex', e.target.value)}
                                  className="absolute inset-0 w-[150%] h-[150%] -translate-x-3 -translate-y-3 cursor-pointer"
                                />
                              </div>
                              <input
                                type="text"
                                value={seg.name}
                                onChange={(e) => handleColorSegmentChange(seg.id, 'name', e.target.value)}
                                className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-indigo-500"
                                placeholder="Color name"
                              />
                            </div>
                          </div>

                          {/* Sheen select */}
                          <div className="md:col-span-3 space-y-1">
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Paint Sheen</label>
                            <select
                              value={seg.sheen}
                              onChange={(e) => handleColorSegmentChange(seg.id, 'sheen', e.target.value)}
                              className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-indigo-500"
                            >
                              {Object.keys(SHEEN_DESCRIPTIONS).map(sheen => (
                                <option key={sheen} value={sheen}>{sheen}</option>
                              ))}
                            </select>
                          </div>

                          {/* Cost per gallon */}
                          <div className="md:col-span-2 space-y-1">
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Cost / Gal ($)</label>
                            <input
                              type="number"
                              min="0"
                              value={seg.costPerGallon}
                              onChange={(e) => handleColorSegmentChange(seg.id, 'costPerGallon', Math.max(0, Number(e.target.value)))}
                              className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs font-mono focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>

                          {/* Area Coverage percentage */}
                          <div className="md:col-span-2 space-y-1">
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Area Share (%)</label>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={seg.areaPercentage}
                              onChange={(e) => handleColorSegmentChange(seg.id, 'areaPercentage', Math.max(1, Math.min(100, Number(e.target.value))))}
                              className="w-full bg-white border border-gray-200 rounded px-2 py-1 text-xs font-mono focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>

                          {/* Actions */}
                          <div className="md:col-span-1 flex justify-end md:justify-center">
                            {seg.id !== 'wall' && seg.id !== 'trim' ? (
                              <button
                                type="button"
                                onClick={() => deleteColorSegment(seg.id)}
                                className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition-all"
                                title="Remove segment"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              </button>
                            ) : (
                              <span className="text-[10px] font-semibold text-gray-300 select-none uppercase tracking-wider">Core</span>
                            )}
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setActiveStep(0)}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      // Recalculate breakdown to apply updated sheens, coats & segments automatically
                      handleRecalculateBreakdown();
                      setActiveStep(2);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5 shadow"
                  >
                    Next: Prep Checklist
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 space-y-4 animate-fade-in">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h4 className="text-md font-bold text-gray-700 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">3</span>
                    Surface Condition & Prep Tasks
                  </h4>
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">Step 3 of 4</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Initial Surface Condition</label>
                  <div className="grid grid-cols-4 gap-2">
                    {['Excellent', 'Good', 'Fair', 'Poor'].map((cond) => (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => handleWallConditionChange(cond)}
                        className={`py-2 px-1 text-xs font-bold rounded-lg border transition-all ${
                          state.wallCondition === cond
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {cond}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-2">
                    Note: Poorer conditions will pre-select more surface prep tasks on the checklist below automatically.
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Detailed Prep Checklist Add-ons</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PREP_TASKS.map((task) => {
                      const isChecked = state.selectedPrepTasks?.includes(task.id);
                      return (
                        <label
                          key={task.id}
                          className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer select-none transition-all ${
                            isChecked
                              ? 'bg-indigo-50/50 border-indigo-200 shadow-sm'
                              : 'bg-white border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePrepTask(task.id)}
                            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between items-start gap-1">
                              <span className="text-xs font-bold text-gray-700 truncate">{task.name}</span>
                              <span className="text-[10px] font-mono font-bold text-indigo-600 flex-shrink-0">
                                +${task.baseCost} / +{task.laborHours}h
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-500 leading-tight mt-0.5">{task.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5 shadow"
                  >
                    Next: Sign-off & Auth
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            )}

            {activeStep === 3 && (
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 space-y-4 animate-fade-in">
                <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                  <h4 className="text-md font-bold text-gray-700 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-600 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">4</span>
                    Financials, Client & Signature Auth
                  </h4>
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">Step 4 of 4</span>
                </div>

                {/* Client Details Section */}
                <div className="bg-white rounded-lg p-3.5 border border-gray-200 space-y-3">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Client Details</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Client Name</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={state.clientName || ''}
                        onChange={(e) => handleChange('clientName', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Client Phone</label>
                      <input
                        type="text"
                        placeholder="(555) 123-4567"
                        value={state.clientPhone || ''}
                        onChange={(e) => handleChange('clientPhone', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Project Address</label>
                    <input
                      type="text"
                      placeholder="e.g. 123 Paint Lane, Decor City, CO"
                      value={state.clientAddress || ''}
                      onChange={(e) => handleChange('clientAddress', e.target.value)}
                      className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Labor & Financial Adjustments */}
                <div className="bg-white rounded-lg p-3.5 border border-gray-200 space-y-3">
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Labor & Tax settings</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[9px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Labor Rate ($/h)</label>
                      <input
                        type="number"
                        min="0"
                        value={state.laborRatePerHour}
                        onChange={(e) => handleChange('laborRatePerHour', Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Base Labor (h)</label>
                      <input
                        type="number"
                        min="0"
                        value={state.laborHoursEstimated}
                        onChange={(e) => handleChange('laborHoursEstimated', Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Markup (%)</label>
                      <input
                        type="number"
                        min="0"
                        value={state.markupPercent}
                        onChange={(e) => handleChange('markupPercent', Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Tax Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        value={state.taxRate}
                        onChange={(e) => handleChange('taxRate', Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-300 rounded-lg px-2 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">Custom Scope / Exclusions</label>
                    <textarea
                      value={state.notes}
                      onChange={(e) => handleChange('notes', e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs"
                      placeholder="Details about exclusions, wallpaper policies, etc."
                    />
                  </div>
                </div>

                {/* Signature Pad */}
                <div className="bg-white rounded-lg p-3.5 border border-gray-200 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Contract Signature</span>
                    {state.signatureData && (
                      <button
                        type="button"
                        onClick={clearSignature}
                        className="text-[10px] text-red-500 font-bold hover:text-red-700 transition-colors"
                      >
                        Clear Signature
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500 leading-tight">Authorize contract specs by drawing your signature inside the box below:</p>
                  
                  <div className="border border-gray-300 rounded-xl overflow-hidden bg-gray-50 max-w-[320px] mx-auto sm:mx-0">
                    <canvas
                      ref={canvasRef}
                      width={300}
                      height={100}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-[300px] h-[100px] cursor-crosshair block bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-2.5 px-5 rounded-lg text-sm transition-all flex items-center gap-1.5"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSave}
                      className={`py-2.5 px-5 rounded-lg font-bold text-sm transition-all flex items-center gap-1.5 shadow-sm ${
                        isSaved 
                          ? 'bg-green-600 text-white' 
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                          Saved!
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"></path></svg>
                          Save Estimate
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Live Bill of Materials / Professional Quote View Column (Right) */}
        <div className="lg:col-span-5 bg-slate-900 text-white rounded-xl p-6 border border-slate-800 flex flex-col justify-between print:text-black print:bg-white print:p-0 print:border-none">
          <div className="space-y-6">
            
            {/* Header / Client Info */}
            <div className="border-b border-slate-800 pb-4 flex justify-between items-start print:border-gray-200">
              <div>
                <h4 className="font-bold text-lg text-white print:text-black font-sans">Project Estimate & Contract</h4>
                <p className="text-xs text-slate-400 font-mono mt-1 print:text-gray-500">
                  REF: WP-{activeProject?.id || '00'}-{new Date(activeProject?.createdAt || Date.now()).toISOString().slice(2,10).replace(/-/g, '')}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs uppercase px-2 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700 font-semibold print:hidden">
                  Client Copy
                </span>
              </div>
            </div>

            {/* Client Card */}
            {(state.clientName || state.clientPhone || state.clientAddress) && (
              <div className="bg-slate-800/50 rounded-lg p-3.5 border border-slate-700/50 space-y-1 print:border-gray-200 print:bg-gray-50">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider print:text-gray-500">Prepared For</p>
                {state.clientName && <p className="text-sm font-bold text-white print:text-black">{state.clientName}</p>}
                {state.clientPhone && <p className="text-xs text-slate-300 font-mono print:text-gray-700">{state.clientPhone}</p>}
                {state.clientAddress && <p className="text-xs text-slate-300 italic print:text-gray-700">{state.clientAddress}</p>}
              </div>
            )}

            {/* Colors Swatches Integration with Matches */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block print:text-gray-500">Color & Sheen Specifications</span>
              <div className="grid grid-cols-1 gap-2">
                
                {/* Wall Color */}
                <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 flex items-center gap-3 print:border-gray-200 print:bg-gray-50">
                  <div className="w-10 h-10 rounded-lg border border-slate-600 flex-shrink-0 shadow-inner" style={{ backgroundColor: activeColors.wall }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-400 font-semibold print:text-gray-500">
                      Wall Color ({activeColors.wall}) &bull; <span className="text-slate-200 print:text-gray-700 font-bold">{state.wallSheen}</span>
                    </p>
                    {wallMatch ? (
                      <p className="text-sm text-slate-100 font-medium truncate print:text-black">
                        {wallMatch.brand} <span className="font-bold">{wallMatch.code}</span> <span className="text-xs text-slate-400">({wallMatch.name})</span>
                      </p>
                    ) : (
                      <p className="text-sm font-mono font-bold text-white print:text-black">Custom Hex Match</p>
                    )}
                  </div>
                </div>

                {/* Trim Color */}
                <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 flex items-center gap-3 print:border-gray-200 print:bg-gray-50">
                  <div className="w-10 h-10 rounded-lg border border-slate-600 flex-shrink-0 shadow-inner" style={{ backgroundColor: activeColors.trim }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-400 font-semibold print:text-gray-500">
                      Trim Color ({activeColors.trim}) &bull; <span className="text-slate-200 print:text-gray-700 font-bold">{state.trimSheen}</span>
                    </p>
                    {trimMatch ? (
                      <p className="text-sm text-slate-100 font-medium truncate print:text-black">
                        {trimMatch.brand} <span className="font-bold">{trimMatch.code}</span> <span className="text-xs text-slate-400">({trimMatch.name})</span>
                      </p>
                    ) : (
                      <p className="text-sm font-mono font-bold text-white print:text-black">Custom Hex Match</p>
                    )}
                  </div>
                </div>

                {/* Accent Color */}
                <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 flex items-center gap-3 print:border-gray-200 print:bg-gray-50">
                  <div className="w-10 h-10 rounded-lg border border-slate-600 flex-shrink-0 shadow-inner" style={{ backgroundColor: activeColors.accent }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-400 font-semibold print:text-gray-500">
                      Accent Color ({activeColors.accent}) &bull; <span className="text-slate-200 print:text-gray-700 font-bold">{state.accentSheen}</span>
                    </p>
                    {accentMatch ? (
                      <p className="text-sm text-slate-100 font-medium truncate print:text-black">
                        {accentMatch.brand} <span className="font-bold">{accentMatch.code}</span> <span className="text-xs text-slate-400">({accentMatch.name})</span>
                      </p>
                    ) : (
                      <p className="text-sm font-mono font-bold text-white print:text-black">Custom Hex Match</p>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* Surface Preparation Details */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block print:text-gray-500">Surface Conditions & Prep Checklist</span>
              <div className="bg-slate-800 rounded-lg p-3 border border-slate-700 space-y-2 print:border-gray-200 print:bg-gray-50">
                <div className="flex justify-between text-xs border-b border-slate-700 pb-1.5 print:border-gray-100">
                  <span className="text-slate-400 print:text-gray-600">Surface Condition</span>
                  <span className="font-bold text-white print:text-black">{state.wallCondition} Condition</span>
                </div>
                {activePrepDetails.length > 0 ? (
                  <div className="space-y-1 pt-1">
                    {activePrepDetails.map(task => (
                      <div key={task.id} className="flex justify-between items-center text-xs">
                        <span className="text-slate-300 print:text-gray-700 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                          {task.name}
                        </span>
                        <span className="font-mono text-slate-400 print:text-gray-500 text-[11px]">{task.laborHours}h / +${task.baseCost}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 print:text-gray-500 italic">No special preparation tasks specified.</p>
                )}
              </div>
            </div>

            {/* Specifications Details */}
            <div className="space-y-3 font-sans text-sm">
              <div className="flex justify-between items-center border-b border-slate-800 pb-1.5 print:border-gray-200">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block print:text-gray-500">Materials & Labor Breakdown</span>
                <button
                  type="button"
                  onClick={handleRecalculateBreakdown}
                  className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-950/40 hover:bg-indigo-950/80 rounded border border-indigo-800/50 px-2 py-0.5 transition-all flex items-center gap-1 print:hidden"
                  title="Reset table line items to automatically calculated spec estimates"
                >
                  <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 15H19" /></svg>
                  Reset Estimates
                </button>
              </div>

              {/* Area summary tags */}
              <div className="grid grid-cols-2 gap-2 bg-slate-800/40 p-2 rounded-lg border border-slate-700/50 text-[11px] print:hidden">
                <div className="flex justify-between">
                  <span className="text-slate-400">Net Wall Area:</span>
                  <span className="font-mono text-white font-semibold">{netArea.toLocaleString()} sq ft</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Coats Applied:</span>
                  <span className="font-mono text-white font-semibold">{state.coats}x coats</span>
                </div>
              </div>

              {/* Dynamic Table of line items */}
              <div className="space-y-2">
                {(state.breakdownItems || []).map((item) => (
                  <div key={item.id} className="flex gap-2 items-center justify-between border-b border-slate-800/40 py-1.5 hover:bg-slate-800/20 px-1 rounded transition-all print:border-gray-100">
                    
                    {/* Item Name Input */}
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => handleBreakdownItemChange(item.id, 'name', e.target.value)}
                        className="w-full bg-transparent border-0 focus:bg-slate-800/80 focus:ring-1 focus:ring-indigo-500 rounded px-1 text-xs text-white print:text-black font-medium outline-none truncate print:pointer-events-none print:p-0 print:border-none"
                        placeholder="Item Description"
                      />
                    </div>

                    {/* Quantity & Unit */}
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.quantity}
                        onChange={(e) => handleBreakdownItemChange(item.id, 'quantity', Math.max(0, Number(e.target.value)))}
                        className="w-10 bg-transparent text-right border-0 focus:bg-slate-800/80 focus:ring-1 focus:ring-indigo-500 rounded px-0.5 text-xs text-slate-300 print:text-black font-mono outline-none print:pointer-events-none print:p-0 print:border-none"
                      />
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => handleBreakdownItemChange(item.id, 'unit', e.target.value)}
                        className="w-7 bg-transparent border-0 focus:bg-slate-800/80 focus:ring-1 focus:ring-indigo-500 rounded px-0.5 text-[10px] text-slate-400 print:text-gray-500 font-mono outline-none uppercase print:pointer-events-none print:p-0 print:border-none"
                        placeholder="unit"
                      />
                    </div>

                    {/* At symbol (visual spacer) */}
                    <span className="text-[10px] text-slate-600 select-none print:text-gray-400">@</span>

                    {/* Unit Cost Input */}
                    <div className="flex items-center">
                      <span className="text-[10px] text-slate-500 mr-0.5 print:text-gray-400">$</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.unitCost}
                        onChange={(e) => handleBreakdownItemChange(item.id, 'unitCost', Math.max(0, Number(e.target.value)))}
                        className="w-12 bg-transparent text-right border-0 focus:bg-slate-800/80 focus:ring-1 focus:ring-indigo-500 rounded px-0.5 text-xs text-slate-300 print:text-black font-mono outline-none print:pointer-events-none print:p-0 print:border-none"
                      />
                    </div>

                    {/* Line Total */}
                    <span className="w-16 text-right font-mono font-semibold text-white print:text-black text-xs">
                      ${item.totalCost.toFixed(2)}
                    </span>

                    {/* Delete Item button */}
                    <button
                      type="button"
                      onClick={() => deleteBreakdownItem(item.id)}
                      className="text-slate-500 hover:text-red-400 p-0.5 rounded transition-colors print:hidden flex-shrink-0"
                      title="Delete line item"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>

                  </div>
                ))}

                {/* Empty State */}
                {(state.breakdownItems || []).length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-4 print:text-gray-500">No materials or labor items. Click reset or add below.</p>
                )}
              </div>

              {/* Add item buttons */}
              <div className="flex gap-2 pt-1 print:hidden justify-end">
                <button
                  type="button"
                  onClick={() => addBreakdownItem('material')}
                  className="text-[10px] font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded border border-slate-700 px-2.5 py-1.5 transition-all flex items-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Add Material
                </button>
                <button
                  type="button"
                  onClick={() => addBreakdownItem('labor')}
                  className="text-[10px] font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded border border-slate-700 px-2.5 py-1.5 transition-all flex items-center gap-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Add Labor
                </button>
              </div>

            </div>

            {/* Quote Pricing Table */}
            <div className="space-y-2 pt-2 border-t border-slate-800 print:border-gray-200">
              <div className="flex justify-between text-xs text-slate-400 print:text-gray-500">
                <span>Materials Subtotal (with prep tools)</span>
                <span className="font-mono">${materialSubtotal.toFixed(2)}</span>
              </div>
              {laborCost > 0 && (
                <div className="flex justify-between text-xs text-slate-400 print:text-gray-500">
                  <span>Labor Subtotal</span>
                  <span className="font-mono">${laborCost.toFixed(2)}</span>
                </div>
              )}
              {state.markupPercent > 0 && (
                <div className="flex justify-between text-xs text-slate-400 print:text-gray-500">
                  <span>Contractor Markup ({state.markupPercent}%)</span>
                  <span className="font-mono">${markupAmount.toFixed(2)}</span>
                </div>
              )}
              {state.taxRate > 0 && (
                <div className="flex justify-between text-xs text-slate-400 print:text-gray-500">
                  <span>Sales Tax & Fees ({state.taxRate}%)</span>
                  <span className="font-mono">${taxAmount.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Grand Total Callout Box */}
          <div className="mt-8 bg-slate-800 p-4 rounded-xl border border-slate-700 flex justify-between items-center print:bg-gray-50 print:border-gray-200 print:mt-4">
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider print:text-gray-500">Estimated Project Total</p>
              <p className="text-[10px] text-slate-500 print:text-gray-400 mt-0.5">Includes paint, prep, sheens & labor</p>
            </div>
            <div className="text-right font-mono text-2xl font-black text-emerald-400 print:text-black">
              ${grandTotal.toFixed(2)}
            </div>
          </div>

          {/* Scope Note */}
          {state.notes && (
            <div className="mt-4 pt-4 border-t border-slate-800 print:border-gray-100 text-xs text-slate-400 print:text-gray-500 italic">
              <strong>Scope Notes & Exclusions:</strong> {state.notes}
            </div>
          )}

          {/* Hand Drawn Signature Render inside printable quote */}
          {state.signatureData && (
            <div className="mt-6 pt-6 border-t border-slate-800 print:border-gray-200 flex justify-between items-end gap-8">
              <div className="flex-1">
                <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Authorized Contract Sign-off</p>
                <div className="mt-2 h-12 bg-slate-800/20 border-b border-slate-700 flex items-center justify-start overflow-hidden print:bg-transparent print:border-gray-400">
                  <img src={state.signatureData} alt="Client Signature" className="max-h-full block object-contain mix-blend-multiply" />
                </div>
                <div className="flex justify-between text-[9px] text-slate-500 mt-1">
                  <span>Client or Representative Signature</span>
                  <span>Date: {new Date().toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default PaintEstimator;
