import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '../utils/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/',
    component: () => import('../layout/AdminLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '首页概览' },
      },
      {
        path: 'machinery',
        name: 'Machinery',
        component: () => import('../views/Machinery.vue'),
        meta: { title: '农机管理' },
      },
      {
        path: 'order',
        name: 'Order',
        component: () => import('../views/Order.vue'),
        meta: { title: '订单管理' },
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('../views/User.vue'),
        meta: { title: '用户管理' },
      },
      {
        path: 'repair',
        name: 'Repair',
        component: () => import('../views/Repair.vue'),
        meta: { title: '报修管理' },
      },
      {
        path: 'guide',
        name: 'Guide',
        component: () => import('../views/Guide.vue'),
        meta: { title: '保养指南' },
      },
      {
        path: 'maintenance',
        name: 'Maintenance',
        component: () => import('../views/Maintenance.vue'),
        meta: { title: '维护计划' },
      },
      {
        path: 'dispute',
        name: 'Dispute',
        component: () => import('../views/Dispute.vue'),
        meta: { title: '投诉处理' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 新农农机租赁` : '新农农机租赁管理后台'

  if (to.path === '/login') {
    next()
  } else {
    const token = getToken()
    if (!token) {
      next('/login')
    } else {
      next()
    }
  }
})

export default router
