import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { getFacilities } from '../../api/facilities'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import SearchInput from '../../components/SearchInput'
import EmptyState from '../../components/EmptyState'
import Spinner from '../../components/Spinner'

const EMR_LABELS = { openmrs: 'OpenMRS', openclinic: 'OpenClinic' }
const TYPE_LABELS = {
  district_hospital: 'District Hospital',
  provincial: 'Provincial',
  referral: 'Referral',
  specialized: 'Specialized',
  private: 'Private',
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function Facilities() {
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterEMR, setFilterEMR] = useState('')
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')
  const navigate = useNavigate()

  useEffect(() => {
    getFacilities()
      .then((res) => setFacilities(res.data.results ?? res.data))
      .catch(() => setError('Failed to load facilities.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    let items = [...facilities]

    if (search) {
      const q = search.toLowerCase()
      items = items.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.code.toLowerCase().includes(q) ||
          f.district.toLowerCase().includes(q),
      )
    }
    if (filterStatus) items = items.filter((f) => f.compliance_status === filterStatus)
    if (filterEMR) items = items.filter((f) => f.emr === filterEMR)

    items.sort((a, b) => {
      let av = a[sortField] ?? ''
      let bv = b[sortField] ?? ''
      if (typeof av === 'string') av = av.toLowerCase()
      if (typeof bv === 'string') bv = bv.toLowerCase()
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ? 1 : -1
      return 0
    })

    return items
  }, [facilities, search, filterStatus, filterEMR, sortField, sortDir])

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
        title="Facilities"
        subtitle={`${facilities.length} registered facilities`}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex-1 min-w-48">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name, code, district…" />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All statuses</option>
          <option value="compliant">Compliant</option>
          <option value="overdue">Overdue</option>
          <option value="never">Never uploaded</option>
        </select>
        <select
          value={filterEMR}
          onChange={(e) => setFilterEMR(e.target.value)}
          className="input-field w-auto"
        >
          <option value="">All EMRs</option>
          <option value="openmrs">OpenMRS</option>
          <option value="openclinic">OpenClinic</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr>
              {[
                { label: 'Code', field: 'code' },
                { label: 'Name', field: 'name' },
                { label: 'District', field: 'district' },
                { label: 'EMR', field: 'emr' },
                { label: 'Type', field: 'facility_type' },
                { label: 'Compliance', field: 'compliance_status' },
                { label: 'Last Upload', field: 'last_upload_date' },
                { label: 'SFTP', field: 'sftp_provisioned' },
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
                <td colSpan={8} className="text-center py-12 text-gray-500 text-sm">
                  No facilities match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((f) => (
                <tr
                  key={f.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/admin/facilities/${f.id}`)}
                >
                  <td className="table-td font-mono font-medium">{f.code}</td>
                  <td className="table-td font-medium text-gray-900 max-w-xs truncate">{f.name}</td>
                  <td className="table-td">{f.district}</td>
                  <td className="table-td">{EMR_LABELS[f.emr] ?? f.emr}</td>
                  <td className="table-td">{TYPE_LABELS[f.facility_type] ?? f.facility_type}</td>
                  <td className="table-td"><StatusBadge status={f.compliance_status} /></td>
                  <td className="table-td">{formatDate(f.last_upload_date)}</td>
                  <td className="table-td">
                    {f.sftp_provisioned
                      ? <span className="text-green-600 text-xs font-medium">Active</span>
                      : <span className="text-gray-400 text-xs">Pending</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <p className="text-xs text-gray-400 mt-2">
          Showing {filtered.length} of {facilities.length} facilities
        </p>
      )}
    </div>
  )
}
