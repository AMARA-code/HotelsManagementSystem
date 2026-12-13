'use client'

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ErrorState from '@/components/shared/ErrorState'
import { useAdminBranch } from '@/lib/hooks/useAdminBranch'
import { useHotelOccupancy } from '@/lib/hooks/useDashboard'

const COLORS = ['#2563eb', '#10b981', '#d97706', '#e11d48']

export default function OccupancyChart() {
  const { selectedBranchId } = useAdminBranch()
  const { data, loading, error } = useHotelOccupancy()
  const selectedHotel = data[0]
  const isAllBranches = selectedBranchId === 'all'
  const slices = selectedHotel ? [
    { name: 'Occupied', value: selectedHotel.occupied },
    { name: 'Available', value: selectedHotel.available },
    { name: 'Dirty', value: selectedHotel.dirty },
    { name: 'Maintenance', value: selectedHotel.maintenance },
  ].filter((item) => item.value > 0) : []

  return (
    <section className="dashboard-card overflow-hidden rounded-xl" aria-labelledby="room-occupancy-title">
      <header className="flex items-center justify-between border-b border-warm-200 px-4 py-3">
        <div>
          <h2 id="room-occupancy-title" className="text-sm font-semibold text-warm-900">Room occupancy</h2>
          <p className="mt-0.5 text-xs text-warm-600">
            {isAllBranches ? 'Room status across branches' : selectedHotel?.hotel_name ?? 'Live room status'}
          </p>
        </div>
        {!isAllBranches && selectedHotel && (
          <span className="text-lg font-semibold tabular-nums text-warm-900">{selectedHotel.occupancy_rate}%</span>
        )}
      </header>

      <div className="p-3">
        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <div className="h-[210px] animate-pulse rounded-lg bg-warm-100" />
        ) : !data.length ? (
          <p className="flex h-[210px] items-center justify-center text-sm text-warm-600">No room data available.</p>
        ) : isAllBranches ? (
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee9e1" vertical={false} />
              <XAxis dataKey="hotel_name" tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#78716c', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="occupied" name="Occupied" fill={COLORS[0]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="available" name="Available" fill={COLORS[1]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="dirty" name="Dirty" fill={COLORS[2]} radius={[3, 3, 0, 0]} />
              <Bar dataKey="maintenance" name="Maintenance" fill={COLORS[3]} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex min-h-[210px] items-center justify-center gap-8">
            <div className="relative h-[190px] w-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={slices} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3}>
                    {slices.map((slice) => (
                      <Cell key={slice.name} fill={COLORS[['Occupied', 'Available', 'Dirty', 'Maintenance'].indexOf(slice.name)]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-semibold tabular-nums text-warm-900">{selectedHotel?.occupancy_rate ?? 0}%</span>
                <span className="text-[10px] text-warm-600">occupied</span>
              </div>
            </div>
            <ul className="space-y-2 text-xs">
              {[
                ['Occupied', selectedHotel?.occupied ?? 0],
                ['Available', selectedHotel?.available ?? 0],
                ['Dirty', selectedHotel?.dirty ?? 0],
                ['Maintenance', selectedHotel?.maintenance ?? 0],
              ].map(([label, value], index) => (
                <li key={label} className="flex items-center gap-2 text-warm-700">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                  <span>{label}</span>
                  <strong className="ml-auto pl-2 tabular-nums text-warm-900">{value}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
