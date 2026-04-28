<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getMachineryList, addMachinery, updateMachinery, deleteMachinery, uploadImage } from '../api/machinery'
import { machineryCategories, getCategoryLabel } from '../config/category'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, category: '', status: '' })

const dialogVisible = ref(false)
const dialogTitle = ref('添加农机')
const formRef = ref(null)
const uploading = ref(false)
const saving = ref(false)

const detailVisible = ref(false)
const detailRow = ref(null)

function handleDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

const defaultForm = {
  name: '',
  category: '',
  model: '',
  power: '',
  suitable_crop: '',
  price_per_day: 0,
  price_per_mu: 0,
  min_rent_days: 1,
  min_rent_area: 0,
  daily_capacity: 0,
  deposit: 0,
  image_url: '',
  description: '',
}
const form = reactive({ ...defaultForm })
let editingId = null

const rules = {
  name: [{ required: true, message: '请输入农机名称', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
}

const statusMap = {
  available: { text: '空闲', type: 'success' },
  rented: { text: '出租中', type: 'warning' },
  maintenance: { text: '维修中', type: 'danger' },
}

function stockSummary(row) {
  return `总${row.total_stock || 0} / 可租${row.available_stock || 0} / 保养${row.maintenance_stock || 0} / 已租${row.rented_stock || 0}`
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.category) params.category = query.category
    if (query.status) params.status = query.status
    const res = await getMachineryList(params)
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

function handleAdd() {
  editingId = null
  dialogTitle.value = '添加农机'
  Object.assign(form, defaultForm)
  dialogVisible.value = true
}

function handleEdit(row) {
  editingId = row.id
  dialogTitle.value = '编辑农机'
  Object.assign(form, {
    name: row.name,
    category: row.category,
    model: row.model,
    power: row.power,
    suitable_crop: row.suitable_crop,
    price_per_day: row.price_per_day,
    price_per_mu: row.price_per_mu,
    min_rent_days: row.min_rent_days || 1,
    min_rent_area: row.min_rent_area || 0,
    daily_capacity: row.daily_capacity || 0,
    deposit: row.deposit || 0,
    image_url: row.image_url,
    description: row.description,
  })
  dialogVisible.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除农机「${row.name}」？`, '提示', { type: 'warning' })
    await deleteMachinery(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch {}
}

async function handleUpload(file) {
  uploading.value = true
  try {
    const res = await uploadImage(file.file)
    form.image_url = res.image_url
    ElMessage.success('上传成功')
  } catch {}
  uploading.value = false
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    if (editingId) {
      await updateMachinery(editingId, { ...form })
      ElMessage.success('编辑成功')
    } else {
      await addMachinery({ ...form })
      ElMessage.success('添加成功')
    }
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
        <div class="toolbar-left">
          <el-select v-model="query.category" placeholder="全部分类" clearable style="width: 140px" @change="handleSearch">
            <el-option v-for="c in machineryCategories" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
          <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="handleSearch">
            <el-option label="空闲" value="available" />
            <el-option label="出租中" value="rented" />
            <el-option label="维修中" value="maintenance" />
          </el-select>
        </div>
        <el-button type="primary" @click="handleAdd">添加农机</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%" :default-sort="{ prop: 'id', order: 'ascending' }">
        <el-table-column prop="id" label="ID" width="70" sortable />
        <el-table-column label="图片" width="80">
          <template #default="{ row }">
            <el-image v-if="row.image_url" :src="row.image_url" style="width: 50px; height: 50px" fit="cover" :preview-src-list="[row.image_url]" :z-index="9999" preview-teleported />
            <span v-else style="color: #ccc">无图</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" min-width="160" show-overflow-tooltip />
        <el-table-column label="分类" width="90">
          <template #default="{ row }">{{ getCategoryLabel(row.category) }}</template>
        </el-table-column>
        <el-table-column label="日租/亩租" width="120">
          <template #default="{ row }">¥{{ row.price_per_day }} / ¥{{ row.price_per_mu }}</template>
        </el-table-column>
        <el-table-column label="押金" width="80">
          <template #default="{ row }">¥{{ row.deposit || 0 }}</template>
        </el-table-column>
        <el-table-column label="库存" min-width="180">
          <template #default="{ row }">{{ stockSummary(row) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type">{{ statusMap[row.status]?.text || row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="handleDetail(row)">详情</el-button>
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="800px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="如：久保田688收割机" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" style="width: 100%">
            <el-option v-for="c in machineryCategories" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="型号">
          <el-input v-model="form.model" placeholder="如：PRO688Q" />
        </el-form-item>
        <el-form-item label="功率">
          <el-input v-model="form.power" placeholder="如：120马力" />
        </el-form-item>
        <el-form-item label="适用作物">
          <el-input v-model="form.suitable_crop" placeholder="如：水稻,小麦" />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="日租金(元)">
              <el-input-number v-model="form.price_per_day" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="亩租金(元)">
              <el-input-number v-model="form.price_per_mu" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="起租天数">
              <el-input-number v-model="form.min_rent_days" :min="1" :max="365" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="起租面积(亩)">
              <el-input-number v-model="form.min_rent_area" :min="0" :precision="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="产能(亩/天)">
              <el-input-number v-model="form.daily_capacity" :min="0" :precision="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="押金(元)">
              <el-input-number v-model="form.deposit" :min="0" :precision="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="图片">
          <div class="upload-area">
            <el-upload
              :auto-upload="true"
              :show-file-list="false"
              :http-request="handleUpload"
              accept="image/*"
            >
              <el-button :loading="uploading">{{ uploading ? '上传中...' : '选择图片' }}</el-button>
            </el-upload>
            <el-image v-if="form.image_url" :src="form.image_url" style="width: 80px; height: 80px; margin-left: 12px" fit="cover" />
          </div>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="农机详细描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="农机详情" width="700px">
      <template v-if="detailRow">
        <div class="detail-header">
          <el-image v-if="detailRow.image_url" :src="detailRow.image_url" style="width: 120px; height: 120px; border-radius: 8px" fit="cover" :preview-src-list="[detailRow.image_url]" :z-index="9999" preview-teleported />
          <div class="detail-title">
            <h3>{{ detailRow.name }}</h3>
            <el-tag :type="statusMap[detailRow.status]?.type" size="small">{{ statusMap[detailRow.status]?.text || detailRow.status }}</el-tag>
          </div>
        </div>
        <el-descriptions :column="2" border class="detail-desc">
          <el-descriptions-item label="ID">{{ detailRow.id }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ getCategoryLabel(detailRow.category) }}</el-descriptions-item>
          <el-descriptions-item label="型号">{{ detailRow.model || '-' }}</el-descriptions-item>
          <el-descriptions-item label="功率">{{ detailRow.power || '-' }}</el-descriptions-item>
          <el-descriptions-item label="适用作物">{{ detailRow.suitable_crop || '-' }}</el-descriptions-item>
          <el-descriptions-item label="日租金">¥{{ detailRow.price_per_day }}</el-descriptions-item>
          <el-descriptions-item label="亩租金">¥{{ detailRow.price_per_mu }}</el-descriptions-item>
          <el-descriptions-item label="押金">¥{{ detailRow.deposit || 0 }}</el-descriptions-item>
          <el-descriptions-item label="总库存">{{ detailRow.total_stock || 0 }} 台</el-descriptions-item>
          <el-descriptions-item label="可租库存">{{ detailRow.available_stock || 0 }} 台</el-descriptions-item>
          <el-descriptions-item label="保养占用">{{ detailRow.maintenance_stock || 0 }} 台</el-descriptions-item>
          <el-descriptions-item label="已租库存">{{ detailRow.rented_stock || 0 }} 台</el-descriptions-item>
          <el-descriptions-item label="起租天数">{{ detailRow.min_rent_days || 1 }} 天</el-descriptions-item>
          <el-descriptions-item label="起租面积">{{ detailRow.min_rent_area || 0 }} 亩</el-descriptions-item>
          <el-descriptions-item label="日作业能力">{{ detailRow.daily_capacity || 0 }} 亩/天</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detailRow.created_at?.slice(0, 10) }}</el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ detailRow.description || '-' }}</el-descriptions-item>
        </el-descriptions>
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="detailVisible = false; handleEdit(detailRow)">编辑</el-button>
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
  gap: 12px;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.upload-area {
  display: flex;
  align-items: center;
}
.detail-header {
  display: flex;
  gap: 20px;
  align-items: center;
  margin-bottom: 20px;
}
.detail-title h3 {
  margin: 0 0 8px 0;
}
.detail-desc {
  margin-bottom: 8px;
}
</style>
