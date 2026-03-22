import React from 'react'

const config = {
  // Compliance status
  compliant: { label: 'Compliant', className: 'badge-compliant' },
  overdue:   { label: 'Overdue',   className: 'badge-overdue'   },
  never:     { label: 'Never',     className: 'badge-never'     },
  // Upload status
  pending:   { label: 'Pending',   className: 'badge-pending'   },
  processed: { label: 'Processed', className: 'badge-processed' },
  failed:    { label: 'Failed',    className: 'badge-failed'    },
}

export default function StatusBadge({ status }) {
  const cfg = config[status] ?? { label: status, className: 'badge-pending' }
  return <span className={cfg.className}>{cfg.label}</span>
}
