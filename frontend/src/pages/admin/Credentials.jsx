import React, { useEffect, useState, useMemo } from 'react'
import { getFacilities, createFacility } from '../../api/facilities'
import PageHeader from '../../components/PageHeader'
import SearchInput from '../../components/SearchInput'
import Spinner from '../../components/Spinner'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={handleCopy}
      className="text-xs text-nhic-green hover:text-nhic-green-dark font-medium px-2 py-1 rounded hover:bg-nhic-green-light transition-colors"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  )
}

const SFTP_HOST = 'sftp.nhic.moh.gov.rw'

const DISTRICTS = [
  'Bugesera','Burera','Gakenke','Gasabo','Gatsibo','Gicumbi','Gisagara',
  'Huye','Kamonyi','Karongi','Kayonza','Kicukiro','Kirehe','Muhanga',
  'Musanze','Ngoma','Ngororero','Nyabihu','Nyagatare','Nyamagabe',
  'Nyamasheke','Nyanza','Nyarugenge','Nyaruguru','Rubavu','Ruhango',
  'Rulindo','Rusizi','Rutsiro','Rwamagana',
]

function AddFacilityModal({ onClose, onCreated }) {
  const initialForm = {
    code: '', name: '', emr: 'openmrs', district: '', facility_type: 'district_hospital',
    focal_person_name: '', focal_person_email: '', focal_person_phone: '',
    sftp_provisioned: false, portal_password: '',
  }
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [field]: val }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const res = await createFacility({ ...form, code: form.code.toUpperCase() })
      onCreated(res.data)
      onClose()
    } catch (err) {
      const data = err.response?.data
      if (data) {
        const msgs = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ')
        setError(msgs)
      } else {
        setError('Failed to create facility.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black bg-opacity-40" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Add New Facility</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">{error}</div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Facility Code *</label>
              <input value={form.code} onChange={set('code')} required
                className="input-field uppercase" placeholder="e.g. KFH" maxLength={20} />
              <p className="text-xs text-gray-400 mt-0.5">Also used as SFTP username and portal login.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input value={form.name} onChange={set('name')} required className="input-field" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">EMR System *</label>
              <select value={form.emr} onChange={set('emr')} className="input-field">
                <option value="openmrs">OpenMRS</option>
                <option value="openclinic">OpenClinic</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Facility Type *</label>
              <select value={form.facility_type} onChange={set('facility_type')} className="input-field">
                <option value="district_hospital">District Hospital</option>
                <option value="provincial">Provincial Hospital</option>
                <option value="referral">Referral Hospital</option>
                <option value="specialized">Specialized Hospital</option>
                <option value="private">Private Facility</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">District *</label>
            <select value={form.district} onChange={set('district')} required className="input-field">
              <option value="">Select district…</option>
              {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <hr className="border-gray-200" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Focal Person</p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input value={form.focal_person_name} onChange={set('focal_person_name')} required className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input type="email" value={form.focal_person_email} onChange={set('focal_person_email')} required className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input value={form.focal_person_phone} onChange={set('focal_person_phone')} className="input-field" placeholder="+250 7XX XXX XXX" />
          </div>

          <hr className="border-gray-200" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Portal Access</p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Password *</label>
            <input type="password" value={form.portal_password} onChange={set('portal_password')} required className="input-field"
              placeholder="Temporary password for the facility" minLength={8} />
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="sftp_prov" checked={form.sftp_provisioned} onChange={set('sftp_provisioned')}
              className="rounded border-gray-300 text-nhic-green focus:ring-nhic-green" />
            <label htmlFor="sftp_prov" className="text-sm text-gray-700">SFTP account already provisioned</label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating…' : 'Create Facility'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Credentials() {
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    getFacilities()
      .then((res) => setFacilities(res.data.results ?? res.data))
      .catch(() => setError('Failed to load facilities.'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    if (!search) return facilities
    const q = search.toLowerCase()
    return facilities.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.code.toLowerCase().includes(q),
    )
  }, [facilities, search])

  if (loading) return <div className="flex justify-center pt-20"><Spinner size="lg" /></div>
  if (error) return <p className="text-red-600 text-sm">{error}</p>

  return (
    <div>
      <PageHeader
        title="Credentials & SFTP Access"
        subtitle="Manage facility portal logins and SFTP provisioning"
        actions={
          <button onClick={() => setShowModal(true)} className="btn-primary">
            + Add Facility
          </button>
        }
      />

      <div className="flex gap-3 mb-4">
        <div className="flex-1 max-w-sm">
          <SearchInput value={search} onChange={setSearch} placeholder="Search facilities…" />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr>
              <th className="table-th">Code</th>
              <th className="table-th">Facility Name</th>
              <th className="table-th">Portal Username</th>
              <th className="table-th">SFTP Status</th>
              <th className="table-th">SFTP Command</th>
              <th className="table-th">Focal Person Email</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-500 text-sm">No facilities found.</td>
              </tr>
            ) : (
              filtered.map((f) => {
                const sftpCmd = `sftp ${f.code.toLowerCase()}@${SFTP_HOST}`
                return (
                  <tr key={f.id} className="hover:bg-gray-50">
                    <td className="table-td font-mono font-semibold">{f.code}</td>
                    <td className="table-td font-medium text-gray-900">{f.name}</td>
                    <td className="table-td">
                      <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                        {f.portal_username ?? '—'}
                      </span>
                    </td>
                    <td className="table-td">
                      {f.sftp_provisioned
                        ? <span className="badge-compliant">Active</span>
                        : <span className="badge-never">Not Provisioned</span>}
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-1">
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{sftpCmd}</code>
                        <CopyButton text={sftpCmd} />
                      </div>
                    </td>
                    <td className="table-td">
                      <a href={`mailto:${f.focal_person_email}`} className="text-nhic-green hover:underline text-xs">
                        {f.focal_person_email}
                      </a>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <AddFacilityModal
          onClose={() => setShowModal(false)}
          onCreated={(newFac) => setFacilities((prev) => [...prev, newFac])}
        />
      )}
    </div>
  )
}
