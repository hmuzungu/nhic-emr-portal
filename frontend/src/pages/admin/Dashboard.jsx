import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboardStats } from '../../api/uploads'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import Spinner from '../../components/Spinner'

function StatCard({ label, value, sub, color = 'gray' }) {
  const borderColor = {
    green: 'border-l-nhic-green',
    amber: 'border-l-amber-400',
    red:   'border-l-red-400',
    blue:  'border-l-blue-400',
    gray:  'border-l-gray-300',
  }[color]

  return (
    <div className={`card p-5 border-l-4 ${borderColor}`}>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
      <p className="mt-1 text-3xl font-bold text-gray-900">{value ?? '—'}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
    </div>
  )
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboardStats()
      .then((res) => setStats(res.data))
      .catch(() => setError('Failed to load dashboard statistics.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center pt-20">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error) {
    return <p className="text-red-600 text-sm">{error}</p>
  }

  const { total_facilities, compliant, overdue, never_uploaded, compliance_rate, recent_uploads, upcoming_deadlines } = stats

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="National EMR submission overview"
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Facilities"   value={total_facilities} color="blue" />
        <StatCard label="Compliant"          value={compliant}         color="green" sub="uploaded within 30 days" />
        <StatCard label="Overdue"            value={overdue}           color="amber" sub="30–60 days since last upload" />
        <StatCard label="Never Uploaded"     value={never_uploaded}    color="red" />
      </div>

      {/* Compliance bar */}
      <div className="card p-5 mb-8">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-700">Compliance Rate</p>
          <p className="text-sm font-bold text-nhic-green">{compliance_rate}%</p>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-nhic-green h-3 rounded-full transition-all duration-500"
            style={{ width: `${compliance_rate}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {compliant} of {total_facilities} facilities compliant
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent uploads */}
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">Recent Uploads</h2>
            <Link to="/admin/uploads" className="text-xs text-nhic-green hover:underline">View all</Link>
          </div>
          {recent_uploads.length === 0 ? (
            <p className="px-5 py-8 text-sm text-gray-500 text-center">No uploads yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent_uploads.map((u) => (
                <li key={u.id} className="px-5 py-3 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{u.filename}</p>
                    <p className="text-xs text-gray-400">{u.facility_name} · {formatDateTime(u.received_at)}</p>
                  </div>
                  <StatusBadge status={u.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming deadlines */}
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Deadlines This Week</h2>
          </div>
          {upcoming_deadlines.length === 0 ? (
            <p className="px-5 py-8 text-sm text-gray-500 text-center">No deadlines in the next 7 days.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {upcoming_deadlines.map((d) => (
                <li key={d.facility_id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{d.facility_name}</p>
                    <p className="text-xs text-gray-400">Due {formatDate(d.next_due_date)}</p>
                  </div>
                  <StatusBadge status={d.compliance_status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
