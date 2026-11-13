import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { AppRole } from "@/lib/roles";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type Client = SupabaseClient<Database>;
type Enums = Database["public"]["Enums"];
type BookStatus = Enums["book_status"];
type ManuscriptStatus = Enums["manuscript_status"];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// A person can always read their own role rows, so this is a trustworthy
// server-side check that never needs the service-role key.
async function myRoles(supabase: Client, userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.role as AppRole);
}

function requireRole(roles: AppRole[], allowed: readonly AppRole[], message: string) {
  if (!allowed.some((role) => roles.includes(role))) {
    throw new Error(message);
  }
}

function text(value: string) {
  return value.trim();
}

function textOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function numberOrNull(value: number | string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------
export const getMyAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile, error: profileError }, roles] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, phone, address")
        .eq("id", userId)
        .maybeSingle(),
      myRoles(supabase, userId),
    ]);
    if (profileError) throw new Error(profileError.message);

    return {
      userId,
      email: profile?.email ?? "",
      fullName: profile?.full_name ?? "",
      phone: profile?.phone ?? "",
      address: profile?.address ?? "",
      roles,
    };
  });

export interface ProfileInput {
  full_name: string;
  phone: string;
  address: string;
}

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ProfileInput) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({
        full_name: text(data.full_name),
        phone: textOrNull(data.phone),
        address: textOrNull(data.address),
      })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
async function countWhere(
  client: Client,
  table: "books" | "manuscripts" | "manuscript_reviews" | "contracts" | "royalties",
  column?: string,
  value?: string,
) {
  let query = client.from(table).select("id", { count: "exact", head: true });
  if (column && value) query = query.eq(column, value);
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export const getDashboard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const [
      books,
      manuscripts,
      pendingReviews,
      activeContracts,
      pendingRoyalties,
      recentManuscripts,
      notifications,
      unread,
      roles,
    ] = await Promise.all([
      countWhere(supabase, "books"),
      countWhere(supabase, "manuscripts"),
      countWhere(supabase, "manuscript_reviews", "status", "pending"),
      countWhere(supabase, "contracts", "status", "active"),
      countWhere(supabase, "royalties", "status", "pending"),
      supabase
        .from("manuscripts")
        .select("id, title, status, submitted_at, author:profiles!manuscripts_author_id_fkey ( full_name )")
        .order("submitted_at", { ascending: false })
        .limit(5),
      supabase
        .from("notifications")
        .select("id, title, message, type, is_read, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false),
      myRoles(supabase, userId),
    ]);

    for (const result of [recentManuscripts, notifications]) {
      if (result.error) throw new Error(result.error.message);
    }

    return {
      roles,
      counts: {
        books,
        manuscripts,
        pendingReviews,
        activeContracts,
        pendingRoyalties,
        unreadNotifications: unread.count ?? 0,
      },
      recentManuscripts: (recentManuscripts.data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        status: row.status,
        submittedAt: row.submitted_at,
        author: row.author?.full_name || "Unnamed",
      })),
      notifications: notifications.data ?? [],
    };
  });

// ---------------------------------------------------------------------------
// Book catalog and inventory
// ---------------------------------------------------------------------------
export const listBooks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("books")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export interface BookInput {
  id: string | undefined;
  title: string;
  subtitle: string;
  isbn: string;
  language: string;
  category: string;
  description: string;
  status: BookStatus;
  published_date: string;
  stock_quantity: number;
  expected_stock_quantity?: number;
  author_name?: string;
  edition?: string;
  price?: number | string;
  planned_publication_date?: string;
}

async function writeBook(context: { supabase: Client; userId: string }, data: BookInput) {
  requireRole(
    await myRoles(context.supabase, context.userId),
    ["admin", "editor", "production"],
    "Only admins, editors and production staff can change the catalog.",
  );

  const payload = {
    title: text(data.title),
    subtitle: textOrNull(data.subtitle),
    isbn: textOrNull(data.isbn),
    language: text(data.language) || "English",
    category: textOrNull(data.category),
    description: textOrNull(data.description),
    status: data.status,
    published_date: textOrNull(data.published_date),
    stock_quantity: numberOrNull(data.stock_quantity) ?? 0,
    author_name: textOrNull(data.author_name ?? ""),
    edition: textOrNull(data.edition ?? ""),
    price: data.price === undefined || data.price === "" ? null : numberOrNull(data.price),
    ...(data.planned_publication_date !== undefined ? { planned_publication_date: textOrNull(data.planned_publication_date) } : {}),
  };

  if (data.id && data.expected_stock_quantity === undefined) throw new Error('Reload the book before saving.');
  const query = data.id
    ? context.supabase.from("books").update(payload).eq("id", data.id).eq('stock_quantity', data.expected_stock_quantity ?? 0)
    : context.supabase.from("books").insert({ ...payload, created_by: context.userId });

  const { data: saved, error } = await query.select('id').maybeSingle();
  if (error) throw new Error(error.message);
  if (!saved) throw new Error('Stock changed while this book was open. Reload the book and try again.');
  return { ok: true };
}

export const createBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: BookInput) => input)
  .handler(async ({ data, context }) => writeBook(context, data));

export const updateBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: BookInput) => input)
  .handler(async ({ data, context }) => writeBook(context, data));

// ---------------------------------------------------------------------------
// Manuscripts
// ---------------------------------------------------------------------------
export const listManuscripts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("manuscripts")
      .select(
        "id, title, synopsis, genre, language, word_count, status, submitted_at, book_id, author_id, author:profiles!manuscripts_author_id_fkey ( full_name )",
      )
      .order("submitted_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      authorName: row.author?.full_name || "Unnamed",
    }));
  });

export interface ManuscriptInput {
  title: string;
  synopsis: string;
  word_count: number | string;
  book_id: string;
  genre?: string;
  language?: string;
}

export const submitManuscript = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ManuscriptInput) => input)
  .handler(async ({ data, context }) => {
    const { data: saved, error } = await context.supabase.from("manuscripts").insert({
      title: text(data.title),
      synopsis: textOrNull(data.synopsis),
      word_count: numberOrNull(data.word_count),
      book_id: textOrNull(data.book_id),
      genre: textOrNull(data.genre ?? ""),
      language: text(data.language ?? "") || "English",
      author_id: context.userId,
      status: "submitted",
    }).select("id").single();
    if (error) throw new Error(error.message);
    return { ok: true, id: saved.id };
  });

export interface ManuscriptStatusInput {
  id: string;
  status: ManuscriptStatus;
}

export const setManuscriptStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ManuscriptStatusInput) => input)
  .handler(async ({ data, context }) => {
    requireRole(
      await myRoles(context.supabase, context.userId),
      ["admin", "editor"],
      "Only admins and editors can move a manuscript through review.",
    );
    const { error } = await context.supabase
      .from("manuscripts")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// Editing and review (read-only for now)
// ---------------------------------------------------------------------------
export const listReviews = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("manuscript_reviews")
      .select(
        "id, status, comments, reviewed_at, created_at, manuscript_id, reviewer_id, manuscript:manuscripts ( title ), reviewer:profiles!manuscript_reviews_reviewer_id_fkey ( full_name )",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      manuscriptTitle: row.manuscript?.title ?? "Manuscript removed",
      reviewerName: row.reviewer?.full_name || "Unnamed",
    }));
  });

// ---------------------------------------------------------------------------
// Contracts and royalties (read-only for now)
// ---------------------------------------------------------------------------
export const listContracts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("contracts")
      .select("*, book:books ( title ), author:profiles!contracts_author_id_fkey ( full_name )")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      bookTitle: row.book?.title ?? "Book removed",
      authorName: row.author?.full_name || "Author not linked",
    }));
  });

export const listRoyalties = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("royalties")
      .select("*, contract:contracts ( contract_number ), book:books ( title )")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      contractNumber: row.contract?.contract_number ?? "—",
      bookTitle: row.book?.title ?? "—",
    }));
  });

// ---------------------------------------------------------------------------
// Production and distribution (read-only for now)
// ---------------------------------------------------------------------------
export const listSales = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("sales_records")
      .select("*, book:books ( title )")
      .order("sale_date", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      ...row,
      bookTitle: row.book?.title ?? "Book removed",
    }));
  });

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export const markMyNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("user_id", context.userId)
      .eq("is_read", false);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ---------------------------------------------------------------------------
// User and account management (admins only)
// ---------------------------------------------------------------------------
export const listAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    requireRole(await myRoles(context.supabase, context.userId), ["admin"], "Admins only.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles, error: profilesError }, { data: roleRows, error: rolesError }] =
      await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("id, full_name, email, phone, created_at")
          .order("created_at", { ascending: false }),
        supabaseAdmin.from("user_roles").select("user_id, role"),
      ]);
    if (profilesError) throw new Error(profilesError.message);
    if (rolesError) throw new Error(rolesError.message);

    const rolesByUser = new Map<string, AppRole[]>();
    for (const row of roleRows ?? []) {
      const list = rolesByUser.get(row.user_id) ?? [];
      list.push(row.role as AppRole);
      rolesByUser.set(row.user_id, list);
    }

    return (profiles ?? []).map((profile) => ({
      ...profile,
      roles: rolesByUser.get(profile.id) ?? [],
    }));
  });

export interface RoleInput {
  userId: string;
  role: AppRole;
}

export const assignRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: RoleInput) => input)
  .handler(async ({ data, context }) => {
    requireRole(
      await myRoles(context.supabase, context.userId),
      ["admin"],
      "Only admins can change roles.",
    );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: data.userId, role: data.role });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removeRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: RoleInput) => input)
  .handler(async ({ data, context }) => {
    requireRole(
      await myRoles(context.supabase, context.userId),
      ["admin"],
      "Only admins can change roles.",
    );

    if (data.role === "admin") {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { count, error: countError } = await supabaseAdmin
        .from("user_roles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      if (countError) throw new Error(countError.message);
      if ((count ?? 0) <= 1) {
        throw new Error("At least one admin account is required, so this can't be removed.");
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId)
      .eq("role", data.role);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
