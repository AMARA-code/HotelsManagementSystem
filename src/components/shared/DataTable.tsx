import type { Key, ReactNode } from 'react'
import EmptyState from '@/components/shared/EmptyState'
import ErrorState from '@/components/shared/ErrorState'
import LoadingSkeleton from '@/components/shared/LoadingSkeleton'

export type DataTableColumn<Row> = {
  id: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  className?: string
  headerClassName?: string
}

type DataTableProps<Row> = {
  columns: DataTableColumn<Row>[]
  rows: Row[]
  getRowKey: (row: Row) => Key
  loading?: boolean
  error?: string | null
  emptyTitle?: string
  emptyDescription?: string
  minWidth?: string
}

export default function DataTable<Row>({
  columns,
  rows,
  getRowKey,
  loading = false,
  error = null,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or search terms.',
  minWidth = '640px',
}: DataTableProps<Row>) {
  if (loading) return <LoadingSkeleton rows={5} />
  if (error) return <ErrorState message={error} />
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[13px]" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-warm-200 bg-warm-50 text-[11px] font-semibold uppercase tracking-wide text-warm-600">
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={`px-3 py-2.5 ${column.headerClassName ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-warm-100">
          {rows.map((row) => (
            <tr key={getRowKey(row)} className="bg-white transition-colors hover:bg-warm-50">
              {columns.map((column) => (
                <td key={column.id} className={`px-3 py-2.5 text-warm-800 ${column.className ?? ''}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
