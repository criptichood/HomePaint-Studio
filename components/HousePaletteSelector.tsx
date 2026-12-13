import React from 'react';
import type { PaintPalette } from '../types';
import { useAppContext } from '../contexts/AppContext';

interface PaletteSelectorProps {
  palettes: PaintPalette[];
}

const PaletteCard: React.FC<{
  palette: PaintPalette;
  isSelected: boolean;
  onSelect: () => void;
  disabled: boolean;
}> = ({ palette, isSelected, onSelect, disabled }) => {
  const { name, description, colors } = palette;
  const colorSwatches = [colors.wall, colors.trim, colors.accent, colors.roof].filter(Boolean);

  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={`w-full p-3 text-left rounded-lg border-2 transition-all group ${
        isSelected
          ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-500 ring-offset-1'
          : 'bg-white border-gray-300 hover:border-blue-400 hover:bg-blue-50'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
      aria-pressed={isSelected}
    >
      <div className="flex justify-between items-center mb-2">
        <h3 className={`font-bold group-hover:text-blue-600 ${isSelected ? 'text-blue-600' : 'text-gray-800'}`}>
          {name}
        </h3>
        <div className="flex -space-x-2">
          {colorSwatches.map(color => (
            <div
              key={color!.hex}
              className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
              style={{ backgroundColor: color!.hex }}
              title={color!.name}
            />
          ))}
        </div>
      </div>
      <p className="text-xs text-gray-500">{description}</p>
    </button>
  );
};


const PaletteSelector: React.FC<PaletteSelectorProps> = ({ palettes }) => {
  const { activeProject, handlePaletteSelect, isAnyLoading } = useAppContext();
  const selectedPaletteName = activeProject?.selectedPaletteName;

  return (
    <div className="flex flex-col gap-3">
      {palettes.map((palette) => (
        <PaletteCard
          key={palette.name}
          palette={palette}
          isSelected={selectedPaletteName === palette.name}
          onSelect={() => handlePaletteSelect(palette)}
          disabled={isAnyLoading}
        />
      ))}
    </div>
  );
};

export default PaletteSelector;
