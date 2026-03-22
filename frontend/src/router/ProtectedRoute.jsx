import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

/**
 * Wraps routes that require authentication.
 * Optionally restricts to a specific role.
 */
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-nhic-green" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (role && user.role !== role) {
    // Wrong role — redirect to their home
    const home = user.role === 'admin' ? '/admin/dashboard' : '/facility/uploads'
    return <Navigate to={home} replace />
  }

  return children
}
