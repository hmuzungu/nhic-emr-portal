import api from './axios'

export const getUploads = (params = {}) =>
  api.get('/uploads/', { params })

export const getUpload = (id) =>
  api.get(`/uploads/${id}/`)

export const getDashboardStats = () =>
  api.get('/dashboard/stats/')
