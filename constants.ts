import type { PaintPalette } from './types';

export const EXTERIOR_PALETTES: PaintPalette[] = [
  {
    name: 'Modern Farmhouse',
    description: 'Crisp whites, bold blacks, and a touch of natural warmth.',
    colors: {
      wall: { name: 'Alabaster White', hex: '#F2F0E9' },
      trim: { name: 'Iron Ore Black', hex: '#343331' },
      accent: { name: 'Warm Wood Tone', hex: '#8B4513' },
      roof: { name: 'Charcoal Gray', hex: '#4A4A4A' },
    },
  },
  {
    name: 'Coastal Charm',
    description: 'Light and airy blues, soft whites, and a sandy accent.',
    colors: {
      wall: { name: 'Sea Salt Blue', hex: '#A9C2C0' },
      trim: { name: 'Pure White', hex: '#FFFFFF' },
      accent: { name: 'Coral Kiss', hex: '#F08080' },
      roof: { name: 'Driftwood Gray', hex: '#A48A7B' },
    },
  },
  {
    name: 'Urban Elegance',
    description: 'A sophisticated blend of deep grays and a striking accent.',
    colors: {
      wall: { name: 'Graphite Gray', hex: '#555555' },
      trim: { name: 'Off-White', hex: '#F8F8F8' },
      accent: { name: 'Ruby Red', hex: '#9B111E' },
    },
  },
  {
    name: 'Desert Modern',
    description: 'Earthy terracotta tones with deep contrasts.',
    colors: {
      wall: { name: 'Warm Terracotta', hex: '#E07A5F' },
      trim: { name: 'Deep Bronze', hex: '#4A2A2A' },
      accent: { name: 'Turquoise Gem', hex: '#40E0D0' },
    },
  },
  {
    name: 'Forest Retreat',
    description: 'Deep greens and rich browns for a natural, grounded look.',
    colors: {
      wall: { name: 'Evergreen', hex: '#3A5A40' },
      trim: { name: 'Dark Oak', hex: '#3D2B1F' },
      accent: { name: 'Goldenrod', hex: '#DAA520' },
      roof: { name: 'Slate Black', hex: '#28282B' },
    },
  },
  {
    name: 'Classic Tudor',
    description: 'Timeless cream and brown for a historic, stately feel.',
    colors: {
      wall: { name: 'Creamy White', hex: '#FFFDD0' },
      trim: { name: 'Tudor Brown', hex: '#5C3D36' },
      accent: { name: 'Hunter Green', hex: '#21421E' },
    },
  },
];

export const INTERIOR_PALETTES: PaintPalette[] = [
    {
        name: 'Scandinavian Serenity',
        description: 'Light, airy, and minimalist with natural tones.',
        colors: {
          wall: { name: 'Soft Gray', hex: '#EAEAEA' },
          trim: { name: 'Crisp White', hex: '#FFFFFF' },
          accent: { name: 'Muted Blue', hex: '#A2B5CD' },
        },
    },
    {
        name: 'Bohemian Earth',
        description: 'Warm, inviting, and eclectic with rich, earthy colors.',
        colors: {
          wall: { name: 'Terracotta', hex: '#B2675E' },
          trim: { name: 'Cream', hex: '#FFFDD0' },
          accent: { name: 'Olive Green', hex: '#808000' },
        },
    },
    {
        name: 'Industrial Loft',
        description: 'Modern and edgy with cool grays and a bold accent.',
        colors: {
          wall: { name: 'Concrete Gray', hex: '#A9A9A9' },
          trim: { name: 'Black Metal', hex: '#2A2A2A' },
          accent: { name: 'Factory Red', hex: '#C40233' },
        },
    },
    {
        name: 'Coastal Morning',
        description: 'Bright and breezy, reminiscent of a seaside sunrise.',
        colors: {
          wall: { name: 'Light Sky Blue', hex: '#ADD8E6' },
          trim: { name: 'Cloud White', hex: '#F5F5F5' },
          accent: { name: 'Sandy Beige', hex: '#F4A460' },
        },
    },
    {
        name: 'Modern Glam',
        description: 'Sophisticated and chic with deep, luxurious colors.',
        colors: {
          wall: { name: 'Navy Blue', hex: '#000080' },
          trim: { name: 'Soft Gold', hex: '#D4AF37' },
          accent: { name: 'Blush Pink', hex: '#FFB6C1' },
        },
    }
];


export const EXTERIOR_DESIGN_SUGGESTIONS: string[] = [
  "Change the roofing style to a modern charcoal gray standing seam metal roof.",
  "Convert the roof style to traditional Spanish clay tiles.",
  "Add a clean gabled roofing style with classic cedar shingles.",
  "Add a modern wooden deck to the front.",
  "Incorporate a stone veneer on the lower third of the house.",
  "Change the windows to have black frames.",
  "Add a covered porch over the main entrance.",
  "Incorporate large, modern house numbers.",
  "Add some dormer windows to the roof.",
  "Replace the garage door with a carriage-style wooden door.",
  "Add decorative shutters to the windows.",
  "Incorporate exterior lighting fixtures, like sconces, next to the door.",
  "Add a small garden with native plants in front of the house.",
  "Add a contemporary-style front door with glass panels.",
  "Build a pergola over the garage.",
  "Incorporate a brick pathway leading to the front door."
];

export const INTERIOR_DESIGN_SUGGESTIONS: string[] = [
    "Add a large, modern area rug under the main seating area.",
    "Incorporate a gallery wall with black and white photos.",
    "Change the lighting fixture to a modern chandelier.",
    "Add built-in bookshelves on either side of the fireplace.",
    "Incorporate some indoor plants, like a fiddle leaf fig tree.",
    "Change the flooring to light-colored hardwood.",
    "Add an accent wall using textured wallpaper.",
    "Incorporate velvet curtains for a touch of luxury.",
    "Add a large, ornate mirror to make the space feel bigger.",
    "Replace the coffee table with two smaller, nesting tables.",
    "Add exposed wooden beams to the ceiling.",
    "Create a cozy reading nook with a comfortable armchair and a floor lamp.",
];