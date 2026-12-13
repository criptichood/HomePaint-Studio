# HomePaint Studio

**HomePaint Studio** is an open-source exterior and interior paint visualization, surface preparation, architectural design exploration, and painting cost estimation studio built with Next.js, React, TypeScript, Tailwind CSS, and the Google Gemini API.

**Created by:** CrypticHood

## Features

- **Surface Preparation:** Clean, declutter, prime walls, and isolate building structures with background removal before applying paint.
- **Virtual Paint Visualization:** Apply curated exterior and interior palettes, custom wall/trim/accent colors, or brush-drawn paint masks to target specific areas.
- **Real-Time Segmented Recoloring:** Detect architectural sections (roof, walls, doors, trim, ceilings) once, then preview shingle and wall paint presets instantaneously in the browser without extra API calls.
- **Design Exploration:** Iterate on renovation ideas (stone veneer, lighting, shutters, landscaping, interior accents) with conversational image editing.
- **AI Painting Cost Estimator:** Estimate dimensions, paint gallons, sheen finishes, prep labor, and multi-view measurements across front, back, side, or room elevations, with brand color matching and printable client proposals.
- **Local Project & Gallery Workspace:** Manage multiple exterior and interior projects, before/after comparison downloads, and JSON project export/import backed by IndexedDB.

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 & Lucide Icons
- **AI SDK:** `@google/genai` (server-side API routes validated with Zod)
- **Local Persistence:** Browser IndexedDB

## Getting Started

### Prerequisites

- Node.js 22+
- A Gemini API key

### Installation

```bash
npm install
```

Copy `.env.example` to `.env.local` and set your server-side Gemini API key:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_api_key_here
```

### Development

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build & Lint

```bash
npm run lint
npm run build
npm run start
```

## License

This project is licensed under the [MIT License](./LICENSE).
