import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './router/AuthContext'
import ProtectedRoute from './router/ProtectedRoute'
import Layout from './components/Layout'

import Login from './pages/Login'

// Admin pages
import Dashboard from './pages/admin/Dashboard'
import Facilities from './pages/admin/Facilities'
import FacilityDetail from './pages/admin/FacilityDetail'
import Uploads from './pages/admin/Uploads'
import Credentials from './pages/admin/Credentials'

// Facility pages
import MyUploads from './pages/facility/MyUploads'
import HowToUpload from './pages/facility/HowToUpload'

function AdminRoutes() {
  return (
    <ProtectedRoute role="admin">
      <Layout>
        <Routes>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="facilities" element={<Facilities />} />
          <Route path="facilities/:id" element={<FacilityDetail />} />
          <Route path="uploads" element={<Uploads />} />
          <Route path="credentials" element={<Credentials />} />
          <Route index element={<Navigate to="dashboard" replace />} />
        </Routes>
      </Layout>
    </ProtectedRoute>
  )
}

function FacilityRoutes() {
  return (
    <ProtectedRoute role="facility">
      <Layout>
        <Routes>
          <Route path="uploads" element={<MyUploads />} />
          <Route path="how-to-upload" element={<HowToUpload />} />
          <Route index element={<Navigate to="uploads" replace />} />
        </Routes>
      </Layout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/*" element={<AdminRoutes />} />
          <Route path="/facility/*" element={<FacilityRoutes />} />
          {/* Default redirect — AuthContext will send to right home after /me resolves */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
