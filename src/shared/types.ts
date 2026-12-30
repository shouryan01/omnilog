import { z } from 'zod';

export const MEDIA_TYPES = ['game', 'movie', 'show', 'book', 'music'] as const;
export const ACTIVE_MEDIA_TYPES = ['game', 'movie', 'show', 'book'] as const;
export const TRACKING_STATUSES = [
  'backlog',
  'in_progress',
  'completed',
  'paused',
  'dropped',
] as const;
export const DATE_PRECISIONS = ['exact', 'month', 'year'] as const;
export const EXTERNAL_SOURCES = [
  'tmdb',
  'igdb',
  'openlibrary',
  'googlebooks',
  'manual',
] as const;
export const SORT_OPTIONS = [
  'updated',
  'completed',
  'rating',
  'title',
  'year',
] as const;

export const mediaTypeSchema = z.enum(MEDIA_TYPES);
export const activeMediaTypeSchema = z.enum(ACTIVE_MEDIA_TYPES);
export const trackingStatusSchema = z.enum(TRACKING_STATUSES);
export const datePrecisionSchema = z.enum(DATE_PRECISIONS);
export const externalSourceSchema = z.enum(EXTERNAL_SOURCES);
export const sortOptionSchema = z.enum(SORT_OPTIONS);

export type MediaType = z.infer<typeof mediaTypeSchema>;
export type ActiveMediaType = z.infer<typeof activeMediaTypeSchema>;
export type TrackingStatus = z.infer<typeof trackingStatusSchema>;
export type DatePrecision = z.infer<typeof datePrecisionSchema>;
export type ExternalSource = z.infer<typeof externalSourceSchema>;
export type SortOption = z.infer<typeof sortOptionSchema>;

export const fuzzyDateSchema = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/);

export const itemExtraSchema = z
  .object({
    runtimeMinutes: z.number().int().positive().optional(),
    seasons: z.number().int().positive().optional(),
    episodes: z.number().int().positive().optional(),
    pages: z.number().int().positive().optional(),
    isbn: z.string().optional(),
    platforms: z.array(z.string()).optional(),
    studioOrPublisher: z.string().optional(),
  })
  .passthrough();

export type ItemExtra = z.infer<typeof itemExtraSchema>;

export const itemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  mediaType: mediaTypeSchema,
  title: z.string().min(1),
  subtitleOrCreator: z.string().nullable(),
  releaseYear: z.number().int().min(1800).max(2100).nullable(),
  overview: z.string().nullable(),
  genres: z.array(z.string()),
  coverUrl: z.string().url().nullable(),
  backdropUrl: z.string().url().nullable(),
  externalSource: externalSourceSchema,
  externalId: z.string().nullable(),
  externalUrl: z.string().url().nullable(),
  extra: itemExtraSchema.nullable(),

  status: trackingStatusSchema,
  ratingHalfStars: z.number().int().min(1).max(10).nullable(),
  startedAt: fuzzyDateSchema.nullable(),
  startedPrecision: datePrecisionSchema.nullable(),
  completedAt: fuzzyDateSchema.nullable(),
  completedPrecision: datePrecisionSchema.nullable(),
  notes: z.string().nullable(),

  createdAt: z.string(),
  updatedAt: z.string(),
  url: z.string(),
});

export type PublicItem = z.infer<typeof itemSchema>;

export const createItemInputSchema = z.object({
  mediaType: activeMediaTypeSchema,
  title: z.string().trim().min(1, 'Title is required'),
  subtitleOrCreator: z.string().trim().nullable().optional(),
  releaseYear: z.number().int().min(1800).max(2100).nullable().optional(),
  overview: z.string().trim().nullable().optional(),
  genres: z.array(z.string().trim()).optional(),
  coverUrl: z.string().url().nullable().optional(),
  backdropUrl: z.string().url().nullable().optional(),
  externalSource: externalSourceSchema.optional(),
  externalId: z.string().nullable().optional(),
  externalUrl: z.string().url().nullable().optional(),
  extra: itemExtraSchema.nullable().optional(),
  status: trackingStatusSchema.default('backlog'),
  ratingHalfStars: z.number().int().min(1).max(10).nullable().optional(),
  startedAt: fuzzyDateSchema.nullable().optional(),
  startedPrecision: datePrecisionSchema.nullable().optional(),
  completedAt: fuzzyDateSchema.nullable().optional(),
  completedPrecision: datePrecisionSchema.nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

export type CreateItemInput = z.infer<typeof createItemInputSchema>;

export const updateItemInputSchema = z.object({
  title: z.string().trim().min(1).optional(),
  subtitleOrCreator: z.string().trim().nullable().optional(),
  releaseYear: z.number().int().min(1800).max(2100).nullable().optional(),
  overview: z.string().trim().nullable().optional(),
  genres: z.array(z.string().trim()).optional(),
  status: trackingStatusSchema.optional(),
  ratingHalfStars: z.number().int().min(1).max(10).nullable().optional(),
  startedAt: fuzzyDateSchema.nullable().optional(),
  startedPrecision: datePrecisionSchema.nullable().optional(),
  completedAt: fuzzyDateSchema.nullable().optional(),
  completedPrecision: datePrecisionSchema.nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

export type UpdateItemInput = z.infer<typeof updateItemInputSchema>;

export interface PublicSummary {
  now: PublicItem[];
  recent: PublicItem[];
  counts: {
    byType: Record<MediaType, number>;
    byStatus: Record<TrackingStatus, number>;
    total: number;
  };
  siteUrl: string;
}

export interface ListItemsParams {
  type?: ActiveMediaType | 'all';
  status?: TrackingStatus | 'all';
  q?: string;
  sort?: SortOption;
  limit?: number;
  offset?: number;
}

export interface ListItemsResponse {
  items: PublicItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface TimelineMonthGroup {
  monthKey: string; // '2025-03' or '2025-unknown'
  label: string; // 'March' or 'Earlier this year'
  items: PublicItem[];
}

export interface TimelineYearGroup {
  year: string; // '2025' or 'Undated'
  months: TimelineMonthGroup[];
  count: number;
}

export interface SearchCandidate {
  externalSource: Exclude<ExternalSource, 'manual'>;
  externalId: string;
  externalUrl: string;
  mediaType: ActiveMediaType;
  title: string;
  subtitleOrCreator: string | null;
  releaseYear: number | null;
  overview: string | null;
  genres: string[];
  extra: ItemExtra | null;
}
