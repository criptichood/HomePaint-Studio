import React from 'react';
import { useAppContext } from '../contexts/AppContext';
import { getClosestPaintMatches } from '../lib/paintBrands';

interface CustomColorPickerProps {
  wallLabel: string;
  trimLabel: string;
  accentLabel: string;
}

interface ColorInputProps {
  label: string;
  color: string;
  onChange: (color: string) => void;
  disabled: boolean;
}

const ColorInput: React.FC<ColorInputProps> = ({ label, color, onChange, disabled }) => {
    const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/[^0-9a-fA-F]/g, '');
        onChange('#' + value);
    };

    const isValidHex = /^#[0-9a-fA-F]{6}$/i.test(color);
    
    // Calculate the closest commercial paint match
    const closestMatches = isValidHex ? getClosestPaintMatches(color, 1) : [];
    const bestMatch = closestMatches[0];

    return (
        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
            <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-semibold text-gray-700">{label}</label>
                {bestMatch && (
                    <span className="text-[11px] bg-blue-50 text-blue-700 font-medium px-2 py-0.5 rounded-full border border-blue-100 font-sans">
                        Match: <span className="font-bold">{bestMatch.brand} {bestMatch.code}</span> ({bestMatch.name})
                    </span>
                )}
            </div>
            <div className="mt-1 flex rounded-md shadow-sm">
                 <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-500 text-sm">#</span>
                <input
                    type="text"
                    value={color.startsWith('#') ? color.substring(1).toUpperCase() : color.toUpperCase()}
                    onChange={handleHexChange}
                    disabled={disabled}
                    className="focus:ring-blue-500 focus:border-blue-500 block w-full rounded-none pl-3 sm:text-sm border-gray-300 bg-white"
                    maxLength={6}
                />
                <label className="relative -ml-px block">
                     <span className="sr-only">Pick a color</span>
                     <input
                        type="color"
                        value={isValidHex ? color : '#ffffff'} // color picker needs a valid hex
                        onChange={(e) => onChange(e.target.value)}
                        disabled={disabled}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div
                        className="h-full p-4 border border-gray-300 rounded-r-md cursor-pointer transition-transform active:scale-95"
                        style={{ backgroundColor: isValidHex ? color : 'transparent' }}
                    />
                </label>
            </div>
        </div>
    );
};


const CustomColorPicker: React.FC<CustomColorPickerProps> = ({ wallLabel, trimLabel, accentLabel }) => {
    const { activeProject, handleCustomColorChange, isAnyLoading } = useAppContext();
    const colors = activeProject?.customColors || { wall: '', trim: '', accent: ''};

    const handleColorChange = (part: 'wall' | 'trim' | 'accent', newColor: string) => {
        handleCustomColorChange({ ...colors, [part]: newColor });
    };

    return (
        <div className="space-y-3">
            <p className="text-xs text-gray-500 mb-2">Pick custom colors or enter hex codes. We'll automatically match them to real manufacturer colors.</p>
            <ColorInput
                label={wallLabel}
                color={colors.wall}
                onChange={(c) => handleColorChange('wall', c)}
                disabled={isAnyLoading}
            />
            <ColorInput
                label={trimLabel}
                color={colors.trim}
                onChange={(c) => handleColorChange('trim', c)}
                disabled={isAnyLoading}
            />
            <ColorInput
                label={accentLabel}
                color={colors.accent}
                onChange={(c) => handleColorChange('accent', c)}
                disabled={isAnyLoading}
            />
        </div>
    );
};

export default CustomColorPicker;
