import request from '../utils/request'

export function getGuideList(params) {
  return request.get('/api/public/guide/list', { params })
}

export function getGuideDetail(id) {
  return request.get(`/api/public/guide/${id}`)
}

export function addGuide(data) {
  return request.post('/api/admin/guide', data)
}

export function updateGuide(id, data) {
  return request.put(`/api/admin/guide/${id}`, data)
}

export function deleteGuide(id) {
  return request.delete(`/api/admin/guide/${id}`)
}
