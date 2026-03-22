import request from '../utils/request'

export function login(data) {
  return request.post('/api/public/login', data)
}

export function getAdminProfile() {
  return request.get('/api/admin/profile')
}

export function logout() {
  return request.post('/api/admin/logout')
}

export function register(data) {
  return request.post('/api/public/register', data)
}
