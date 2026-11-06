import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from '@tanstack/react-start';
import { PublishingForm, type PublishingField } from '@/components/publishing-form';
import { useAccess } from '@/lib/access';
import { canRecordPayments } from '@/lib/publishing';
import { calculateRoyalty, recordPayment, saveContract, getContractAuthors, type ContractInput } from '@/functions/publishing.functions';

import { DataTable } from "@/components/data-table";
import { PageHeader, StatusPill } from "@/components/page-parts";
import { formatDate, formatMoney } from "@/lib/format";
import { listContracts, listRoyalties, listBooks } from "@/functions/db.functions";

export const Route = createFileRoute("/_authenticated/contracts")({
  head: () => ({ meta: [{ title: 'Contracts and Royalties | Book Publishing Hub' }, { name: 'description', content: 'Author agreements, royalty statements and payments.' }, { property: 'og:title', content: 'Contracts and Royalties | Book Publishing Hub' }, { property: 'og:description', content: 'Author agreements, royalty statements and payments.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  loader: async () => {
    const [contracts, royalties, books, authors] = await Promise.all([listContracts(), listRoyalties(), listBooks(), getContractAuthors()]);
    return { contracts, royalties, books, authors };
  },
  component: ContractsPage,
});

function ContractsPage() {
  const { contracts, royalties, books, authors } = Route.useLoaderData();
  const access = useAccess();
  const admin = access.roles.includes('admin');
  const payments = canRecordPayments(access.roles);
  const save = useServerFn(saveContract);
  const calculate = useServerFn(calculateRoyalty);
  const pay = useServerFn(recordPayment);
  const contractFields = (row?: (typeof contracts)[number]): PublishingField[] => [
    { name: 'book', label: 'Book', value: row?.book_id ?? '', options: books.map(b => ({ value: b.id, label: b.title })) },
    { name: 'author', label: 'Author', value: row?.author_id ?? '', options: authors.map(a => ({ value: a.id, label: a.full_name || a.email || 'Unnamed Author' })) },
    { name: 'number', label: 'Contract number', value: row?.contract_number ?? '' },
    { name: 'type', label: 'Contract type', value: row?.contract_type ?? 'Publishing agreement' },
    { name: 'terms', label: 'Contract terms', type: 'textarea', value: row?.terms ?? '' },
    { name: 'status', label: 'Status', value: row?.status ?? 'draft', options: ['draft','active','expired','terminated'].map(s => ({ value: s, label: s })) },
    { name: 'start', label: 'Start date', type: 'date', value: row?.start_date ?? '', required: false },
    { name: 'end', label: 'End date', type: 'date', value: row?.end_date ?? '', required: false },
    { name: 'advance', label: 'Advance amount', type: 'number', value: row?.advance_amount ?? 0, min: 0, step: '0.01' },
    { name: 'rate', label: 'Royalty rate (%)', type: 'number', value: row?.royalty_rate ?? 0, min: 0, max: 100, step: '0.01' },
    { name: 'signed', label: 'Signed date', type: 'date', value: row?.signed_date ?? '', required: false },
  ];
  const saveValues = (v: Record<string,string>, id?: string) => {
    const book_id = v['book']; const author_id = v['author'];
    if (!book_id || !author_id) throw new Error('Choose a book and author.');
    return save({ data: { id, book_id, author_id, contract_number: (v['number'] ?? ''), contract_type: (v['type'] ?? ''), terms: (v['terms'] ?? ''), status: (v['status'] ?? '') as ContractInput['status'], start_date: (v['start'] ?? ''), end_date: (v['end'] ?? ''), signed_date: (v['signed'] ?? ''), advance_amount: Number((v['advance'] ?? '')), royalty_rate: Number((v['rate'] ?? '')) } });
  };

  return (
    <>
      <PageHeader
        eyebrow="Module 4"
        title="Contracts and royalties"
      >
        {admin && <PublishingForm title="Create contract" action="Add contract" fields={contractFields()} submit={v => saveValues(v)} />}
        {payments && <PublishingForm title="Calculate royalty statement" action="Calculate royalties" fields={[
          { name: 'contract', label: 'Contract', options: contracts.filter(c => c.author_id && c.status === 'active').map(c => ({ value: c.id, label: `${c.contract_number} — ${c.bookTitle} — ${c.authorName}` })) },
          { name: 'start', label: 'Period start', type: 'date' },
          { name: 'end', label: 'Period end', type: 'date' },
        ]} submit={v => calculate({ data: { contractId: (v['contract'] ?? ''), start: (v['start'] ?? ''), end: (v['end'] ?? '') } })} />}
      </PageHeader>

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
              { header: 'Author', cell: row => row.authorName },
              { header: 'Terms', cell: row => <span className="block max-w-sm whitespace-pre-wrap">{row.terms || '—'}</span> },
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
              { header: 'Actions', cell: row => admin ? <PublishingForm title="Update contract" action="Edit" fields={contractFields(row)} submit={v => saveValues(v, row.id)} /> : '—' },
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
              { header: 'Applied rate', cell: row => row.applied_rate == null ? '—' : `${row.applied_rate}%` },
              { header: "Status", cell: (row) => <StatusPill>{row.status}</StatusPill> },
              { header: "Paid on", cell: (row) => formatDate(row.paid_date) },
              { header: 'Payment', cell: row => payments && row.status === 'pending' ? <PublishingForm title="Record payment" action="Record payment" fields={[
                { name: 'date', label: 'Payment date', type: 'date' },
              ]} submit={v => pay({ data: { royaltyId: row.id, paidDate: (v['date'] ?? '') } })}><p className="text-sm">{row.contractNumber} · {formatMoney(row.royalty_amount)}</p></PublishingForm> : '—' },
            ]}
          />
        </section>

      </div>
    </>
  );
}
