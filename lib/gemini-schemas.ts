import { z } from 'zod';

const MAX_BASE64_LENGTH = 25 * 1024 * 1024; // ~18MB binary image ceiling

export const projectTypeSchema = z.enum(['exterior', 'interior']);

export const mimeTypeSchema = z
  .string()
  .trim()
  .regex(/^image\/[a-zA-Z0-9.+-]+$/, 'Invalid image MIME type');

export const base64ImageSchema = z
  .string()
  .min(1, 'Image data is required')
  .max(MAX_BASE64_LENGTH, 'Image payload exceeds maximum size');

export const repaintRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema,
  prompt: z.string().trim().min(1, 'Paint instructions are required').max(4000),
  projectType: projectTypeSchema,
  base64MaskData: z.string().max(MAX_BASE64_LENGTH).nullable().optional(),
});

export const designRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema,
  designPrompt: z.string().trim().min(1, 'Design prompt is required').max(4000),
  projectType: projectTypeSchema,
});

export const removeBackgroundRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema,
});

export const prepareWallsRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema,
  cleanupPrompt: z.string().max(4000).default(''),
  projectType: projectTypeSchema,
});

export const estimateDimensionsRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema.optional().default('image/png'),
  projectType: projectTypeSchema,
});

export const syncMultiViewRequestSchema = z.object({
  views: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(64),
        name: z.string().trim().min(1).max(128),
        base64: base64ImageSchema,
        mimeType: mimeTypeSchema.optional().default('image/png'),
      })
    )
    .min(1, 'At least one view with an image is required')
    .max(8, 'Too many views provided'),
  projectType: projectTypeSchema,
});

export const detectLayoutRequestSchema = z.object({
  base64ImageData: base64ImageSchema,
  mimeType: mimeTypeSchema.optional().default('image/png'),
  projectType: projectTypeSchema,
});
