<script setup>
import { ref, onMounted } from 'vue'
import { getMachineryStats } from '../api/machinery'
import { getOrderList } from '../api/order'
import { getUserList } from '../api/user'
import { getRepairList } from '../api/repair'
import { getDisputeList } from '../api/dispute'

const stats = ref({ available: 0, rented: 0, maintenance: 0 })
const orderCount = ref(0)
const pendingOrders = ref(0)
const repairPendingOrders = ref(0)
const underRepairOrders = ref(0)
const confirmedOrders = ref(0)
const userCount = ref(0)
const pendingRepairs = ref(0)
const processingRepairs = ref(0)
const pendingDisputes = ref(0)
const loading = ref(true)

onMounted(async () => {
  try {
    const [statsRes, orderRes, pendingOrderRes, confirmedOrderRes,
           repairPendingOrderRes, underRepairOrderRes,
           userRes, repairRes, processingRepairRes, disputeRes] = await Promise.all([
      getMachineryStats(),
      getOrderList({ page: 1, page_size: 1 }),
      getOrderList({ page: 1, page_size: 1, status: 'pending' }),
      getOrderList({ page: 1, page_size: 1, status: 'confirmed' }),
      getOrderList({ page: 1, page_size: 1, status: 'repair_pending' }),
      getOrderList({ page: 1, page_size: 1, status: 'under_repair' }),
      getUserList({ page: 1, page_size: 1, role: 'user' }),
      getRepairList({ page: 1, page_size: 1, status: 'pending' }),
      getRepairList({ page: 1, page_size: 1, status: 'processing' }),
      getDisputeList({ page: 1, page_size: 1, status: 'pending' }),
    ])
    stats.value = statsRes
    orderCount.value = orderRes.total || 0
    pendingOrders.value = pendingOrderRes.total || 0
    confirmedOrders.value = confirmedOrderRes.total || 0
    repairPendingOrders.value = repairPendingOrderRes.total || 0
    underRepairOrders.value = underRepairOrderRes.total || 0
    userCount.value = userRes.total || 0
    pendingRepairs.value = repairRes.total || 0
    processingRepairs.value = processingRepairRes.total || 0
    pendingDisputes.value = disputeRes.total || 0
  } catch {}
  loading.value = false
})

const totalMachinery = () => stats.value.available + stats.value.rented + stats.value.maintenance
</script>

<template>
  <div class="dashboard" v-loading="loading">
    <!-- 核心统计 -->
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-green">
          <div class="stat-number">{{ totalMachinery() }}</div>
          <div class="stat-label">农机库存</div>
          <div class="stat-detail">
            可租 {{ stats.available }} / 已租 {{ stats.rented }} / 保养 {{ stats.maintenance }}
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-blue">
          <div class="stat-number">{{ orderCount }}</div>
          <div class="stat-label">总订单</div>
          <div class="stat-detail">
            待确认 {{ pendingOrders }} / 租赁中 {{ confirmedOrders }}
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-orange">
          <div class="stat-number">{{ userCount }}</div>
          <div class="stat-label">注册农户</div>
          <div class="stat-detail">小程序用户</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-red">
          <div class="stat-number">{{ pendingRepairs + processingRepairs }}</div>
          <div class="stat-label">活跃报修</div>
          <div class="stat-detail">
            待处理 {{ pendingRepairs }} / 维修中 {{ processingRepairs }}
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 异常关注 -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="8">
        <el-card shadow="hover" class="attention-card" :class="{ 'has-alert': repairPendingOrders > 0 }">
          <div class="attention-number">{{ repairPendingOrders }}</div>
          <div class="attention-label">报修中订单</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="attention-card" :class="{ 'has-alert': underRepairOrders > 0 }">
          <div class="attention-number">{{ underRepairOrders }}</div>
          <div class="attention-label">维修中订单</div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" class="attention-card" :class="{ 'has-alert': pendingDisputes > 0 }">
          <div class="attention-number">{{ pendingDisputes }}</div>
          <div class="attention-label">待处理投诉</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="12">
        <el-card>
          <template #header><span>快捷入口</span></template>
          <div class="quick-links">
            <router-link to="/machinery"><el-button type="primary">农机管理</el-button></router-link>
            <router-link to="/order"><el-button type="success">订单管理</el-button></router-link>
            <router-link to="/repair"><el-button type="danger">报修管理</el-button></router-link>
            <router-link to="/user"><el-button type="warning">用户管理</el-button></router-link>
            <router-link to="/maintenance"><el-button>维护计划</el-button></router-link>
            <router-link to="/guide"><el-button>保养指南</el-button></router-link>
            <router-link to="/dispute"><el-button>投诉处理</el-button></router-link>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header><span>农机状态分布</span></template>
          <div class="status-bars">
            <div class="bar-item">
              <span class="bar-label">空闲可租</span>
              <el-progress :percentage="totalMachinery() ? Math.round(stats.available / totalMachinery() * 100) : 0" color="#67c23a" />
            </div>
            <div class="bar-item">
              <span class="bar-label">出租中</span>
              <el-progress :percentage="totalMachinery() ? Math.round(stats.rented / totalMachinery() * 100) : 0" color="#409eff" />
            </div>
            <div class="bar-item">
              <span class="bar-label">保养中</span>
              <el-progress :percentage="totalMachinery() ? Math.round(stats.maintenance / totalMachinery() * 100) : 0" color="#e6a23c" />
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.stat-card { text-align: center; padding: 10px 0; }
.stat-number { font-size: 36px; font-weight: 700; line-height: 1.2; }
.stat-label { font-size: 14px; color: #666; margin-top: 4px; }
.stat-detail { font-size: 12px; color: #999; margin-top: 8px; }
.stat-green .stat-number { color: #67c23a; }
.stat-blue .stat-number { color: #409eff; }
.stat-orange .stat-number { color: #e6a23c; }
.stat-red .stat-number { color: #f56c6c; }

.attention-card { text-align: center; padding: 16px 0; }
.attention-number { font-size: 32px; font-weight: 700; color: #333; }
.attention-label { font-size: 13px; color: #999; margin-top: 4px; }
.has-alert .attention-number { color: #e6a23c; }

.quick-links { display: flex; gap: 12px; flex-wrap: wrap; }
.quick-links a { text-decoration: none; }
.status-bars { display: flex; flex-direction: column; gap: 16px; }
.bar-item { display: flex; align-items: center; gap: 12px; }
.bar-label { width: 60px; font-size: 14px; color: #666; flex-shrink: 0; }
.bar-item .el-progress { flex: 1; }
</style>
