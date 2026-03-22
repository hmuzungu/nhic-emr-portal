import api from './axios'

export const getFacilities = (params = {}) =>
  api.get('/facilities/', { params })

export const getFacility = (id) =>
  api.get(`/facilities/${id}/`)

export const createFacility = (data) =>
  api.post('/facilities/', data)

export const updateFacility = (id, data) =>
  api.patch(`/facilities/${id}/`, data)

export const getFacilityUploads = (id) =>
  api.get(`/facilities/${id}/uploads/`)
