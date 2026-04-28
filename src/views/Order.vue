<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { getOrderList, confirmOrder, rejectOrder, returnOrder, approveOperator, rejectOperator } from '../api/order'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, status: '' })

const statusMap = {
  pending: { text: '待确认', type: 'warning' },
  confirmed: { text: '租赁中', type: 'primary' },
  repair_pending: { text: '报修中', type: 'danger' },
  under_repair: { text: '维修中', type: 'danger' },
  rejected: { text: '已拒绝', type: 'danger' },
  cancelled: { text: '已取消', type: 'info' },
  returned: { text: '已归还', type: 'success' },
}

const priorityMap = {
  high: { text: '高(农忙季)', type: 'danger' },
  normal: { text: '普通', type: 'info' },
}

const pricingModeMap = {
  daily: '按天',
  area: '按亩',
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    const res = await getOrderList(params)
    tableData.value = res.list || []
    total.value = res.total || 0
  } catch {}
  loading.value = false
}

function handleSearch() {
  query.page = 1
  fetchData()
}

function handlePageChange(page) {
  query.page = page
  fetchData()
}

async function handleConfirm(row) {
  try {
    await ElMessageBox.confirm(`确认订单 ${row.order_no}？本次将占用 ${row.quantity || 1} 台库存。`, '确认订单', { type: 'info' })
    await confirmOrder(row.id)
    ElMessage.success('订单已确认')
    fetchData()
  } catch {}
}

async function handleReject(row) {
  try {
    await ElMessageBox.confirm(`拒绝订单 ${row.order_no}？`, '拒绝订单', { type: 'warning' })
    await rejectOrder(row.id)
    ElMessage.success('订单已拒绝')
    fetchData()
  } catch {}
}

async function handleReturn(row) {
  try {
    await ElMessageBox.confirm(`确认订单 ${row.order_no} 已归还？归还后农机恢复空闲，用户信用分 +10。`, '标记归还', { type: 'info' })
    await returnOrder(row.id)
    ElMessage.success('已标记归还')
    fetchData()
  } catch {}
}

async function handleApproveOperator(row) {
  try {
    await ElMessageBox.confirm(
      `批准用户追加操作员 ${row.operator_request_days} 天？\n费用增加 ¥${row.operator_request_days * 200 * (row.quantity || 1)}` +
        (row.need_operator ? `\n当前已有 ${row.operator_days} 天，追加后共 ${row.operator_days + row.operator_request_days} 天` : ''),
      '批准追加操作员',
      { type: 'info' }
    )
    await approveOperator(row.id)
    ElMessage.success('已批准加购操作员')
    fetchData()
  } catch {}
}

async function handleRejectOperator(row) {
  try {
    await ElMessageBox.confirm(`拒绝用户的加购操作员申请？`, '拒绝加购', { type: 'warning' })
    await rejectOperator(row.id)
    ElMessage.success('已拒绝加购申请')
    fetchData()
  } catch {}
}

onMounted(fetchData)
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="handleSearch">
            <el-option label="待确认" value="pending" />
            <el-option label="租赁中" value="confirmed" />
            <el-option label="报修中" value="repair_pending" />
            <el-option label="维修中" value="under_repair" />
            <el-option label="已拒绝" value="rejected" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="已归还" value="returned" />
          </el-select>
          <el-button :icon="Refresh" @click="fetchData" :loading="loading">刷新</el-button>
        </div>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="order_no" label="订单号" width="180" />
        <el-table-column label="用户" width="100">
          <template #default="{ row }">{{ row.username || 'ID:' + row.user_id }}</template>
        </el-table-column>
        <el-table-column label="农机" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ row.machinery_name || 'ID:' + row.machinery_id }}</template>
        </el-table-column>
        <el-table-column label="数量" width="70">
          <template #default="{ row }">{{ row.quantity || 1 }} 台</template>
        </el-table-column>
        <el-table-column label="计价" width="70">
          <template #default="{ row }">{{ pricingModeMap[row.pricing_mode] || row.pricing_mode }}</template>
        </el-table-column>
        <el-table-column label="日期" width="200">
          <template #default="{ row }">
            {{ row.start_date?.substring(0,10) }} ~ {{ row.end_date?.substring(0,10) }}
          </template>
        </el-table-column>
        <el-table-column label="操作员" width="110">
          <template #default="{ row }">
            <template v-if="row.operator_request_status === 'pending'">
              <el-tag type="warning" size="small" effect="dark">申请追加{{ row.operator_request_days }}天</el-tag>
            </template>
            <template v-else-if="row.need_operator">
              <el-tag type="success" size="small">{{ row.operator_days }}天</el-tag>
            </template>
            <template v-else>
              <el-tag type="info" size="small">无</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="总价" width="90">
          <template #default="{ row }">¥{{ row.total_price }}</template>
        </el-table-column>
        <el-table-column label="押金" width="80">
          <template #default="{ row }">
            <span v-if="row.deposit > 0">¥{{ row.deposit }}</span>
            <span v-else style="color:#999">-</span>
          </template>
        </el-table-column>
        <el-table-column label="优先级" width="100">
          <template #default="{ row }">
            <el-tag :type="priorityMap[row.priority]?.type" size="small">
              {{ priorityMap[row.priority]?.text || row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.text || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <!-- 订单操作 -->
            <template v-if="row.status === 'pending'">
              <el-button type="success" link @click="handleConfirm(row)">确认</el-button>
              <el-button type="danger" link @click="handleReject(row)">拒绝</el-button>
            </template>
            <template v-if="row.status === 'confirmed' || row.status === 'repair_pending' || row.status === 'under_repair'">
              <el-button type="primary" link @click="handleReturn(row)">标记归还</el-button>
            </template>
            <!-- 加购操作员审核 -->
            <template v-if="row.operator_request_status === 'pending'">
              <el-divider direction="vertical" />
              <el-button type="warning" link @click="handleApproveOperator(row)">批准加购</el-button>
              <el-button type="info" link @click="handleRejectOperator(row)">拒绝加购</el-button>
            </template>
            <span v-if="['returned', 'rejected', 'cancelled'].includes(row.status) && row.operator_request_status !== 'pending'"
              style="color: #999; font-size: 12px">
              已结束
            </span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="total"
          :page-size="query.page_size"
          :current-page="query.page"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.toolbar-left {
  display: flex;
  gap: 12px;
  align-items: center;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
