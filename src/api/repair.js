import request from '../utils/request'

export function getRepairList(params) {
  return request.get('/api/admin/repair/list', { params })
}

export function handleRepair(id, data) {
  return request.put(`/api/admin/repair/${id}/handle`, data)
}
