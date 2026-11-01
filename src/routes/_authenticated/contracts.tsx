import { createFileRoute } from "@tanstack/react-router";

import { DataTable } from "@/components/data-table";
import { Notice, PageHeader, StatusPill } from "@/components/page-parts";
import { formatDate, formatMoney } from "@/lib/format";
import { listContracts, listRoyalties } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/contracts")({
  loader: async () => {
    const [contracts, royalties] = await Promise.all([listContracts(), listRoyalties()]);
    return { contracts, royalties };
  },
  component: ContractsPage,
});

function ContractsPage() {
  const { contracts, royalties } = Route.useLoaderData();

  return (
    <>
      <PageHeader
        eyebrow="Module 4"
        title="Contracts and royalties"
        description="Agreements with authors and the royalty statements recorded against them."
      />

      <div className="space-y-10">
        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Contracts</h2>
          <DataTable
            rows={contracts}
            rowKey={(row) => row.id}
            emptyMessage="No contracts recorded yet."
            columns={[
              { header: "Number", cell: (row) => row.contract_number },
              { header: "Book", cell: (row) => row.bookTitle },
              { header: "Type", cell: (row) => row.contract_type },
              { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
              {
                header: "Term",
                cell: (row) =>
                  `${formatDate(row.start_date)} → ${formatDate(row.end_date)}`,
              },
              { header: "Advance", cell: (row) => formatMoney(row.advance_amount) },
              {
                header: "Royalty rate",
                cell: (row) => `${Number(row.royalty_rate || 0).toFixed(2)}%`,
              },
              { header: "Signed", cell: (row) => formatDate(row.signed_date) },
            ]}
          />
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-semibold">Royalty statements</h2>
          <DataTable
            rows={royalties}
            rowKey={(row) => row.id}
            emptyMessage="No royalty statements recorded yet."
            columns={[
              { header: "Period", cell: (row) => row.period },
              { header: "Book", cell: (row) => row.bookTitle },
              { header: "Contract", cell: (row) => row.contractNumber },
              { header: "Units", cell: (row) => row.units_sold.toLocaleString() },
              { header: "Gross", cell: (row) => formatMoney(row.gross_amount) },
              { header: "Royalty", cell: (row) => formatMoney(row.royalty_amount) },
              { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
              { header: "Paid on", cell: (row) => formatDate(row.paid_date) },
            ]}
          />
        </section>

        <Notice>
          These records are read-only for now. Adding contracts and royalty statements comes with
          the next stage of the build.
        </Notice>
      </div>
    </>
  );
}
