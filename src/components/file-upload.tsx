import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFileLink } from "@/functions/files.functions";

export async function uploadToStorage(folder: string, file: File) {
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${folder}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from("publishing-files").upload(path, file);
  if (error) throw new Error(error.message);
  return path;
}

export function FilePicker({ label, onUpload }: { label: string; onUpload: (file: File) => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  return <div className="flex flex-wrap items-center gap-2">
    <Input type="file" aria-label={label} className="max-w-xs" onChange={e => setFile(e.target.files?.[0] ?? null)} />
    <Button size="sm" disabled={!file || busy} onClick={async () => {
      if (!file) return; setBusy(true);
      try { await onUpload(file); toast.success("Uploaded."); setFile(null); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed."); }
      finally { setBusy(false); }
    }}>{busy ? "Uploading…" : label}</Button>
  </div>;
}

export function OpenFile({ path, name }: { path: string; name: string }) {
  return <button type="button" className="text-primary underline" onClick={async () => {
    try { const { url } = await getFileLink({ data: { path } }); window.open(url, "_blank", "noopener"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not open file."); }
  }}>{name}</button>;
}
