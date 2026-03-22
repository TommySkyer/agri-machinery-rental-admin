import request from '../utils/request'

export function getUserList(params) {
  return request.get('/api/admin/user/list', { params })
}

export function getUserDetail(id) {
  return request.get(`/api/admin/user/${id}`)
}

export function verifyUser(id, verified) {
  return request.put(`/api/admin/user/${id}/verify`, { verified })
}
