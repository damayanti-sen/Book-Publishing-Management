import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { validateRoyaltyRate, validateSale } from '@/lib/publishing';

const uuid = z.string().uuid();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const getReviewOptions = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error } = await context.supabase.rpc('my_has_role', { wanted: 'admin' });
  if (error) throw new Error(error.message);
  if (!admin) return [];
  // Admin authorization above is required before reading other people's roles.
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: roles, error: rolesError } = await supabaseAdmin.from('user_roles').select('user_id').eq('role', 'editor');
  if (rolesError) throw new Error(rolesError.message);
  const ids = (roles ?? []).map(r => r.user_id);
  if (!ids.length) return [];
  const { data: profiles, error: profileError } = await context.supabase.from('profiles').select('id, full_name, email').in('id', ids);
  if (profileError) throw new Error(profileError.message);
  return profiles ?? [];
});
export const getContractAuthors = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin, error } = await context.supabase.rpc('my_has_role', { wanted: 'admin' });
  if (error) throw new Error(error.message);
  if (!admin) return [];
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: roles, error: roleError } = await supabaseAdmin.from('user_roles').select('user_id').eq('role', 'author');
  if (roleError) throw new Error(roleError.message);
  const ids = (roles ?? []).map(r => r.user_id);
  if (!ids.length) return [];
  const { data: profiles, error: profileError } = await context.supabase.from('profiles').select('id, full_name, email').in('id', ids);
  if (profileError) throw new Error(profileError.message);
  return profiles ?? [];
});
export const assignReview = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ manuscriptId: uuid, editorId: uuid }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('assign_review', { p_manuscript: data.manuscriptId, p_editor: data.editorId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const decideReview = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ reviewId: uuid, decision: z.enum(['approved', 'declined', 'revision_requested']), comments: z.string().trim().min(1) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('decide_review', { p_review: data.reviewId, p_decision: data.decision, p_comments: data.comments });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const contractSchema = z.object({
  id: uuid.optional(), book_id: uuid, author_id: uuid, contract_number: z.string().trim().min(1),
  contract_type: z.string().trim().min(1), terms: z.string().trim().min(1),
  status: z.enum(['draft', 'active', 'expired', 'terminated']),
  start_date: date.or(z.literal('')), end_date: date.or(z.literal('')), signed_date: date.or(z.literal('')),
  advance_amount: z.number().finite().nonnegative(), royalty_rate: z.number().finite().min(0).max(100),
});
export type ContractInput = z.infer<typeof contractSchema>;
export const saveContract = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(contractSchema)
  .handler(async ({ data, context }) => {
    validateRoyaltyRate(data.royalty_rate);
    const { id, ...fields } = data;
    const payload = { ...fields, start_date: data.start_date || null, end_date: data.end_date || null, signed_date: data.signed_date || null };
    const query = id ? context.supabase.from('contracts').update(payload).eq('id', id) : context.supabase.from('contracts').insert({ ...payload, created_by: context.userId });
    const { data: saved, error } = await query.select('id').single();
    if (error || !saved) throw new Error(error?.message ?? 'Contract could not be saved.');
    return { ok: true };
  });
export const calculateRoyalty = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ contractId: uuid, start: date, end: date }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('calculate_royalty', { p_contract: data.contractId, p_start: data.start, p_end: data.end });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const recordPayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ royaltyId: uuid, paidDate: date }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('record_royalty_payment', { p_royalty: data.royaltyId, p_date: data.paidDate });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const recordSale = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ book_id: uuid, quantity: z.number().int().positive(), sale_date: date, gross_amount: z.number().finite().nonnegative(), channel: z.enum(['direct', 'retailer', 'wholesale', 'online']) }))
  .handler(async ({ data, context }) => {
    validateSale(data.quantity, data.gross_amount);
    const { error } = await context.supabase.from('sales_records').insert({ ...data, created_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });