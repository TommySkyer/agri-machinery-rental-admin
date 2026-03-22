import request from '../utils/request'

export function getMachineryList(params) {
  return request.get('/api/public/machinery/list', { params })
}

export function getMachineryDetail(id) {
  return request.get(`/api/public/machinery/${id}`)
}

export function addMachinery(data) {
  return request.post('/api/admin/machinery', data)
}

export function updateMachinery(id, data) {
  return request.put(`/api/admin/machinery/${id}`, data)
}

export function deleteMachinery(id) {
  return request.delete(`/api/admin/machinery/${id}`)
}

export function getMachineryStats() {
  return request.get('/api/admin/machinery/stats')
}

export function uploadImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/api/admin/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
