import React from 'react';
import { useAppContext } from '../contexts/AppContext';

export const InteractiveColorPicker: React.FC = () => {
  const {
    activeProject,
    updateActiveProject,
    isDetectingLayout,
    handleDetectLayout,
    selectedLayoutSectionId,
    setSelectedLayoutSectionId
  } = useAppContext();

  if (!activeProject) return null;

  const isInterior = activeProject.projectType === 'interior';
  const detectedSections = activeProject.detectedLayout?.sections || [];
  const paintedColors = activeProject.paintedLayoutColors || {};

  // Custom curated presets for different architectural categories
  const presetsByClass = {
    roof: [
      { name: 'Charcoal Black', hex: '#3F3F46' },
      { name: 'Slate Grey', hex: '#71717A' },
      { name: 'Weathered Wood', hex: '#78350F' },
      { name: 'Barkwood Brown', hex: '#451A03' },
      { name: 'Pewter Grey', hex: '#A1A1AA' },
      { name: 'Forest Green', hex: '#14532D' },
    ],
    wall: [
      { name: 'Sage Green', hex: '#8F9779' },
      { name: 'Classic Navy', hex: '#1E3A8A' },
      { name: 'Desert Sand', hex: '#D7C49E' },
      { name: 'Crimson Red', hex: '#7F1D1D' },
      { name: 'Warm Cream', hex: '#FDFBF7' },
      { name: 'Steel Grey', hex: '#52525B' },
    ],
    ceiling: [
      { name: 'Warm Cream', hex: '#FDFBF7' },
      { name: 'Off-White', hex: '#F4F4F5' },
      { name: 'Light Sage', hex: '#E2E8F0' },
      { name: 'Sky Blue', hex: '#E0F2FE' },
    ],
    door: [
      { name: 'Ruby Red', hex: '#B91C1C' },
      { name: 'Marigold Yellow', hex: '#F59E0B' },
      { name: 'Hunter Green', hex: '#065F46' },
      { name: 'Onyx Black', hex: '#18181B' },
      { name: 'Teal Accent', hex: '#0D9488' },
      { name: 'Navy Blue', hex: '#1E3A8A' },
    ],
    trim: [
      { name: 'Pure White', hex: '#FAFAFA' },
      { name: 'Deep Charcoal', hex: '#27272A' },
      { name: 'Walnut Wood', hex: '#5C4033' },
      { name: 'Steel Grey', hex: '#475569' },
      { name: 'Parchment', hex: '#E4E4E7' },
    ]
  };

  const handleApplyColor = (sectionId: string, colorHex: string) => {
    const currentColors = { ...paintedColors };
    if (colorHex === 'transparent') {
      delete currentColors[sectionId];
    } else {
      currentColors[sectionId] = colorHex;
    }
    updateActiveProject({ paintedLayoutColors: currentColors });
  };

  const handleResetAll = () => {
    updateActiveProject({ paintedLayoutColors: {} });
  };

  return (
    <div className="space-y-5">
      {detectedSections.length === 0 ? (
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center gap-3 text-blue-600">
            <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <h3 className="font-bold text-gray-800">Layout-Aware Painting</h3>
          </div>
          
          <p className="text-sm text-gray-600 leading-relaxed">
            Let Gemini analyze your image to isolate and trace major architectural components (like shingles, siding, door trims, and ceilings) automatically.
          </p>

          <p className="text-xs text-gray-500 leading-relaxed">
            Once layout mapping completes, you can hover and tap directly on any part of the image to apply color presets and textures with zero latency.
          </p>

          {isDetectingLayout ? (
            <div className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold text-gray-700 animate-pulse">Running AI Layout Parser...</span>
              </div>
              <p className="text-[11px] text-gray-500 italic">
                Scanning coordinates, outlining surface geometry, and preparing canvas segmentation vectors.
              </p>
            </div>
          ) : (
            <button
              onClick={handleDetectLayout}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-4 rounded-xl shadow-md shadow-blue-100 transition-all text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Auto-Detect Paintable Layout
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Real-Time Architectural Paint
            </h3>
            <button
              onClick={handleResetAll}
              disabled={Object.keys(paintedColors).length === 0}
              className="text-xs text-red-500 hover:text-red-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Reset Paint
            </button>
          </div>

          <p className="text-xs text-gray-500">
            Click segments on the image or the sections below to apply paints instantly in real-time.
          </p>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {detectedSections.map((sec) => {
              const isSelected = selectedLayoutSectionId === sec.id;
              const typePresets = presetsByClass[sec.type] || presetsByClass.wall;
              const currentColor = paintedColors[sec.id] || 'transparent';

              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedLayoutSectionId(sec.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/40 border-blue-500 shadow-sm'
                      : 'bg-white hover:bg-gray-50 border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2.5">
                    <span className="text-xs font-bold text-gray-700 flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded border border-gray-200 shadow-sm"
                        style={{ backgroundColor: currentColor === 'transparent' ? '#ffffff' : currentColor }}
                      />
                      {sec.label}
                    </span>
                    <span className="text-[10px] text-gray-400 capitalize">{sec.type}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Original Option */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApplyColor(sec.id, 'transparent');
                      }}
                      className={`relative w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform ${
                        currentColor === 'transparent' ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                      }`}
                      title="Original Photo Texture"
                      style={{
                        background: 'linear-gradient(45deg, #fff 45%, #ef4444 45%, #ef4444 55%, #fff 55%)'
                      }}
                    />

                    {/* Presets */}
                    {typePresets.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyColor(sec.id, preset.hex);
                        }}
                        className={`w-6 h-6 rounded-full border border-gray-200 hover:scale-110 transition-transform shadow-sm ${
                          currentColor.toLowerCase() === preset.hex.toLowerCase() ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                        }`}
                        title={preset.name}
                        style={{ backgroundColor: preset.hex }}
                      />
                    ))}

                    {/* Custom Color Selector */}
                    <div className="relative group/color flex items-center" onClick={e => e.stopPropagation()}>
                      <input
                        type="color"
                        value={currentColor === 'transparent' ? '#ffffff' : currentColor}
                        onChange={(e) => {
                          handleApplyColor(sec.id, e.target.value);
                        }}
                        className="w-6 h-6 rounded-full cursor-pointer border border-gray-200 hover:scale-110 transition-transform overflow-hidden shadow-sm p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-none"
                        title="Choose Custom Paint"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-blue-50/30 p-3 rounded-lg border border-blue-100 flex items-start gap-2.5">
            <svg className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-[11px] text-blue-800 leading-relaxed">
              <strong>Tip:</strong> Polygons are rendered with professional blending to preserve underlying shingles shadows, brick contours, and siding textures.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
