<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getDisputeList, mediateDispute } from '../api/dispute'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, status: '' })

const dialogVisible = ref(false)
const detailDialogVisible = ref(false)
const saving = ref(false)
const form = reactive({ resolution: '' })
let handlingId = null
const detailRow = ref(null)

const actionMap = {
  submit: '用户提交',
  reply: '管理员回复',
  confirm: '用户确认解决',
  reject: '用户打回',
}

const statusMap = {
  pending: { text: '待处理', type: 'danger' },
  mediating: { text: '等待用户确认', type: 'warning' },
  resolved: { text: '已解决', type: 'success' },
}

const typeMap = {
  efficiency: '机器效率问题',
  attitude: '服务态度问题',
  fee: '收费争议',
  malfunction: '机器故障频发',
  schedule: '租赁时间争议',
  other: '其他问题',
  damage: '损坏',
  delay: '延期',
  quality: '质量',
}

const detailLogs = computed(() => {
  if (!detailRow.value?.logs) return []
  try { return JSON.parse(detailRow.value.logs) } catch { return [] }
})

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    const res = await getDisputeList(params)
    tableData.value = res.list || []
    total.value = res.total || 0
  } catch {}
  loading.value = false
}

function handleSearch() { query.page = 1; fetchData() }
function handlePageChange(page) { query.page = page; fetchData() }

function openDetail(row) {
  detailRow.value = row
  detailDialogVisible.value = true
}

function openMediate(row) {
  handlingId = row.id
  form.resolution = ''
  dialogVisible.value = true
}

function openMediateFromDetail() {
  openMediate(detailRow.value)
  detailDialogVisible.value = false
}

async function submitMediate() {
  if (!form.resolution) { ElMessage.warning('请填写回复内容'); return }
  saving.value = true
  try {
    await mediateDispute(handlingId, { resolution: form.resolution })
    ElMessage.success('已回复，等待用户确认')
    dialogVisible.value = false
    fetchData()
  } catch {}
  saving.value = false
}

onMounted(fetchData)
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="handleSearch">
          <el-option label="待处理" value="pending" />
          <el-option label="等待确认" value="mediating" />
          <el-option label="已解决" value="resolved" />
        </el-select>
        <el-button @click="fetchData">刷新</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="order_id" label="订单ID" width="80" />
        <el-table-column prop="user_id" label="用户ID" width="70" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">{{ typeMap[row.type] || row.type }}</template>
        </el-table-column>
        <el-table-column prop="description" label="投诉内容" min-width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.text || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="resolution" label="处理结果" min-width="140" show-overflow-tooltip />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="openDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'pending'" type="primary" link @click="openMediate(row)">回复</el-button>
            <span v-else-if="row.status === 'mediating'" style="color: #e6a23c; font-size: 12px; margin-left: 8px">等用户确认</span>
            <span v-else style="color: #999; font-size: 12px; margin-left: 8px">已解决</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next" :total="total" :page-size="query.page_size" :current-page="query.page" @current-change="handlePageChange" />
      </div>
    </el-card>

    <!-- Detail dialog -->
    <el-dialog v-model="detailDialogVisible" title="投诉详情" width="600px">
      <el-descriptions :column="2" border v-if="detailRow">
        <el-descriptions-item label="投诉ID">{{ detailRow.id }}</el-descriptions-item>
        <el-descriptions-item label="订单ID">{{ detailRow.order_id }}</el-descriptions-item>
        <el-descriptions-item label="用户ID">{{ detailRow.user_id }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ typeMap[detailRow.type] || detailRow.type }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusMap[detailRow.status]?.type">{{ statusMap[detailRow.status]?.text }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ detailRow.created_at?.substring?.(0,16)?.replace('T',' ') }}</el-descriptions-item>
        <el-descriptions-item label="投诉内容" :span="2">{{ detailRow.description }}</el-descriptions-item>
        <el-descriptions-item label="处理结果" :span="2" v-if="detailRow.resolution">{{ detailRow.resolution }}</el-descriptions-item>
      </el-descriptions>

      <div v-if="detailLogs.length" class="logs-section">
        <h4>沟通记录</h4>
        <div v-for="(log, i) in detailLogs" :key="i" class="log-item" :class="'log-' + log.role">
          <div class="log-header">
            <span class="log-role">{{ log.role === 'admin' ? '管理员' : '用户' }}</span>
            <span class="log-action">{{ actionMap[log.action] || log.action }}</span>
            <span class="log-time">{{ log.time }}</span>
          </div>
          <div class="log-content">{{ log.content }}</div>
        </div>
      </div>

      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button v-if="detailRow?.status === 'pending'" type="primary" @click="openMediateFromDetail">回复</el-button>
      </template>
    </el-dialog>

    <!-- Mediate dialog -->
    <el-dialog v-model="dialogVisible" title="回复投诉" width="500px">
      <p style="font-size: 13px; color: #999; margin-bottom: 12px">回复后将等待用户确认是否满意，用户可选择确认解决或打回重新处理。</p>
      <el-form label-width="80px">
        <el-form-item label="回复内容">
          <el-input v-model="form.resolution" type="textarea" :rows="4" placeholder="请输入处理方案或回复内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitMediate">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.pagination { margin-top: 16px; display: flex; justify-content: flex-end; }
.logs-section { margin-top: 16px; }
.logs-section h4 { margin-bottom: 8px; font-size: 14px; color: #333; }
.log-item { padding: 10px 12px; border-radius: 6px; margin-bottom: 8px; }
.log-admin { background: #ecf5ff; border-left: 3px solid #409eff; }
.log-user { background: #f0f9eb; border-left: 3px solid #67c23a; }
.log-header { display: flex; gap: 10px; font-size: 12px; color: #999; margin-bottom: 4px; }
.log-role { font-weight: 600; color: #333; }
.log-action { color: #666; }
.log-time { margin-left: auto; }
.log-content { font-size: 13px; color: #333; }
</style>
