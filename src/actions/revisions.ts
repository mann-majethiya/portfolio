'use server';

import { z } from 'zod';
import { adminAction } from '@/lib/auth-guard';
import { invalidateTagsNow } from '@/lib/cache';
import {
  listEntityRevisions,
  restoreRevisionSchema,
  restoreRevisionService,
  type RevisionEntityType,
} from '@/lib/admin/revisions-service';

const entityQuerySchema = z.object({
  entityType: z.enum([
    'site_settings',
    'page',
    'section',
    'discipline',
    'project',
    'skill_group',
    'skill',
  ]),
  entityId: z.string().uuid(),
});

export const listEntityRevisionsAction = adminAction(entityQuerySchema, async (input) => {
  return listEntityRevisions(input.entityType as RevisionEntityType, input.entityId);
});

export const restoreRevisionAction = adminAction(restoreRevisionSchema, async (input, admin) => {
  const res = await restoreRevisionService(input.revisionId, admin.email);
  if (res.cacheTags.length > 0) {
    invalidateTagsNow(...res.cacheTags);
  }
  return res;
});
