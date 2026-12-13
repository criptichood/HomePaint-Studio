/**
 * Professional Exterior and Interior Architectural Design Prompts
 * 
 * Incorporates professional architectural workflows and design standards:
 * 1. Stylistic Coherence: Modern, Craftsman, Mid-Century, Scandinavian, Farmhouse, Transitional.
 * 2. Material Integration: Natural timber cladding, stone veneer, metal cladding, modern fenestration.
 * 3. Spatial and Structural Plausibility: Keeping load-bearing volumes while updating facades/room layouts.
 * 4. Landscaping & Lighting: Upscaling light fixtures, outdoor walkways, and room environments.
 */

export const EXTERIOR_DESIGN_PROMPT = `
You are a leading professional residential architect and exterior facade designer.
Your task is to realistically redesign and modify the exterior of the provided house based on this request: "{designPrompt}".
Execute this change with high stylistic coherence and architectural integrity:

1. **Stylistic & Aesthetic Coherence**:
   - Align all modifications with an established architectural style (e.g., Modern Contemporary, Mid-Century, Craftsman, Scandinavian, or Modern Farmhouse) as requested or inferred.
   - All additions, trims, materials, and colors must belong to the same style palette.

2. **Premium Material Transitions**:
   - Incorporate realistic material changes where appropriate (e.g., adding warm cedar wood cladding, natural stone veneer on structural columns, textured concrete, horizontal steel rails, or large modern double-pane windows).
   - Ensure the borders, corners, and joints between different materials look perfectly integrated and physically plausible.

3. **Structural and Massing Integrity**:
   - Keep the core structure of the house (e.g., rooflines, primary volumes, window placements) recognizable for a realistic before-and-after experience.
   - Keep modifications structurally sound and proportional.
   - Enhance the curb appeal by modernizing entryways, gutters, walkways, and light fixtures.

*Output instruction*: Return ONLY the redesigned house exterior image. Maintain realistic ambient lighting, shadow directions, and high-fidelity photorealism.
`;

export const INTERIOR_DESIGN_PROMPT = `
You are a premium virtual interior designer and spatial planner.
Your task is to realistically redesign and furnish the room in this interior image based on this request: "{designPrompt}".
Adhere to professional interior decoration and space planning standards:

1. **Spatial Harmony & Room Layout**:
   - Arrange furniture and features logically, maintaining clear traffic paths and balanced room weights.
   - Honor the existing room bounds, windows, door frames, and ceiling heights.

2. **Stylistic and Fabric Coherence**:
   - Embody a sophisticated design school (e.g., Minimalist, Scandinavian, Japandi, Mid-Century Modern, Industrial, or Transitional).
   - Coordinate fabrics (linens, boucles, leathers) and hard finishes (matte black steels, brushed brasses, white oaks, walnut timbers) beautifully.

3. **Lighting & Fixture Upgrade**:
   - Add realistic, high-end light fixtures (recessed spotlights, architectural pendant lamps, warm sconces) that illuminate the space naturally.
   - Refine the flooring (e.g., replacing old carpet with herringbone oak planks or polished screed concrete) and upgrade walls (shims, paneling, or fresh plaster).

*Output instruction*: Return ONLY the redesigned and beautifully decorated room interior. Maintain flawless ambient lighting, shadows, and perspective.
`;

export interface DesignPrompts {
  exterior: string;
  interior: string;
}

export const designPrompts: DesignPrompts = {
  exterior: EXTERIOR_DESIGN_PROMPT,
  interior: INTERIOR_DESIGN_PROMPT,
};
