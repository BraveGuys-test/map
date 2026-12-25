import rawCategoryGroups from '@data/categories/category-groups.json';
import {LocalizedTextSchema} from '@packages/shared/src/index';
import {z} from 'zod';

export const CategoryGroupDefinitionSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: LocalizedTextSchema,
  description: LocalizedTextSchema,
  sampleSubcategories: z.object({
    en: z.array(z.string().min(1)),
    fa: z.array(z.string().min(1)),
  }),
  order: z.number().int().positive(),
});

export type CategoryGroupDefinition = z.infer<typeof CategoryGroupDefinitionSchema>;

/**
 * Validated bilingual category definitions.
 * These are taxonomy definitions only — NOT actual business records.
 */
export const CATEGORY_GROUPS: readonly CategoryGroupDefinition[] = z
  .array(CategoryGroupDefinitionSchema)
  .parse(rawCategoryGroups)
  .sort((a, b) => a.order - b.order);

export function getCategoryGroupById(id: string): CategoryGroupDefinition | undefined {
  return CATEGORY_GROUPS.find((group) => group.id === id);
}

export function listCategoryGroups(): readonly CategoryGroupDefinition[] {
  return CATEGORY_GROUPS;
}
