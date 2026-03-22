import request from '../utils/request'

export function getOrderList(params) {
  return request.get('/api/admin/order/list', { params })
}

export function confirmOrder(id) {
  return request.put(`/api/admin/order/${id}/confirm`)
}

export function rejectOrder(id) {
  return request.put(`/api/admin/order/${id}/reject`)
}

export function returnOrder(id) {
  return request.put(`/api/admin/order/${id}/return`)
}

export function approveOperator(id) {
  return request.put(`/api/admin/order/${id}/approve-operator`)
}

export function rejectOperator(id) {
  return request.put(`/api/admin/order/${id}/reject-operator`)
}
