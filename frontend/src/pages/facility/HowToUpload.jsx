import React, { useState } from 'react'
import { useAuth } from '../../router/AuthContext'
import PageHeader from '../../components/PageHeader'

function CodeBlock({ code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="relative group">
      <pre className="bg-gray-900 text-gray-100 text-sm rounded-lg p-4 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  )
}

function Step({ number, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 w-8 h-8 rounded-full bg-nhic-green text-white text-sm font-bold flex items-center justify-center">
        {number}
      </div>
      <div className="flex-1 pb-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-2">{title}</h3>
        {children}
      </div>
    </div>
  )
}

export default function HowToUpload() {
  const { user } = useAuth()
  const [emrTab, setEmrTab] = useState('openmrs')

  // Try to get the facility code from the username (which equals code.toLowerCase())
  const CODE = user?.username?.toUpperCase() ?? 'YOUR_CODE'
  const TODAY = new Date().toISOString().slice(0, 10)

  const openMRSSteps = {
    export: `# Step 1 — Export OpenMRS database
mysqldump -u openmrs -p openmrs | gzip > ${CODE}_openmrs_$(date +%F).sql.gz`,
    transfer: `# Step 2 — Transfer via SFTP
sftp ${CODE.toLowerCase()}@sftp.nhic.moh.gov.rw
put ${CODE}_openmrs_${TODAY}.sql.gz /uploads/${CODE}/`,
    verify: `# Step 3 — Verify the upload (optional)
ls /uploads/${CODE}/`,
  }

  const openClinicSteps = {
    export: `# Step 1 — Export OpenClinic database
mysqldump -u root -p openclinic | gzip > ${CODE}_openclinic_$(date +%F).sql.gz`,
    transfer: `# Step 2 — Transfer via SFTP
sftp ${CODE.toLowerCase()}@sftp.nhic.moh.gov.rw
put ${CODE}_openclinic_${TODAY}.sql.gz /uploads/${CODE}/`,
    verify: `# Step 3 — Verify the upload (optional)
ls /uploads/${CODE}/`,
  }

  const steps = emrTab === 'openmrs' ? openMRSSteps : openClinicSteps
  const dbName = emrTab === 'openmrs' ? 'openmrs' : 'openclinic'
  const dbUser = emrTab === 'openmrs' ? 'openmrs' : 'root'

  return (
    <div>
      <PageHeader
        title="How to Upload"
        subtitle="Step-by-step guide to submitting your EMR database dump"
      />

      {/* Info card */}
      <div className="card p-5 mb-6 bg-nhic-green-light border-nhic-green border">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-nhic-green shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-sm text-gray-700">
            <p className="font-medium text-gray-900">Your facility code: <span className="font-mono text-nhic-green">{CODE}</span></p>
            <p className="mt-0.5">
              Uploads are expected every 30 days. The NHIC monitoring team is notified automatically
              when your file arrives. For help, contact{' '}
              <a href="mailto:hirwa.muzungu@moh.gov.rw" className="text-nhic-green hover:underline font-medium">
                hirwa.muzungu@moh.gov.rw
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* EMR tab selector */}
      <div className="flex gap-2 mb-6">
        {[
          { id: 'openmrs', label: 'OpenMRS' },
          { id: 'openclinic', label: 'OpenClinic' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setEmrTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium rounded-md border transition-colors ${
              emrTab === tab.id
                ? 'bg-nhic-green text-white border-nhic-green'
                : 'bg-white text-gray-600 border-gray-300 hover:border-nhic-green hover:text-nhic-green'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Steps */}
      <div className="card p-6">
        <Step number={1} title={`Export the ${dbName} database`}>
          <p className="text-sm text-gray-600 mb-3">
            Open a terminal on your EMR server and run the following command. Replace the
            password prompt with the <strong>{dbUser}</strong> MySQL user password.
          </p>
          <CodeBlock code={steps.export} />
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
            <p className="text-xs text-amber-800">
              <strong>File naming:</strong> The filename must follow the exact format{' '}
              <code className="font-mono">{CODE}_{emrTab}_{TODAY}.sql.gz</code>.
              Using <code className="font-mono">$(date +%F)</code> generates today's date automatically.
            </p>
          </div>
        </Step>

        <Step number={2} title="Transfer the file via SFTP">
          <p className="text-sm text-gray-600 mb-3">
            Connect to the NHIC SFTP server using your facility credentials and upload
            the file to your designated folder.
          </p>
          <CodeBlock code={steps.transfer} />
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-xs text-blue-800">
              <strong>Credentials:</strong> Your SFTP username is your facility code in
              lowercase (<code className="font-mono">{CODE.toLowerCase()}</code>).
              Your password was issued by NHIC. Contact{' '}
              <a href="mailto:hirwa.muzungu@moh.gov.rw" className="underline">
                hirwa.muzungu@moh.gov.rw
              </a>{' '}
              if you need it reset.
            </p>
          </div>
        </Step>

        <Step number={3} title="Confirm receipt">
          <p className="text-sm text-gray-600 mb-3">
            You can optionally verify your file is in place, then type <code className="font-mono text-sm bg-gray-100 px-1 rounded">exit</code> to close the SFTP session.
          </p>
          <CodeBlock code={steps.verify} />
          <p className="text-sm text-gray-600 mt-3">
            The NHIC monitoring system scans for new files every 6 hours. Once detected, you
            will receive a confirmation email at the address registered for your facility.
            The file will then appear in your{' '}
            <a href="/facility/uploads" className="text-nhic-green hover:underline font-medium">
              My Uploads
            </a>{' '}
            list with status <strong>Pending</strong>.
          </p>
        </Step>
      </div>

      {/* FAQ */}
      <div className="card p-6 mt-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-4">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            {
              q: 'How often do I need to upload?',
              a: 'Every 30 days. Your compliance status will turn "Overdue" after 30 days and "Never" after 60 days without an upload.',
            },
            {
              q: 'What if the filename is wrong?',
              a: `The system will ignore files that don't match the required format: ${CODE}_${emrTab}_YYYY-MM-DD.sql.gz. Double-check the date format uses hyphens (e.g. ${TODAY}).`,
            },
            {
              q: 'How large can the file be?',
              a: 'There is no hard size limit. For very large databases (>5 GB), consider using a reliable connection and check that the transfer completes without interruption.',
            },
            {
              q: 'My SFTP password does not work.',
              a: 'Contact NHIC at hirwa.muzungu@moh.gov.rw to have your SFTP credentials reset.',
            },
          ].map((item, i) => (
            <div key={i}>
              <p className="text-sm font-medium text-gray-900">{item.q}</p>
              <p className="text-sm text-gray-600 mt-0.5">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
