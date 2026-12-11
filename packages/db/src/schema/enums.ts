import { pgEnum } from 'drizzle-orm/pg-core'

export const entityTypeEnum = pgEnum('entity_type', [
  'movie',
  'tv',
  'person',
  'company',
  'collection',
  'anime',
  'season',
  'episode',
])

export const mediaTypeEnum = pgEnum('media_type', ['movie', 'tv'])

export const contributorTypeEnum = pgEnum('contributor_type', [
  'human',
  'bot',
  'importer',
])

export const contributorStatusEnum = pgEnum('contributor_status', [
  'active',
  'suspended',
  'retired',
])

export const trustLevelEnum = pgEnum('trust_level', [
  'new',
  'trusted',
  'verified',
  'system',
])

export const sourceKindEnum = pgEnum('source_kind', [
  'provider',
  'api',
  'importer',
  'manual',
  'community',
])

export const claimStatusEnum = pgEnum('claim_status', [
  'pending',
  'accepted',
  'rejected',
  'superseded',
  'withdrawn',
])

export const editStatusEnum = pgEnum('edit_status', [
  'pending',
  'approved',
  'rejected',
  'withdrawn',
])

export const moderationActionEnum = pgEnum('moderation_action', [
  'approved',
  'rejected',
  'requested_changes',
  'withdrawn',
])

export const imagePermissionEnum = pgEnum('image_permission', [
  'unknown',
  'allowed',
  'restricted',
  'editorial_only',
])
