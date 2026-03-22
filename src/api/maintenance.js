import request from '../utils/request'

export function getMaintenanceList(params) {
  return request.get('/api/admin/maintenance/list', { params })
}

export function addMaintenance(data) {
  return request.post('/api/admin/maintenance', data)
}

export function completeMaintenance(id, data) {
  return request.put(`/api/admin/maintenance/${id}/complete`, data)
}
