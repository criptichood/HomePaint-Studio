interface PaintColor {
  brand: string;
  code: string;
  name: string;
  hex: string;
}

const COMMERCIAL_PAINT_DATABASE: PaintColor[] = [
  // Sherwin-Williams
  { brand: 'Sherwin-Williams', code: 'SW 7005', name: 'Pure White', hex: '#F2F0EB' },
  { brand: 'Sherwin-Williams', code: 'SW 7008', name: 'Alabaster', hex: '#F2EFEC' },
  { brand: 'Sherwin-Williams', code: 'SW 7015', name: 'Repose Gray', hex: '#BEC0B9' },
  { brand: 'Sherwin-Williams', code: 'SW 7029', name: 'Agreeable Gray', hex: '#D1CBC4' },
  { brand: 'Sherwin-Williams', code: 'SW 7048', name: 'Urbane Bronze', hex: '#484540' },
  { brand: 'Sherwin-Williams', code: 'SW 7069', name: 'Iron Ore', hex: '#343331' },
  { brand: 'Sherwin-Williams', code: 'SW 6244', name: 'Naval', hex: '#1F2A38' },
  { brand: 'Sherwin-Williams', code: 'SW 6258', name: 'Tricorn Black', hex: '#2E3033' },
  { brand: 'Sherwin-Williams', code: 'SW 6106', name: 'Kilim Beige', hex: '#DAC6B3' },
  { brand: 'Sherwin-Williams', code: 'SW 6477', name: 'Watery', hex: '#BFD4CE' },

  // Benjamin Moore
  { brand: 'Benjamin Moore', code: 'OC-17', name: 'White Dove', hex: '#F3F2EC' },
  { brand: 'Benjamin Moore', code: 'OC-117', name: 'Simply White', hex: '#F6F5F0' },
  { brand: 'Benjamin Moore', code: 'HC-154', name: 'Hale Navy', hex: '#19222E' },
  { brand: 'Benjamin Moore', code: 'HC-172', name: 'Revere Pewter', hex: '#CBC5B7' },
  { brand: 'Benjamin Moore', code: 'HC-166', name: 'Kendall Charcoal', hex: '#4C4D4B' },
  { brand: 'Benjamin Moore', code: 'AF-200', name: 'Secret', hex: '#B6B2B0' },
  { brand: 'Benjamin Moore', code: '2133-10', name: 'Onyx', hex: '#292B2D' },
  { brand: 'Benjamin Moore', code: 'HC-146', name: 'Wedgewood Gray', hex: '#9AB2B7' },
  { brand: 'Benjamin Moore', code: '2062-30', name: 'Blue Danube', hex: '#163A5F' },
  { brand: 'Benjamin Moore', code: 'HC-134', name: 'Dorset Gold', hex: '#C99B49' },

  // Behr
  { brand: 'Behr', code: 'PPU18-12', name: 'Swiss Coffee', hex: '#F1ECE1' },
  { brand: 'Behr', code: 'PR-W15', name: 'Ultra Pure White', hex: '#FBFBF9' },
  { brand: 'Behr', code: 'N460-7', name: 'Cracked Pepper', hex: '#2D3136' },
  { brand: 'Behr', code: 'BWC-15', name: 'Polar Bear', hex: '#F7F7F1' },
  { brand: 'Behr', code: 'MQ5-16', name: 'NYPD Navy', hex: '#262D38' },
  { brand: 'Behr', code: 'N320-2', name: 'Silver Drop', hex: '#D5D4CD' },
  { brand: 'Behr', code: 'S380-6', name: 'Dark Everglade', hex: '#223C34' },
  { brand: 'Behr', code: 'S180-5', name: 'Blueprint', hex: '#355C7D' },
  { brand: 'Behr', code: 'MQ2-24', name: 'Terracotta Clay', hex: '#C46B55' },
  { brand: 'Behr', code: 'N390-5', name: 'French Colony', hex: '#8A9E9F' }
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleanHex = hex.trim().replace(/^#/, '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(char => char + char).join('');
  }
  if (cleanHex.length !== 6) {
    return { r: 128, g: 128, b: 128 }; // Default gray fallback
  }
  const num = parseInt(cleanHex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

export function getClosestPaintMatches(hex: string, maxMatches: number = 2): PaintColor[] {
  const targetRgb = hexToRgb(hex);
  
  const scoredColors = COMMERCIAL_PAINT_DATABASE.map(color => {
    const colorRgb = hexToRgb(color.hex);
    // Euclidean distance in RGB space
    const distance = Math.sqrt(
      Math.pow(targetRgb.r - colorRgb.r, 2) +
      Math.pow(targetRgb.g - colorRgb.g, 2) +
      Math.pow(targetRgb.b - colorRgb.b, 2)
    );
    return { color, distance };
  });

  // Sort by closest match (smallest distance)
  scoredColors.sort((a, b) => a.distance - b.distance);

  return scoredColors.slice(0, maxMatches).map(item => item.color);
}
