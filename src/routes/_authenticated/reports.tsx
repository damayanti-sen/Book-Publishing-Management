import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from '@/lib/page-head';

import { DataTable } from "@/components/data-table";
import { Notice, PageHeader, StatCard } from "@/components/page-parts";
import { formatMoney, formatNumber } from "@/lib/format";
import { listBooks, listRoyalties, listSales } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => pageHead('Reports', 'Sales, royalties and inventory totals.'),
  loader: async () => {
    const [sales, royalties, books] = await Promise.all([
      listSales(),
      listRoyalties(),
      listBooks(),
    ]);
    return { sales, royalties, books };
  },
  component: ReportsPage,
});

function ReportsPage() {
  const { sales, royalties, books } = Route.useLoaderData();

  const byChannel = new Map<string, { units: number; gross: number }>();
  for (const sale of sales) {
    const current = byChannel.get(sale.channel) ?? { units: 0, gross: 0 };
    current.units += sale.quantity ?? 0;
    current.gross += Number(sale.gross_amount ?? 0);
    byChannel.set(sale.channel, current);
  }
  const channelRows = [...byChannel.entries()].map(([channel, totals]) => ({
    channel,
    units: totals.units,
    gross: totals.gross,
  }));

  const royaltiesByStatus = new Map<string, { count: number; amount: number }>();
  for (const royalty of royalties) {
    const current = royaltiesByStatus.get(royalty.status) ?? { count: 0, amount: 0 };
    current.count += 1;
    current.amount += Number(royalty.royalty_amount ?? 0);
    royaltiesByStatus.set(royalty.status, current);
  }
  const royaltyRows = [...royaltiesByStatus.entries()].map(([status, totals]) => ({
    status,
    count: totals.count,
    amount: totals.amount,
  }));

  const totalGross = sales.reduce((sum, sale) => sum + Number(sale.gross_amount ?? 0), 0);
  const totalRoyalties = royalties.reduce(
    (sum, royalty) => sum + Number(royalty.royalty_amount ?? 0),
    0,
  );
  const unitsOnHand = books.reduce((sum, book) => sum + (book.stock_quantity ?? 0), 0);

  return (
    <>
      <PageHeader
        eyebrow="Module 7"
        title="Reports"
        description="Totals drawn from the sales, royalty and inventory records you can already see."
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <StatCard label="Gross sales" value={formatMoney(totalGross)} hint="All channels" />
        <StatCard label="Royalties recorded" value={formatMoney(totalRoyalties)} hint="All periods" />
        <StatCard label="Stock on hand" value={formatNumber(unitsOnHand)} hint="Across all titles" />
      </div>

      <div className="space-y-10">
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Sales by channel</h2>
          <DataTable
            rows={channelRows}
            rowKey={(row) => row.channel}
            emptyMessage="No sales recorded yet, so there is nothing to report."
            columns={[
              { header: "Channel", cell: (row) => row.channel },
              { header: "Units", cell: (row) => formatNumber(row.units) },
              { header: "Gross", cell: (row) => formatMoney(row.gross) },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Royalties by status</h2>
          <DataTable
            rows={royaltyRows}
            rowKey={(row) => row.status}
            emptyMessage="No royalty statements recorded yet."
            columns={[
              { header: "Status", cell: (row) => row.status },
              { header: "Statements", cell: (row) => formatNumber(row.count) },
              { header: "Amount", cell: (row) => formatMoney(row.amount) },
            ]}
          />
        </section>

        <Notice>
          Reports follow the same access rules as the pages they draw from, so authors see only
          their own records.
        </Notice>
      </div>
    </>
  );
}
