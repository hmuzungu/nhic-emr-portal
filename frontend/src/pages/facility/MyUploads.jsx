import React, { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { getUploads } from '../../api/uploads'
import { useAuth } from '../../router/AuthContext'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SearchInput from '../../components/SearchInput'
import EmptyState from '../../components/EmptyState'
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

function ComplianceCard({ uploads }) {
  if (uploads.length === 0) {
    return (
      <div className="card p-5 border-l-4 border-l-red-400 mb-6">
        <p className="text-sm font-semibold text-red-700">No Uploads On Record</p>
        <p className="text-sm text-gray-600 mt-1">
          Your facility has never submitted an EMR dump. Please follow the{' '}
          <Link to="/facility/how-to-upload" className="text-nhic-green hover:underline">upload instructions</Link>
          {' '}to get started.
        </p>
      </div>
    )
  }

  const latest = uploads[0]
  const dumpDate = latest.dump_date ? new Date(latest.dump_date) : null
  const daysSince = dumpDate ? Math.floor((Date.now() - dumpDate.getTime()) / 86400000) : null

  let status = 'compliant'
  let borderColor = 'border-l-nhic-green'
  let statusText = 'Compliant'
  let statusDesc = `Last upload: ${formatDate(latest.dump_date)} (${daysSince} days ago)`

  if (daysSince === null || daysSince > 60) {
    status = 'never'
    borderColor = 'border-l-red-400'
    statusText = 'Overdue — Action Required'
    statusDesc = 'Your last upload was over 60 days ago. Please submit a new dump immediately.'
  } else if (daysSince > 30) {
    status = 'overdue'
    borderColor = 'border-l-amber-400'
    statusText = 'Overdue'
    statusDesc = `Last upload: ${formatDate(latest.dump_date)} (${daysSince} days ago). Please submit soon.`
  }

  // Next due date
  const nextDue = dumpDate ? new Date(dumpDate.getTime() + 30 * 86400000) : null

  return (
    <div className={`card p-5 border-l-4 ${borderColor} mb-6`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{statusText}</p>
          <p className="text-sm text-gray-600 mt-0.5">{statusDesc}</p>
          {nextDue && (
            <p className="text-xs text-gray-400 mt-1">
              Next upload due: {formatDate(nextDue.toISOString())}
            </p>
          )}
        </div>
        <StatusBadge status={status} />
      </div>
    </div>
  )
}

export default function MyUploads() {
  const { user } = useAuth()
  const [uploads, setUploads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    getUploads()
      .then((res) => setUploads(res.data.results ?? res.data))
      .catch(() => setError('Failed to load your uploads.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    if (!search) return uploads
    const q = search.toLowerCase()
    return uploads.filter((u) => u.filename.toLowerCase().includes(q))
  }, [uploads, search])

  if (loading) return <div className="flex justify-center pt-20"><Spinner size="lg" /></div>
  if (error) return <p className="text-red-600 text-sm">{error}</p>

  return (
    <div>
      <PageHeader
        title="My Uploads"
        subtitle="Your EMR submission history"
      />

      <ComplianceCard uploads={uploads} />

      <div className="flex gap-3 mb-4">
        <div className="flex-1 max-w-sm">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by filename…" />
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 && uploads.length === 0 ? (
          <EmptyState
            icon={
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className="w-full h-full">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            }
            title="No uploads yet"
            description="Follow the upload instructions to submit your first EMR dump."
            action={
              <Link to="/facility/how-to-upload" className="btn-primary">
                View Upload Instructions
              </Link>
            }
          />
        ) : filtered.length === 0 ? (
          <p className="text-center py-8 text-sm text-gray-500">No results match your search.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="table-th">Filename</th>
                  <th className="table-th">Dump Date</th>
                  <th className="table-th">File Size</th>
                  <th className="table-th">Received</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="table-td font-mono text-xs">{u.filename}</td>
                    <td className="table-td">{formatDate(u.dump_date)}</td>
                    <td className="table-td">{u.file_size_human}</td>
                    <td className="table-td">{formatDateTime(u.received_at)}</td>
                    <td className="table-td"><StatusBadge status={u.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
