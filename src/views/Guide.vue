<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getGuideList, addGuide, updateGuide, deleteGuide } from '../api/guide'
import { uploadImage } from '../api/machinery'
import { guideCategories, getCategoryLabel } from '../config/category'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, category: '' })

const dialogVisible = ref(false)
const dialogTitle = ref('新增保养指南')
const saving = ref(false)
const uploading = ref(false)

const defaultForm = { title: '', category: 'general', content: '', cover_image: '' }
const form = reactive({ ...defaultForm })
let editingId = null

const viewDialogVisible = ref(false)
const viewRow = ref(null)

function handleView(row) {
  viewRow.value = row
  viewDialogVisible.value = true
}

async function fetchData() {
  loading.value = true
  try {
    const params = { page: query.page, page_size: query.page_size }
    if (query.category) params.category = query.category
    const res = await getGuideList(params)
    tableData.value = res.list || []
    total.value = res.total || 0
  } catch {}
  loading.value = false
}

function handleSearch() { query.page = 1; fetchData() }
function handlePageChange(page) { query.page = page; fetchData() }

function handleAdd() {
  editingId = null
  dialogTitle.value = '新增保养指南'
  Object.assign(form, defaultForm)
  dialogVisible.value = true
}

function handleEdit(row) {
  editingId = row.id
  dialogTitle.value = '编辑保养指南'
  Object.assign(form, { title: row.title, category: row.category, content: row.content, cover_image: row.cover_image })
  dialogVisible.value = true
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」？`, '提示', { type: 'warning' })
    await deleteGuide(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch {}
}

async function handleUpload(file) {
  uploading.value = true
  try {
    const res = await uploadImage(file.file)
    form.cover_image = res.image_url
    ElMessage.success('上传成功')
  } catch {}
  uploading.value = false
}

async function handleSubmit() {
  if (!form.title) { ElMessage.warning('请输入标题'); return }
  saving.value = true
  try {
    if (editingId) {
      await updateGuide(editingId, { ...form })
      ElMessage.success('编辑成功')
    } else {
      await addGuide({ ...form })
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
        <el-select v-model="query.category" placeholder="全部分类" clearable style="width: 140px" @change="handleSearch">
          <el-option v-for="c in guideCategories" :key="c.value" :label="c.label" :value="c.value" />
        </el-select>
        <el-button type="primary" @click="handleAdd">新增指南</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" stripe style="width: 100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column label="封面" width="80">
          <template #default="{ row }">
            <el-image v-if="row.cover_image" :src="row.cover_image" style="width: 50px; height: 50px" fit="cover" />
            <span v-else style="color: #ccc">无</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="200" />
        <el-table-column label="分类" width="90">
          <template #default="{ row }">{{ getCategoryLabel(row.category) }}</template>
        </el-table-column>
        <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="info" link @click="handleView(row)">查看</el-button>
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination background layout="total, prev, pager, next" :total="total" :page-size="query.page_size" :current-page="query.page" @current-change="handlePageChange" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="保养指南标题" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" style="width: 100%">
            <el-option v-for="c in guideCategories" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="封面">
          <div style="display: flex; align-items: center">
            <el-upload :auto-upload="true" :show-file-list="false" :http-request="handleUpload" accept="image/*">
              <el-button :loading="uploading">{{ uploading ? '上传中...' : '选择图片' }}</el-button>
            </el-upload>
            <el-image v-if="form.cover_image" :src="form.cover_image" style="width: 60px; height: 60px; margin-left: 12px" fit="cover" />
          </div>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="6" placeholder="保养指南内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="viewDialogVisible" title="查看指南" width="650px">
      <div v-if="viewRow" class="guide-view">
        <el-image v-if="viewRow.cover_image" :src="viewRow.cover_image" style="width: 100%; max-height: 300px; border-radius: 8px; margin-bottom: 16px" fit="cover" />
        <h3 style="margin: 0 0 8px">{{ viewRow.title }}</h3>
        <el-tag size="small" style="margin-bottom: 16px">{{ getCategoryLabel(viewRow.category) }}</el-tag>
        <div style="white-space: pre-wrap; line-height: 1.8; font-size: 14px; color: #333">{{ viewRow.content }}</div>
      </div>
      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.pagination { margin-top: 16px; display: flex; justify-content: flex-end; }
</style>
