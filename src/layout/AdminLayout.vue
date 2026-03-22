<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { removeToken } from '../utils/auth'
import { logout, getAdminProfile } from '../api/auth'

const router = useRouter()
const route = useRoute()
const isCollapse = ref(false)
const adminName = ref('管理员')

const activeMenu = computed(() => route.path)

onMounted(async () => {
  try {
    const res = await getAdminProfile()
    adminName.value = res.username || res.role || '管理员'
  } catch {}
})

const menuItems = [
  { path: '/dashboard', title: '首页概览', icon: 'Odometer' },
  { path: '/machinery', title: '农机管理', icon: 'SetUp' },
  { path: '/order', title: '订单管理', icon: 'Document' },
  { path: '/user', title: '用户管理', icon: 'User' },
  { path: '/repair', title: '报修管理', icon: 'WarnTriangleFilled' },
  { path: '/guide', title: '保养指南', icon: 'Reading' },
  { path: '/maintenance', title: '维护计划', icon: 'Calendar' },
  { path: '/dispute', title: '投诉处理', icon: 'ChatDotSquare' },
]

async function handleLogout() {
  try {
    await ElMessageBox.confirm('确定退出登录？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    try { await logout() } catch {}
    removeToken()
    router.push('/login')
  } catch {}
}
</script>

<template>
  <el-container class="layout-container">
    <el-aside :width="isCollapse ? '64px' : '220px'" class="layout-aside">
      <div class="logo-area">
        <img src="../assets/logo.png" alt="logo" class="logo-img" />
        <h1 v-show="!isCollapse">新农农机</h1>
      </div>
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        :collapse-transition="false"
      >
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <el-icon><component :is="item.icon" /></el-icon>
          <template #title>{{ item.title }}</template>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <el-icon class="collapse-btn" @click="isCollapse = !isCollapse" :size="20">
            <Fold v-if="!isCollapse" />
            <Expand v-else />
          </el-icon>
          <span class="page-title">{{ route.meta.title }}</span>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleLogout">
            <span class="admin-info">
              {{ adminName }}
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout-container {
  height: 100%;
}

.layout-aside {
  background-color: #304156;
  transition: width 0.3s;
  overflow: hidden;
}

.logo-area {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #263445;
}

.logo-img {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  flex-shrink: 0;
}

.logo-area h1 {
  color: #fff;
  font-size: 18px;
  white-space: nowrap;
  margin-left: 10px;
}

.layout-header {
  background: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 60px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.collapse-btn {
  cursor: pointer;
  color: #333;
}

.page-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
}

.admin-info {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  color: #333;
  font-size: 14px;
}

.layout-main {
  background: #f0f2f5;
  padding: 20px;
}

.el-menu {
  border-right: none;
}
</style>
