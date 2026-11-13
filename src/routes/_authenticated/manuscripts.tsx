import { createFileRoute, useRouter } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';
import { useEffect, useState } from "react";
import { FilePicker, OpenFile, uploadToStorage } from "@/components/file-upload";
import { addManuscriptFile, listManuscriptFiles } from "@/functions/files.functions";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { PageHeader, StatusPill } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAccess } from "@/lib/access";
import { formatDate } from "@/lib/format";
import { canReview } from "@/lib/roles";
import { listBooks, listManuscripts, setManuscriptStatus, submitManuscript } from "@/functions/db.functions";

type ManuscriptStatus =
  | "submitted"
  | "under_review"
  | "revision_requested"
  | "accepted"
  | "rejected";

const MANUSCRIPT_STATUSES: ManuscriptStatus[] = [
  "submitted",
  "under_review",
  "revision_requested",
  "accepted",
  "rejected",
];

export const Route = createFileRoute("/_authenticated/manuscripts")({
  head: () => pageHead('Manuscripts', 'Your manuscript submissions and their current status.'),
  loader: async () => {
    const [manuscripts, books] = await Promise.all([listManuscripts(), listBooks()]);
    return { manuscripts, books };
  },
  component: ManuscriptsPage,
});

function ManuscriptsPage() {
  const { manuscripts, books } = Route.useLoaderData();
  const access = useAccess();
  const isEditor = canReview(access.roles);

  return (
    <>
      <PageHeader
        eyebrow="Module 2"
        title="Manuscripts"
        description="Authors submit their work here. Editors and admins move a manuscript through review."
      >
        <SubmitManuscriptDialog books={books} />
      </PageHeader>

      <DataTable
        rows={manuscripts}
        rowKey={(row) => row.id}
        emptyMessage="No manuscripts yet. Authors can submit one with the button above."
        columns={[
          {
            header: "Manuscript",
            cell: (row) => (
              <div className="max-w-xs">
                <p className="font-medium text-foreground">{row.title}</p>
                {row.synopsis && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{row.synopsis}</p>
                )}
              </div>
            ),
          },
          { header: "Author", cell: (row) => row.authorName },
          { header: "Genre", cell: (row) => row.genre ?? "—" },
          { header: "Language", cell: (row) => row.language },
          {
            header: "Words",
            cell: (row) => (row.word_count == null ? "—" : row.word_count.toLocaleString()),
          },
          {
            header: "Status",
            cell: (row) =>
              isEditor ? (
                <StatusControl id={row.id} status={row.status as ManuscriptStatus} />
              ) : (
                <StatusPill>{row.status}</StatusPill>
              ),
          },
          { header: "Received", cell: (row) => formatDate(row.submitted_at) },
          { header: "Files", cell: (row) => <FilesDialog id={row.id} title={row.title} /> },
        ]}
      />
    </>
  );
}

function StatusControl({ id, status }: { id: string; status: ManuscriptStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function change(next: string) {
    if (next === status) return;
    setBusy(true);
    try {
      await setManuscriptStatus({ data: { id, status: next as ManuscriptStatus } });
      await router.invalidate();
      toast.success("Manuscript status updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Select value={status} onValueChange={change} disabled={busy}>
      <SelectTrigger className="h-8 w-[12rem] capitalize" aria-label="Manuscript status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {MANUSCRIPT_STATUSES.map((value) => (
          <SelectItem key={value} value={value} className="capitalize">
            {value.replace(/_/g, " ")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SubmitManuscriptDialog({ books }: { books: { id: string; title: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [wordCount, setWordCount] = useState("");
  const [bookId, setBookId] = useState("none");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("English");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await submitManuscript({
        data: {
          title,
          synopsis,
          word_count: wordCount,
          book_id: bookId === "none" ? "" : bookId,
          genre,
          language,
        },
      });
      setOpen(false);
      setTitle("");
      setSynopsis("");
      setWordCount("");
      setBookId("none");
      setGenre("");
      setLanguage("English");
      await router.invalidate();
      toast.success("Manuscript submitted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit the manuscript.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Submit a manuscript</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Submit a manuscript</DialogTitle>
          <DialogDescription>
            It is recorded under your account with the status “submitted”.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ms-title">Title</Label>
            <Input
              id="ms-title"
              value={title}
              required
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ms-synopsis">Synopsis</Label>
            <Textarea
              id="ms-synopsis"
              rows={4}
              value={synopsis}
              onChange={(event) => setSynopsis(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ms-genre">Genre</Label>
              <Input id="ms-genre" value={genre} onChange={(e) => setGenre(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ms-language">Language</Label>
              <Input id="ms-language" value={language} required onChange={(e) => setLanguage(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ms-words">Word count</Label>
              <Input
                id="ms-words"
                type="number"
                min={0}
                value={wordCount}
                onChange={(event) => setWordCount(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Linked book</Label>
              <Select value={bookId} onValueChange={setBookId}>
                <SelectTrigger aria-label="Linked book">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not linked yet</SelectItem>
                  {books.map((book) => (
                    <SelectItem key={book.id} value={book.id}>
                      {book.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Submitting…" : "Submit manuscript"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type MsFile = Awaited<ReturnType<typeof listManuscriptFiles>>[number];
function FilesDialog({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<MsFile[]>([]);
  const load = () => listManuscriptFiles({ data: { manuscriptId: id } }).then(setFiles).catch((e) => toast.error(e.message));
  useEffect(() => { if (open) void load(); }, [open]);
  const upload = (kind: "manuscript" | "supporting") => async (file: File) => {
    const path = await uploadToStorage(`manuscripts/${id}`, file);
    await addManuscriptFile({ data: { manuscriptId: id, kind, fileName: file.name, filePath: path } });
    await load();
  };
  const versions = files.filter((f) => f.kind === "manuscript");
  const docs = files.filter((f) => f.kind === "supporting");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">Files</Button></DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>Files — {title}</DialogTitle></DialogHeader>
        <section className="space-y-2">
          <h3 className="font-medium">Manuscript versions</h3>
          <FilePicker label="Upload new version" onUpload={upload("manuscript")} />
          {versions.length ? <ul className="space-y-1 text-sm">{versions.map((f) => <li key={f.id}>Version {f.version}: <OpenFile path={f.file_path} name={f.file_name} /> · {formatDate(f.created_at)}</li>)}</ul> : <p className="text-sm text-muted-foreground">No versions uploaded.</p>}
        </section>
        <section className="space-y-2">
          <h3 className="font-medium">Supporting documents</h3>
          <FilePicker label="Upload document" onUpload={upload("supporting")} />
          {docs.length ? <ul className="space-y-1 text-sm">{docs.map((f) => <li key={f.id}><OpenFile path={f.file_path} name={f.file_name} /> · {formatDate(f.created_at)}</li>)}</ul> : <p className="text-sm text-muted-foreground">No documents uploaded.</p>}
        </section>
      </DialogContent>
    </Dialog>
  );
}
