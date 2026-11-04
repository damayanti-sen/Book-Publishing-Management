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

export const Route = createFileRoute("/_authenticated/production")({
  head: () => ({ meta: [{ title: 'Sales and Production | Book Publishing Hub' }, { name: 'description', content: 'Book sales and inventory.' }, { property: 'og:title', content: 'Sales and Production | Book Publishing Hub' }, { property: 'og:description', content: 'Book sales and inventory.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: async () => {
    const [sales, books] = await Promise.all([listSales(), listBooks()]);
    return { sales, books };
  },
  component: ProductionPage,
});

function ProductionPage() {
  const { sales, books } = Route.useLoaderData();
  const access = useAccess();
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
            ]}
          />
        </section>

      </div>
    </>
  );
}
