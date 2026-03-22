import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getFacility, getFacilityUploads } from '../../api/facilities'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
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

function InfoRow({ label, value }) {
  return (
    <div className="flex gap-4 py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500 w-40 shrink-0">{label}</span>
      <span className="text-sm text-gray-900 font-medium">{value ?? '—'}</span>
    </div>
  )
}

export default function FacilityDetail() {
  const { id } = useParams()
  const [facility, setFacility] = useState(null)
  const [uploads, setUploads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getFacility(id), getFacilityUploads(id)])
      .then(([fRes, uRes]) => {
        setFacility(fRes.data)
        setUploads(uRes.data)
      })
      .catch(() => setError('Failed to load facility details.'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="flex justify-center pt-20"><Spinner size="lg" /></div>
  if (error) return <p className="text-red-600 text-sm">{error}</p>
  if (!facility) return null

  return (
    <div>
      <div className="mb-2">
        <Link to="/admin/facilities" className="text-xs text-nhic-green hover:underline">
          ← Back to Facilities
        </Link>
      </div>
      <PageHeader
        title={facility.name}
        subtitle={`Code: ${facility.code}`}
        actions={<StatusBadge status={facility.compliance_status} />}
      />

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Facility info */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Facility Information</h2>
          <InfoRow label="Code" value={facility.code} />
          <InfoRow label="Name" value={facility.name} />
          <InfoRow label="EMR System" value={facility.emr === 'openmrs' ? 'OpenMRS' : 'OpenClinic'} />
          <InfoRow label="District" value={facility.district} />
          <InfoRow label="Type" value={facility.facility_type?.replace('_', ' ')} />
          <InfoRow label="SFTP Provisioned" value={facility.sftp_provisioned ? 'Yes' : 'No'} />
          <InfoRow label="Portal Username" value={facility.portal_username} />
          <InfoRow label="Registered" value={formatDate(facility.created_at)} />
        </div>

        {/* Focal person + compliance */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Focal Person</h2>
            <InfoRow label="Name" value={facility.focal_person_name} />
            <InfoRow label="Email" value={facility.focal_person_email} />
            <InfoRow label="Phone" value={facility.focal_person_phone || '—'} />
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Compliance</h2>
            <InfoRow label="Status" value={<StatusBadge status={facility.compliance_status} />} />
            <InfoRow label="Last Upload" value={formatDate(facility.last_upload_date)} />
            <InfoRow label="Next Due" value={formatDate(facility.next_due_date)} />
          </div>
        </div>
      </div>

      {/* Upload history */}
      <div className="card">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Upload History ({uploads.length})</h2>
        </div>
        {uploads.length === 0 ? (
          <p className="px-5 py-8 text-sm text-gray-500 text-center">No uploads on record for this facility.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="table-th">Filename</th>
                  <th className="table-th">Dump Date</th>
                  <th className="table-th">Size</th>
                  <th className="table-th">Received</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {uploads.map((u) => (
                  <tr key={u.id}>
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
