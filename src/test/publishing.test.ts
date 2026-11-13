import { describe, expect, it } from 'vitest';
import { canDecideReview, canRecordPayments, REVIEW_DECISIONS, validateRoyaltyRate, validateSale } from '@/lib/publishing';

describe('publishing rules', () => {
  it('maps Accept to accepted', () => expect(REVIEW_DECISIONS.approved).toBe('accepted'));
  it('maps Reject to rejected', () => expect(REVIEW_DECISIONS.declined).toBe('rejected'));
  it('maps Request Revision to revision_requested', () => expect(REVIEW_DECISIONS.revision_requested).toBe('revision_requested'));
  it('only permits assigned Editors or Admins to decide', () => {
    expect(canDecideReview(['editor'], 'editor-1', 'editor-1')).toBe(true);
    expect(canDecideReview(['editor'], 'editor-2', 'editor-1')).toBe(false);
    expect(canDecideReview(['author'], 'author', 'author')).toBe(false);
    expect(canDecideReview(['production'], 'production', 'production')).toBe(false);
    expect(canDecideReview(['admin'], 'admin', 'editor-1')).toBe(true);
  });
  it('restricts payment recording to Admins and Editors', () => {
    expect(canRecordPayments(['admin'])).toBe(true);
    expect(canRecordPayments(['editor'])).toBe(true);
    expect(canRecordPayments(['author'])).toBe(false);
    expect(canRecordPayments(['production'])).toBe(false);
  });
  it('rejects zero, negative and fractional sales quantities', () => {
    for (const quantity of [0, -1, 1.5]) expect(() => validateSale(quantity, 100)).toThrow();
    expect(() => validateSale(1, 100)).not.toThrow();
  });
  it('rejects negative sales revenue', () => expect(() => validateSale(1, -1)).toThrow());
  it('limits royalty rates to 0 through 100 percent', () => {
    expect(() => validateRoyaltyRate(-1)).toThrow();
    expect(() => validateRoyaltyRate(101)).toThrow();
    expect(() => validateRoyaltyRate(10)).not.toThrow();
  });
});
import { toCsv } from '@/lib/report-export';
describe('report CSV export', () => {
  it('quotes values containing commas and quotes', () => {
    expect(toCsv([['a,b', 'say "hi"', 3]])).toBe('"a,b","say ""hi""",3');
  });
});
