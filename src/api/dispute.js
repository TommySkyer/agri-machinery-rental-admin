import request from '../utils/request'

export function getDisputeList(params) {
  return request.get('/api/admin/dispute/list', { params })
}

export function mediateDispute(id, data) {
  return request.put(`/api/admin/dispute/${id}/mediate`, data)
}
