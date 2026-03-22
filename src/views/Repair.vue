<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { getRepairList, handleRepair } from '../api/repair'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, status: '' })

const dialogVisible = ref(false)
const saving = ref(false)
const handleForm = reactive({ action: 'remote_advise', result: '' })
let handlingId = null

const doneDialogVisible = ref(false)
const doneResult = ref('')
let doneId = null

const detailVisible = ref(false)
const detailRow = ref(null)

const statusMap = {
  pending: { text: '待处理', type: 'danger' },
  processing: { text: '处理中', type: 'warning' },
  resolved: { text: '已解决', type: 'success' },
}

const actionMap = {
  submit: '用户提交报修',
  remote_advise: '管理员远程告知',
  dispatch: '管理员派人维修',
  repair_done: '维修完成',
  user_confirm: '用户确认已解决',
  user_reject: '用户拒绝处理',
}

const detailLogs = computed(() => {
  if (!detailRow.value || !detailRow.value.logs) return []
  try { return JSON.parse(detailRow.value.logs) } catch { return [] }
})

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    const res = await getRepairList(params)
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

function openDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

function openHandle(row) {
  handlingId = row.id
  handleForm.action = 'remote_advise'
  handleForm.result = ''
  dialogVisible.value = true
}

function openHandleFromDetail() {
  handlingId = detailRow.value.id
  handleForm.action = 'remote_advise'
  handleForm.result = ''
  detailVisible.value = false
  dialogVisible.value = true
}

function openRepairDone(row) {
  doneId = row.id
  doneResult.value = ''
  doneDialogVisible.value = true
}

function openRepairDoneFromDetail() {
  doneId = detailRow.value.id
  doneResult.value = ''
  detailVisible.value = false
  doneDialogVisible.value = true
}

async function submitRepairDone() {
  saving.value = true
  try {
    await handleRepair(doneId, { action: 'repair_done', result: doneResult.value.trim() })
    ElMessage.success('维修完成，订单已恢复租赁中')
    doneDialogVisible.value = false
    fetchData()
  } catch {}
  saving.value = false
}

async function submitHandle() {
  if (!handleForm.result.trim()) {
    ElMessage.warning('请填写处理说明')
    return
  }
  saving.value = true
  try {
    await handleRepair(handlingId, { action: handleForm.action, result: handleForm.result.trim() })
    ElMessage.success('处理成功')
    dialogVisible.value = false
    fetchData()
  } catch {}
  saving.value = false
}

function isDispatchRepair(row) {
  if (!row.logs) return false
  try {
    const logs = JSON.parse(row.logs)
    return logs.some(l => l.action === 'dispatch')
  } catch { return false }
}

function formatTime(t) {
  if (!t) return '-'
  return t.replace('T', ' ').substring(0, 19)
}

onMounted(fetchData)
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <div class="toolbar-left">
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="handleSearch">
            <el-option label="待处理" value="pending" />
            <el-option label="处理中" value="processing" />
            <el-option label="已解决" value="resolved" />
          </el-select>
          <el-button :icon="Refresh" @click="fetchData" style="margin-left: 10px">刷新</el-button>
        </div>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="user_id" label="用户ID" width="80" />
        <el-table-column prop="machinery_id" label="农机ID" width="80" />
        <el-table-column label="订单ID" width="80">
          <template #default="{ row }">
            {{ row.order_id > 0 ? row.order_id : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="description" label="故障描述" min-width="200" show-overflow-tooltip />
        <el-table-column label="图片" width="80">
          <template #default="{ row }">
            <el-image v-if="row.image_url" :src="row.image_url" style="width: 50px; height: 50px" fit="cover" :preview-src-list="[row.image_url]" :z-index="9999" preview-teleported />
            <span v-else style="color: #ccc">无</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.text || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="160">
          <template #default="{ row }">
            {{ formatTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'pending'" type="primary" link @click="openHandle(row)">处理</el-button>
            <template v-else-if="row.status === 'processing'">
              <el-button v-if="isDispatchRepair(row)" type="success" link @click="openRepairDone(row)">维修完成</el-button>
              <span v-else style="color: #ff9800; font-size: 12px; margin-left: 8px">等用户确认</span>
            </template>
            <span v-else style="color: #999; font-size: 12px; margin-left: 8px">已完成</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next" :total="total" :page-size="query.page_size" :current-page="query.page" @current-change="handlePageChange" />
      </div>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="报修详情" width="650px">
      <template v-if="detailRow">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="报修ID">{{ detailRow.id }}</el-descriptions-item>
          <el-descriptions-item label="用户ID">{{ detailRow.user_id }}</el-descriptions-item>
          <el-descriptions-item label="农机ID">{{ detailRow.machinery_id }}</el-descriptions-item>
          <el-descriptions-item label="订单ID">{{ detailRow.order_id > 0 ? detailRow.order_id : '未关联' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusMap[detailRow.status]?.type">{{ statusMap[detailRow.status]?.text || detailRow.status }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="提交时间">{{ formatTime(detailRow.created_at) }}</el-descriptions-item>
          <el-descriptions-item label="故障描述" :span="2">{{ detailRow.description }}</el-descriptions-item>
          <el-descriptions-item label="故障图片" :span="2">
            <el-image v-if="detailRow.image_url" :src="detailRow.image_url" style="width: 200px; height: 200px" fit="contain" :preview-src-list="[detailRow.image_url]" :z-index="9999" preview-teleported />
            <span v-else style="color: #999">无</span>
          </el-descriptions-item>
        </el-descriptions>

        <!-- 沟通记录 -->
        <div v-if="detailLogs.length > 0" class="logs-section">
          <h4>沟通记录</h4>
          <div v-for="(log, idx) in detailLogs" :key="idx" class="log-item" :class="'log-' + log.role">
            <div class="log-header">
              <span class="log-role">{{ log.role === 'admin' ? '管理员' : '用户' }}</span>
              <span class="log-action">{{ actionMap[log.action] || log.action }}</span>
              <span class="log-time">{{ log.time }}</span>
            </div>
            <div class="log-content">{{ log.content }}</div>
          </div>
        </div>
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="detailRow && detailRow.status === 'pending'" type="primary" @click="openHandleFromDetail">处理</el-button>
        <el-button v-if="detailRow && detailRow.status === 'processing' && isDispatchRepair(detailRow)" type="success" @click="openRepairDoneFromDetail">维修完成</el-button>
      </template>
    </el-dialog>

    <!-- 处理弹窗 -->
    <el-dialog v-model="dialogVisible" title="处理报修" width="500px">
      <el-form label-width="90px">
        <el-form-item label="处理方式">
          <el-select v-model="handleForm.action" style="width: 100%">
            <el-option label="远程告知解决方案" value="remote_advise" />
            <el-option label="派人下场维修" value="dispatch" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理说明">
          <el-input v-model="handleForm.result" type="textarea" :rows="3" placeholder="请填写处理方案或维修说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitHandle">确定</el-button>
      </template>
    </el-dialog>
    <!-- 维修完成弹窗 -->
    <el-dialog v-model="doneDialogVisible" title="标记维修完成" width="500px">
      <el-form label-width="90px">
        <el-form-item label="维修说明">
          <el-input v-model="doneResult" type="textarea" :rows="3" placeholder="请填写维修结果说明（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="doneDialogVisible = false">取消</el-button>
        <el-button type="success" :loading="saving" @click="submitRepairDone">确认完成</el-button>
      </template>
    </el-dialog>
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
  align-items: center;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.logs-section {
  margin-top: 20px;
}
.logs-section h4 {
  margin-bottom: 12px;
  color: #333;
}
.log-item {
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: 8px;
  font-size: 13px;
}
.log-admin {
  background: #e3f2fd;
  border-left: 3px solid #1976d2;
}
.log-user {
  background: #fff3e0;
  border-left: 3px solid #e65100;
}
.log-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}
.log-role {
  font-weight: bold;
}
.log-action {
  color: #666;
  font-size: 12px;
}
.log-time {
  color: #999;
  font-size: 12px;
  margin-left: auto;
}
.log-content {
  color: #333;
}
</style>
