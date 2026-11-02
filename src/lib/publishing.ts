import type { AppRole } from './roles';

export const REVIEW_DECISIONS = { approved: 'accepted', declined: 'rejected', revision_requested: 'revision_requested' } as const;
export type ReviewDecision = keyof typeof REVIEW_DECISIONS;
export function canDecideReview(roles: readonly AppRole[], userId: string, reviewerId: string) {
  return roles.includes('admin') || (roles.includes('editor') && userId === reviewerId);
}
export function canRecordPayments(roles: readonly AppRole[]) {
  return roles.includes('admin') || roles.includes('editor');
}
export function validateSale(quantity: number, revenue: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Quantity must be a positive whole number.');
  if (!Number.isFinite(revenue) || revenue < 0) throw new Error('Revenue must be zero or greater.');
}
export function validateRoyaltyRate(rate: number) {
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error('Royalty rate must be between 0 and 100%.');
}