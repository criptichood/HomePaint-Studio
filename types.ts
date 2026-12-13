export interface ColorSpec {
  name: string;
  hex: string;
}

export interface PaletteColors {
  wall: ColorSpec;
  // FIX: Corrected typo from `Color-Spec` to `ColorSpec` to properly define the type for the 'trim' property.
  trim: ColorSpec;
  accent: ColorSpec;
  roof?: ColorSpec;
}

export interface PaintPalette {
  name: string;
  description: string;
  colors: PaletteColors;
}

export interface DesignChatMessage {
  prompt: string;
  image: string; // The base64 string for the resulting image
}

export interface ColorSegment {
  id: string;
  name: string;
  hex: string;
  sheen: string;
  costPerGallon: number;
  areaPercentage: number;
}

export interface BreakdownItem {
  id: string;
  type: 'material' | 'labor';
  name: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  isAuto?: boolean;
}

export interface ProjectView {
  id: string; // e.g. 'front', 'back', 'left', 'right' for exterior, or 'living', 'bedroom', 'kitchen', 'bathroom' for interior
  name: string; // e.g. "Front View", "Back View", "Living Room"
  originalImage: string | null;
  preparedImage: string | null;
  generatedImage: string | null;
  paintMask: string | null;
  textureOffsetX?: number;
  textureOffsetY?: number;
  textureScaleX?: number;
  textureScaleY?: number;
}

export interface LayoutSection {
  id: string;
  type: 'roof' | 'wall' | 'door' | 'trim' | 'ceiling';
  label: string;
  polygon: [number, number][]; // Sequential coordinates (0 to 100)
}

// Data for a project in IndexedDB
export interface ProjectPayload {
  name:string;
  createdAt: number;
  updatedAt: number;
  projectType: 'exterior' | 'interior';
  activeViewId?: string;
  views?: ProjectView[];
  originalImage: string | null;
  originalImageMimeType: string | null;
  thumbnail?: string | null;
  preparedImage: string | null;
  generatedImage: string | null;
  designImage: string | null;
  paintMask: string | null;
  selectedPaletteName: string | null;
  paintPrompt: string;
  designPrompt: string;
  designChatHistory: DesignChatMessage[] | null;
  cleanupPrompt: string;
  activeTab: 'paint' | 'design' | 'prepare' | 'estimator';
  paintMode: 'palette' | 'custom' | 'interactive';
  detectedLayout?: {
    sections: LayoutSection[];
  } | null;
  paintedLayoutColors?: Record<string, string> | null; // e.g. { "roof_main": "#6B4423" }
  customColors: {
    wall: string;
    trim: string;
    accent: string;
  };
  modelConfig?: {
    houseWidth?: number;
    houseDepth?: number;
    houseHeight?: number;
    roofPitch?: number;
    roofOverhang?: number;
    roofColor?: string;
  };
  estimator?: {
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
  };
}

export interface Project extends ProjectPayload {
  id: number;
}


// Data to be stored in IndexedDB for a creation
export interface GalleryImagePayload {
  projectId: number; // Link to the parent project
  base64: string;
  sourceImageBase64: string;
  type: 'paint' | 'design' | 'prepare' | 'upload';
  promptOrColor: string;
  timestamp: number;
}

// Data retrieved from IndexedDB (with ID)
export interface GalleryImage extends GalleryImagePayload {
  id: number;
}