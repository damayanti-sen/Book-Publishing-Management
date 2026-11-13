import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uuid = z.string().uuid();
const BUCKET = "publishing-files";

export const listManuscriptFiles = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ manuscriptId: uuid }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.from("manuscript_files")
      .select("id, kind, version, file_name, file_path, created_at").eq("manuscript_id", data.manuscriptId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const addManuscriptFile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ manuscriptId: uuid, kind: z.enum(["manuscript", "supporting"]), fileName: z.string().min(1), filePath: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    if (!data.filePath.startsWith(`manuscripts/${data.manuscriptId}/`)) throw new Error("Invalid file location.");
    const { error } = await context.supabase.from("manuscript_files").insert({
      manuscript_id: data.manuscriptId, kind: data.kind, file_name: data.fileName, file_path: data.filePath, uploaded_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getFileLink = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ path: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const { data: link, error } = await context.supabase.storage.from(BUCKET).createSignedUrl(data.path, 300);
    if (error || !link) throw new Error(error?.message ?? "File not available.");
    return { url: link.signedUrl };
  });

export const listProductionWork = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    const [files, orders, dists] = await Promise.all([
      sb.from("production_files").select("*, book:books ( title )").order("created_at", { ascending: false }),
      sb.from("print_orders").select("*, book:books ( title )").order("order_date", { ascending: false }),
      sb.from("distributions").select("*, book:books ( title )").order("created_at", { ascending: false }),
    ]);
    const err = files.error ?? orders.error ?? dists.error;
    if (err) throw new Error(err.message);
    return { files: files.data ?? [], orders: orders.data ?? [], distributions: dists.data ?? [] };
  });

export const addProductionFile = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ bookId: uuid, kind: z.enum(["typesetting", "layout", "cover"]), fileName: z.string().min(1), filePath: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    if (!data.filePath.startsWith(`production/${data.bookId}/`)) throw new Error("Invalid file location.");
    const { error } = await context.supabase.from("production_files").insert({
      book_id: data.bookId, kind: data.kind, file_name: data.fileName, file_path: data.filePath, uploaded_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const addPrintOrder = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ book_id: uuid, quantity: z.number().int().positive(), printer_name: z.string().trim().min(1), printer_details: z.string(), order_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("print_orders").insert({ ...data, printer_details: data.printer_details.trim() || null, created_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const addDistribution = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ book_id: uuid, recipient_type: z.enum(["distributor", "bookstore"]), recipient_name: z.string().trim().min(1), quantity: z.number().int().positive(), shipped_date: z.string(), shipment_details: z.string() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("distributions").insert({ ...data, shipped_date: data.shipped_date || null, shipment_details: data.shipment_details.trim() || null, created_by: context.userId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const TRACKED = { production_files: ["in_progress", "in_review", "approved"], print_orders: ["ordered", "printing", "delivered"], distributions: ["pending", "shipped", "delivered"] } as const;
export const setTrackingStatus = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ table: z.enum(["production_files", "print_orders", "distributions"]), id: uuid, status: z.string() }))
  .handler(async ({ data, context }) => {
    if (!(TRACKED[data.table] as readonly string[]).includes(data.status)) throw new Error("Invalid status.");
    const { data: saved, error } = await context.supabase.from(data.table).update({ status: data.status }).eq("id", data.id).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    if (!saved) throw new Error("Not allowed.");
    return { ok: true };
  });

export const setPlannedDate = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ bookId: uuid, date: z.string() }))
  .handler(async ({ data, context }) => {
    const { data: saved, error } = await context.supabase.from("books").update({ planned_publication_date: data.date || null }).eq("id", data.bookId).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    if (!saved) throw new Error("Not allowed.");
    return { ok: true };
  });
