import React, { useEffect, useState, useMemo } from 'react'
import { getUploads } from '../../api/uploads'
import { getFacilities } from '../../api/facilities'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SearchInput from '../../components/SearchInput'
import Spinner from '../../components/Spinner'

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function Uploads() {
  const [uploads, setUploads] = useState([])
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterFacility, setFilterFacility] = useState('')
  const [sortField, setSortField] = useState('received_at')
  const [sortDir, setSortDir] = useState('desc')

  useEffect(() => {
    Promise.all([getUploads(), getFacilities()])
      .then(([uRes, fRes]) => {
        setUploads(uRes.data.results ?? uRes.data)
        setFacilities(fRes.data.results ?? fRes.data)
      })
      .catch(() => setError('Failed to load uploads.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    let items = [...uploads]
    if (search) {
      const q = search.toLowerCase()
      items = items.filter(
        (u) =>
          u.filename.toLowerCase().includes(q) ||
          u.facility_name?.toLowerCase().includes(q) ||
          u.facility_code?.toLowerCase().includes(q),
      )
    }
    if (filterStatus) items = items.filter((u) => u.status === filterStatus)
    if (filterFacility) items = items.filter((u) => String(u.facility) === filterFacility)

    items.sort((a, b) => {
      let av = a[sortField] ?? ''
      let bv = b[sortField] ?? ''
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })

    return items
  }, [uploads, search, filterStatus, filterFacility, sortField, sortDir])

  const toggleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortField(field); setSortDir('asc') }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <span className="ml-1 text-gray-300">↕</span>
    return <span className="ml-1 text-nhic-green">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  if (loading) return <div className="flex justify-center pt-20"><Spinner size="lg" /></div>
  if (error) return <p className="text-red-600 text-sm">{error}</p>

  return (
    <div>
      <PageHeader
        title="All Uploads"
        subtitle={`${uploads.length} total records`}
      />

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex-1 min-w-48">
          <SearchInput value={search} onChange={setSearch} placeholder="Search filename, facility…" />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={filterFacility}
          onChange={(e) => setFilterFacility(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All facilities</option>
          {facilities.map((f) => (
            <option key={f.id} value={String(f.id)}>{f.code} — {f.name}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr>
              {[
                { label: 'Filename', field: 'filename' },
                { label: 'Facility', field: 'facility_code' },
                { label: 'EMR', field: 'emr_type' },
                { label: 'Dump Date', field: 'dump_date' },
                { label: 'Size', field: 'file_size_bytes' },
                { label: 'Received', field: 'received_at' },
                { label: 'Status', field: 'status' },
              ].map((col) => (
                <th
                  key={col.field}
                  className="table-th cursor-pointer select-none"
                  onClick={() => toggleSort(col.field)}
                >
                  {col.label}<SortIcon field={col.field} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500 text-sm">
                  No upload records match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="table-td font-mono text-xs max-w-xs truncate" title={u.filename}>{u.filename}</td>
                  <td className="table-td">
                    <span className="font-medium">{u.facility_code}</span>
                    <span className="text-gray-400 ml-1 text-xs hidden sm:inline">— {u.facility_name}</span>
                  </td>
                  <td className="table-td capitalize">{u.emr_type}</td>
                  <td className="table-td">{formatDate(u.dump_date)}</td>
                  <td className="table-td">{u.file_size_human}</td>
                  <td className="table-td">{formatDateTime(u.received_at)}</td>
                  <td className="table-td"><StatusBadge status={u.status} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 mt-2">
          Showing {filtered.length} of {uploads.length} records
        </p>
      )}
    </div>
  )
}
