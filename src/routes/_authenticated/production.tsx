import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from '@tanstack/react-start';
import { PublishingForm } from '@/components/publishing-form';
import { useAccess } from '@/lib/access';
import { canSeeSales } from '@/lib/roles';
import { recordSale } from '@/functions/publishing.functions';
import type { Database } from '@/integrations/supabase/types';

import { DataTable } from "@/components/data-table";
import { PageHeader, StatCard, StatusPill } from "@/components/page-parts";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { listBooks, listSales } from "@/functions/db.functions";
import { addDistribution, addPrintOrder, addProductionFile, listProductionWork, setPlannedDate, setTrackingStatus } from "@/functions/files.functions";
import { FilePicker, OpenFile, uploadToStorage } from "@/components/file-upload";
import { isAdmin } from "@/lib/roles";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: 'Sales and Production | Book Publishing Hub' }, { name: 'description', content: 'Book sales and inventory.' }, { property: 'og:title', content: 'Sales and Production | Book Publishing Hub' }, { property: 'og:description', content: 'Book sales and inventory.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: async () => {
    const [sales, books, work] = await Promise.all([listSales(), listBooks(), listProductionWork()]);
    return { sales, books, work };
  },
  component: ProductionPage,
});

function ProductionPage() {
  const access = useAccess();
  const { sales, books, work } = Route.useLoaderData();
  const router = useRouter();
  const admin = isAdmin(access.roles);
  const saveSale = useServerFn(recordSale);

  const unitsOnHand = books.reduce((total, book) => total + (book.stock_quantity ?? 0), 0);
  const unitsSold = sales.reduce((total, sale) => total + (sale.quantity ?? 0), 0);
  const gross = sales.reduce((total, sale) => total + Number(sale.gross_amount ?? 0), 0);

  return (
    <>
      <PageHeader
        eyebrow="Module 5"
        title="Production and distribution"
      >
        {canSeeSales(access.roles) && <PublishingForm title="Record sale" action="Add sale" fields={[
          { name: 'book', label: 'Book', options: books.map(b => ({ value: b.id, label: `${b.title} — ${b.stock_quantity} in stock` })) },
          { name: 'quantity', label: 'Quantity', type: 'number', min: 1, step: '1' },
          { name: 'date', label: 'Sale date', type: 'date' },
          { name: 'revenue', label: 'Revenue', type: 'number', min: 0, step: '0.01' },
          { name: 'channel', label: 'Channel', value: 'direct', options: ['direct','retailer','wholesale','online'].map(c => ({ value: c, label: c })) },
        ]} submit={v => saveSale({ data: { book_id: (v['book'] ?? ''), quantity: Number((v['quantity'] ?? '')), sale_date: (v['date'] ?? ''), gross_amount: Number((v['revenue'] ?? '')), channel: (v['channel'] ?? '') as Database['public']['Enums']['sales_channel'] } })} />}
      </PageHeader>

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="Stock on hand" value={formatNumber(unitsOnHand)} hint="Across all titles" />
        <StatCard label="Units sold" value={formatNumber(unitsSold)} hint="All recorded sales" />
        <StatCard label="Gross sales" value={formatMoney(gross)} hint="Total recorded" />
      </div>

      <div className="space-y-10">
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Sales records</h2>
          <DataTable
            rows={sales}
            rowKey={(row) => row.id}
            emptyMessage="No sales recorded yet."
            columns={[
              { header: "Date", cell: (row) => formatDate(row.sale_date) },
              { header: "Book", cell: (row) => row.bookTitle },
              { header: "Channel", cell: (row) => <StatusPill>{row.channel}</StatusPill> },
              { header: "Quantity", cell: (row) => formatNumber(row.quantity) },
              { header: "Unit price", cell: (row) => formatMoney(row.unit_price) },
              { header: "Gross", cell: (row) => formatMoney(row.gross_amount) },
              { header: "Region", cell: (row) => row.region ?? "—" },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Inventory</h2>
          <DataTable
            rows={books}
            rowKey={(row) => row.id}
            emptyMessage="No titles in the catalog yet."
            columns={[
              { header: "Title", cell: (row) => row.title },
              { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
              { header: "Stock", cell: (row) => formatNumber(row.stock_quantity) },
              { header: "Planned publication", cell: (row) => admin ? <PlannedDate bookId={row.id} value={row.planned_publication_date ?? ""} /> : formatDate(row.planned_publication_date) },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Typesetting, layout and cover files</h2>
          <ProductionUpload books={books} onDone={() => router.invalidate()} />
          <DataTable
            rows={work.files}
            rowKey={(row) => row.id}
            emptyMessage="No production files uploaded yet."
            columns={[
              { header: "Book", cell: (row) => row.book?.title ?? "—" },
              { header: "Type", cell: (row) => <StatusPill>{row.kind}</StatusPill> },
              { header: "File", cell: (row) => <OpenFile path={row.file_path} name={row.file_name} /> },
              { header: "Uploaded", cell: (row) => formatDate(row.created_at) },
              { header: "Status", cell: (row) => <StatusSelect table="production_files" id={row.id} value={row.status} options={["in_progress", "in_review", "approved"]} /> },
            ]}
          />
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Print orders</h2>
            <PublishingForm title="Create print order" action="Add print order" fields={[
              { name: 'book', label: 'Book', options: books.map(b => ({ value: b.id, label: b.title })) },
              { name: 'quantity', label: 'Print quantity', type: 'number', min: 1, step: '1' },
              { name: 'printer', label: 'Printer name' },
              { name: 'details', label: 'Printer details (contact, address)', type: 'textarea', required: false },
              { name: 'date', label: 'Order date', type: 'date' },
            ]} submit={v => addPrintOrder({ data: { book_id: v['book'] ?? '', quantity: Number(v['quantity']), printer_name: v['printer'] ?? '', printer_details: v['details'] ?? '', order_date: v['date'] ?? '' } })} />
          </div>
          <DataTable
            rows={work.orders}
            rowKey={(row) => row.id}
            emptyMessage="No print orders yet."
            columns={[
              { header: "Date", cell: (row) => formatDate(row.order_date) },
              { header: "Book", cell: (row) => row.book?.title ?? "—" },
              { header: "Quantity", cell: (row) => formatNumber(row.quantity) },
              { header: "Printer", cell: (row) => <div><p>{row.printer_name}</p>{row.printer_details && <p className="text-xs text-muted-foreground">{row.printer_details}</p>}</div> },
              { header: "Status", cell: (row) => <StatusSelect table="print_orders" id={row.id} value={row.status} options={["ordered", "printing", "delivered"]} /> },
            ]}
          />
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Distribution</h2>
            <PublishingForm title="Record shipment" action="Add shipment" fields={[
              { name: 'book', label: 'Book', options: books.map(b => ({ value: b.id, label: b.title })) },
              { name: 'type', label: 'Recipient type', value: 'distributor', options: [{ value: 'distributor', label: 'Distributor' }, { value: 'bookstore', label: 'Bookstore' }] },
              { name: 'name', label: 'Recipient name' },
              { name: 'quantity', label: 'Quantity', type: 'number', min: 1, step: '1' },
              { name: 'shipped', label: 'Shipped date', type: 'date', required: false },
              { name: 'details', label: 'Shipment details (carrier, tracking)', type: 'textarea', required: false },
            ]} submit={v => addDistribution({ data: { book_id: v['book'] ?? '', recipient_type: (v['type'] ?? 'distributor') as 'distributor' | 'bookstore', recipient_name: v['name'] ?? '', quantity: Number(v['quantity']), shipped_date: v['shipped'] ?? '', shipment_details: v['details'] ?? '' } })} />
          </div>
          <DataTable
            rows={work.distributions}
            rowKey={(row) => row.id}
            emptyMessage="No shipments recorded yet."
            columns={[
              { header: "Book", cell: (row) => row.book?.title ?? "—" },
              { header: "Recipient", cell: (row) => `${row.recipient_name} (${row.recipient_type})` },
              { header: "Quantity", cell: (row) => formatNumber(row.quantity) },
              { header: "Shipped", cell: (row) => formatDate(row.shipped_date) },
              { header: "Details", cell: (row) => row.shipment_details ?? "—" },
              { header: "Status", cell: (row) => <StatusSelect table="distributions" id={row.id} value={row.status} options={["pending", "shipped", "delivered"]} /> },
            ]}
          />
        </section>

      </div>
    </>
  );
}

function StatusSelect({ table, id, value, options }: { table: "production_files" | "print_orders" | "distributions"; id: string; value: string; options: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return <Select value={value} disabled={busy} onValueChange={async next => {
    setBusy(true);
    try { await setTrackingStatus({ data: { table, id, status: next } }); await router.invalidate(); toast.success("Status updated."); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not update."); }
    finally { setBusy(false); }
  }}>
    <SelectTrigger className="h-8 w-[10rem] capitalize" aria-label="Status"><SelectValue /></SelectTrigger>
    <SelectContent>{options.map(o => <SelectItem key={o} value={o} className="capitalize">{o.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
  </Select>;
}

function PlannedDate({ bookId, value }: { bookId: string; value: string }) {
  const router = useRouter();
  const [date, setDate] = useState(value);
  return <div className="flex gap-2">
    <Input type="date" className="h-8 w-[10rem]" value={date} aria-label="Planned publication date" onChange={e => setDate(e.target.value)} />
    <Button size="sm" variant="outline" disabled={date === value} onClick={async () => {
      try { await setPlannedDate({ data: { bookId, date } }); await router.invalidate(); toast.success("Date saved."); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Could not save."); }
    }}>Save</Button>
  </div>;
}

function ProductionUpload({ books, onDone }: { books: { id: string; title: string }[]; onDone: () => Promise<void> }) {
  const [bookId, setBookId] = useState("");
  const [kind, setKind] = useState<"typesetting" | "layout" | "cover">("typesetting");
  return <div className="mb-3 flex flex-wrap items-center gap-2">
    <Select value={bookId} onValueChange={setBookId}>
      <SelectTrigger className="w-[14rem]" aria-label="Book"><SelectValue placeholder="Choose book…" /></SelectTrigger>
      <SelectContent>{books.map(b => <SelectItem key={b.id} value={b.id}>{b.title}</SelectItem>)}</SelectContent>
    </Select>
    <Select value={kind} onValueChange={v => setKind(v as typeof kind)}>
      <SelectTrigger className="w-[10rem]" aria-label="File type"><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="typesetting">Typesetting</SelectItem><SelectItem value="layout">Layout</SelectItem><SelectItem value="cover">Cover design</SelectItem></SelectContent>
    </Select>
    <FilePicker label="Upload file" onUpload={async file => {
      if (!bookId) throw new Error("Choose a book first.");
      const path = await uploadToStorage(`production/${bookId}`, file);
      await addProductionFile({ data: { bookId, kind, fileName: file.name, filePath: path } });
      await onDone();
    }} />
  </div>;
}
