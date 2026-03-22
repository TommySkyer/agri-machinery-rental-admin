<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList, getUserDetail, verifyUser } from '../api/user'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, role: '' })

const detailVisible = ref(false)
const detailLoading = ref(false)
const userDetail = ref({})

async function handleViewDetail(row) {
  detailVisible.value = true
  detailLoading.value = true
  try {
    const res = await getUserDetail(row.id)
    userDetail.value = res.data || res
  } catch {}
  detailLoading.value = false
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.role) params.role = query.role
    const res = await getUserList(params)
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

async function handleVerify(row, verified) {
  const action = verified ? '通过' : '驳回'
  try {
    await ElMessageBox.confirm(`确定${action}用户「${row.username || row.nickname || row.id}」的资质审核？`, '审核确认', { type: 'info' })
    await verifyUser(row.id, verified)
    ElMessage.success(`已${action}`)
    fetchData()
  } catch {}
}

onMounted(fetchData)
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <el-select v-model="query.role" placeholder="全部角色" clearable style="width: 140px" @change="handleSearch">
          <el-option label="普通用户" value="user" />
          <el-option label="管理员" value="admin" />
        </el-select>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="nickname" label="昵称" width="120" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="角色" width="90">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'" size="small">
              {{ row.role === 'admin' ? '管理员' : '用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="信用分" width="80">
          <template #default="{ row }">
            <span :style="{ color: row.credit_score >= 100 ? '#67c23a' : row.credit_score >= 60 ? '#e6a23c' : '#f56c6c' }">
              {{ row.credit_score }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="资质审核" width="90">
          <template #default="{ row }">
            <el-tag :type="row.verified ? 'success' : 'info'" size="small">
              {{ row.verified ? '已审核' : '未审核' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" min-width="160" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleViewDetail(row)">详情</el-button>
            <template v-if="row.role === 'user'">
              <el-button v-if="!row.verified" type="success" link @click="handleVerify(row, true)">通过审核</el-button>
              <el-button v-else type="warning" link @click="handleVerify(row, false)">撤销审核</el-button>
            </template>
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
    <el-dialog v-model="detailVisible" title="用户详情" width="500px">
      <div v-loading="detailLoading">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="ID">{{ userDetail.id }}</el-descriptions-item>
          <el-descriptions-item label="用户名">{{ userDetail.username || '-' }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{ userDetail.nickname || '-' }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ userDetail.phone || '-' }}</el-descriptions-item>
          <el-descriptions-item label="角色">
            <el-tag :type="userDetail.role === 'admin' ? 'danger' : 'primary'" size="small">
              {{ userDetail.role === 'admin' ? '管理员' : '用户' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="信用分">{{ userDetail.credit_score }}</el-descriptions-item>
          <el-descriptions-item label="资质审核">
            <el-tag :type="userDetail.verified ? 'success' : 'info'" size="small">
              {{ userDetail.verified ? '已审核' : '未审核' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ userDetail.created_at }}</el-descriptions-item>
        </el-descriptions>
      </div>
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
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
