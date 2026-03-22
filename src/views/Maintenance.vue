<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getMaintenanceList, addMaintenance, completeMaintenance } from '../api/maintenance'
import { getMachineryList } from '../api/machinery'
import { machineryCategories } from '../config/category'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, status: '' })

const addDialogVisible = ref(false)
const completeDialogVisible = ref(false)
const saving = ref(false)

const addForm = reactive({ category: '', machinery_id: null, content: '' })
const completeForm = reactive({ result: '' })
let completingId = null

const allMachinery = ref([])
const machineryLoading = ref(false)

const filteredMachinery = computed(() => {
  if (!addForm.category) return allMachinery.value.filter(m => m.status === 'available')
  return allMachinery.value.filter(m => m.category === addForm.category && m.status === 'available')
})

const statusMap = {
  planned: { text: '保养中', type: 'warning' },
  completed: { text: '已完成', type: 'success' },
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.status) params.status = query.status
    const res = await getMaintenanceList(params)
    tableData.value = res.list || []
    total.value = res.total || 0
  } catch {}
  loading.value = false
}

async function loadMachinery() {
  machineryLoading.value = true
  try {
    let all = []
    let page = 1
    while (true) {
      const res = await getMachineryList({ page, page_size: 50 })
      const list = res.list || []
      all = all.concat(list)
      if (all.length >= (res.total || 0) || list.length < 50) break
      page++
    }
    allMachinery.value = all
  } catch {}
  machineryLoading.value = false
}

function handleSearch() { query.page = 1; fetchData() }
function handlePageChange(page) { query.page = page; fetchData() }

function onCategoryChange() {
  addForm.machinery_id = null
}

function openAdd() {
  addForm.category = ''
  addForm.machinery_id = null
  addForm.content = ''
  addDialogVisible.value = true
  if (allMachinery.value.length === 0) loadMachinery()
}

async function submitAdd() {
  if (!addForm.machinery_id) { ElMessage.warning('请选择要保养的农机'); return }
  if (!addForm.content) { ElMessage.warning('请填写保养内容'); return }
  saving.value = true
  try {
    const today = new Date().toISOString().slice(0, 10)
    await addMaintenance({
      machinery_id: Number(addForm.machinery_id),
      plan_date: today,
      content: addForm.content,
    })
    ElMessage.success('已开始保养，农机状态已锁定')
    addDialogVisible.value = false
    fetchData()
    loadMachinery()
  } catch {}
  saving.value = false
}

function openComplete(row) {
  completingId = row.id
  completeForm.result = ''
  completeDialogVisible.value = true
}

async function submitComplete() {
  if (!completeForm.result) { ElMessage.warning('请填写保养结果'); return }
  saving.value = true
  try {
    await completeMaintenance(completingId, { result: completeForm.result })
    ElMessage.success('保养完成，农机已恢复可租')
    completeDialogVisible.value = false
    fetchData()
    loadMachinery()
  } catch {}
  saving.value = false
}

function getMachineryName(id) {
  const m = allMachinery.value.find(m => m.id === id)
  return m ? m.name : id
}

onMounted(() => {
  fetchData()
  loadMachinery()
})
</script>

<template>
  <div>
    <el-card>
      <div class="toolbar">
        <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="handleSearch">
          <el-option label="保养中" value="planned" />
          <el-option label="已完成" value="completed" />
        </el-select>
        <el-button type="primary" @click="openAdd">开始保养</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column label="农机" width="180">
          <template #default="{ row }">{{ getMachineryName(row.machinery_id) }}</template>
        </el-table-column>
        <el-table-column prop="content" label="保养内容" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.text || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="result" label="保养结果" min-width="160" show-overflow-tooltip />
        <el-table-column prop="created_at" label="开始时间" width="170">
          <template #default="{ row }">{{ row.created_at ? String(row.created_at).substring(0, 16).replace('T', ' ') : '' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'planned'" type="success" link @click="openComplete(row)">保养完成</el-button>
            <span v-else style="color: #999; font-size: 12px">已完成</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next" :total="total" :page-size="query.page_size" :current-page="query.page" @current-change="handlePageChange" />
      </div>
    </el-card>

    <el-dialog v-model="addDialogVisible" title="开始保养" width="520px">
      <el-form label-width="90px">
        <el-form-item label="农机分类">
          <el-select v-model="addForm.category" placeholder="全部分类" clearable style="width: 100%" @change="onCategoryChange">
            <el-option v-for="c in machineryCategories" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择农机">
          <el-select v-model="addForm.machinery_id" placeholder="请选择要保养的农机" filterable style="width: 100%" :loading="machineryLoading">
            <el-option v-for="m in filteredMachinery" :key="m.id" :label="m.name" :value="m.id">
              <span>{{ m.name }}</span>
              <span style="float: right; color: #999; font-size: 12px">ID: {{ m.id }}</span>
            </el-option>
            <template #empty>
              <span style="padding: 8px 16px; display: block; color: #999">{{ addForm.category ? '该分类下暂无空闲农机' : '暂无空闲农机' }}</span>
            </template>
          </el-select>
        </el-form-item>
        <el-form-item label="保养内容">
          <el-input v-model="addForm.content" type="textarea" :rows="3" placeholder="如：更换机油，检查刀片磨损" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitAdd">确认开始</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="completeDialogVisible" title="保养完成" width="500px">
      <el-form label-width="90px">
        <el-form-item label="保养结果">
          <el-input v-model="completeForm.result" type="textarea" :rows="3" placeholder="如：机油已更换，刀片正常" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="completeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitComplete">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.pagination { margin-top: 16px; display: flex; justify-content: flex-end; }
</style>
