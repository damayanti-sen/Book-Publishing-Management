import { createFileRoute, useRouter } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';
import { useState } from "react";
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
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { canManageBooks } from "@/lib/roles";
import { createBook, listBooks, updateBook, type BookInput } from "@/functions/db.functions";

type BookStatus = "draft" | "in_production" | "published" | "out_of_print";

const BOOK_STATUSES: BookStatus[] = ["draft", "in_production", "published", "out_of_print"];

const EMPTY_BOOK = {
  title: "",
  subtitle: "",
  isbn: "",
  language: "English",
  category: "",
  description: "",
  status: "draft" as BookStatus,
  published_date: "",
  stock_quantity: "0",
  author_name: "",
  edition: "",
  price: "",
};

export const Route = createFileRoute("/_authenticated/catalog")({
  head: () => pageHead('Book Catalog', 'Publishing titles and book inventory.'),
  loader: () => listBooks(),
  component: CatalogPage,
});

function CatalogPage() {
  const books = Route.useLoaderData();
  const access = useAccess();
  const staff = canManageBooks(access.roles);
  const [editing, setEditing] = useState<(typeof books)[number] | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageHeader
        eyebrow="Module 6"
        title="Book catalog and inventory"
        description="Every title the house publishes, with its production status and stock on hand."
      >
        {staff && (
          <Dialog
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm">Add a book</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit book" : "Add a book"}</DialogTitle>
                <DialogDescription>
                  Details here feed manuscripts, contracts, sales and reports.
                </DialogDescription>
              </DialogHeader>
              <BookForm
                initial={
                  editing
                    ? {
                        title: editing.title,
                        subtitle: editing.subtitle ?? "",
                        isbn: editing.isbn ?? "",
                        language: editing.language,
                        category: editing.category ?? "",
                        description: editing.description ?? "",
                        status: editing.status as BookStatus,
                        published_date: editing.published_date ?? "",
                        stock_quantity: String(editing.stock_quantity),
                        author_name: editing.author_name ?? "",
                        edition: editing.edition ?? "",
                        price: editing.price == null ? "" : String(editing.price),
                      }
                    : EMPTY_BOOK
                }
                bookId={editing?.id}
                onDone={() => {
                  setOpen(false);
                  setEditing(null);
                }}
              />
            </DialogContent>
          </Dialog>
        )}
      </PageHeader>

      <DataTable
        rows={books}
        rowKey={(row) => row.id}
        emptyMessage="No books in the catalog yet."
        columns={[
          {
            header: "Title",
            cell: (row) => (
              <div className="max-w-sm">
                <p className="font-medium text-foreground">{row.title}</p>
                {row.subtitle && <p className="text-xs text-muted-foreground">{row.subtitle}</p>}
              </div>
            ),
          },
          { header: "Author", cell: (row) => row.author_name ?? "—" },
          { header: "Edition", cell: (row) => row.edition ?? "—" },
          { header: "Price", cell: (row) => (row.price == null ? "—" : formatMoney(row.price)) },
          { header: "Category", cell: (row) => row.category ?? "—" },
          { header: "Language", cell: (row) => row.language },
          { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
          { header: "Stock", cell: (row) => formatNumber(row.stock_quantity) },
          { header: "Published", cell: (row) => formatDate(row.published_date) },
          ...(staff
            ? [
                {
                  header: "",
                  cell: (row: (typeof books)[number]) => (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditing(row);
                        setOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                  ),
                },
              ]
            : []),
        ]}
      />
    </>
  );
}

function BookForm({
  initial,
  bookId,
  onDone,
}: {
  initial: typeof EMPTY_BOOK;
  bookId: string | undefined;
  onDone: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof EMPTY_BOOK>(key: K, value: (typeof EMPTY_BOOK)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const payload: BookInput = {
      id: bookId,
      title: form.title,
      subtitle: form.subtitle,
      isbn: form.isbn,
      language: form.language,
      category: form.category,
      description: form.description,
      status: form.status,
      published_date: form.published_date,
      stock_quantity: Number(form.stock_quantity) || 0,
      expected_stock_quantity: Number(initial.stock_quantity),
      author_name: form.author_name,
      edition: form.edition,
      price: form.price,
    };
    try {
      await (bookId ? updateBook : createBook)({ data: payload });
      await router.invalidate();
      toast.success(bookId ? "Book updated." : "Book added to the catalog.");
      onDone();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the book.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="book-title">Title</Label>
        <Input
          id="book-title"
          value={form.title}
          required
          onChange={(event) => set("title", event.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="book-subtitle">Subtitle</Label>
          <Input
            id="book-subtitle"
            value={form.subtitle}
            onChange={(event) => set("subtitle", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-author">Author</Label>
          <Input id="book-author" value={form.author_name} onChange={(e) => set("author_name", e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-edition">Edition</Label>
          <Input id="book-edition" value={form.edition} onChange={(e) => set("edition", e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-price">Price</Label>
          <Input id="book-price" type="number" min={0} step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-isbn">ISBN</Label>
          <Input
            id="book-isbn"
            value={form.isbn}
            onChange={(event) => set("isbn", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-language">Language</Label>
          <Input
            id="book-language"
            value={form.language}
            required
            onChange={(event) => set("language", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-category">Category</Label>
          <Input
            id="book-category"
            value={form.category}
            onChange={(event) => set("category", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={form.status} onValueChange={(value) => set("status", value as BookStatus)}>
            <SelectTrigger aria-label="Book status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BOOK_STATUSES.map((status) => (
                <SelectItem key={status} value={status} className="capitalize">
                  {status.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="book-date">Published date</Label>
          <Input
            id="book-date"
            type="date"
            value={form.published_date}
            onChange={(event) => set("published_date", event.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="book-stock">Stock on hand</Label>
        <Input
          id="book-stock"
          type="number"
          min={0}
          value={form.stock_quantity}
          onChange={(event) => set("stock_quantity", event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="book-description">Description</Label>
        <Textarea
          id="book-description"
          rows={3}
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
      </div>
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Saving…" : bookId ? "Save changes" : "Add book"}
      </Button>
    </form>
  );
}
