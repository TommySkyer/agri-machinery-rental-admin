<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login, register } from '../api/auth'
import { setToken } from '../utils/auth'

const router = useRouter()
const loading = ref(false)
const formRef = ref(null)
const isRegister = ref(false)

const form = reactive({
  username: '',
  password: '',
  phone: '',
})

const loginRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const registerRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6位', trigger: 'blur' },
  ],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
}

function toggleMode() {
  isRegister.value = !isRegister.value
  form.username = ''
  form.password = ''
  form.phone = ''
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    if (isRegister.value) {
      await register({
        username: form.username,
        password: form.password,
        phone: form.phone,
        role: 'admin',
      })
      ElMessage.success('注册成功，请登录')
      isRegister.value = false
      form.password = ''
    } else {
      const res = await login({ username: form.username, password: form.password })
      setToken(res.token)
      ElMessage.success('登录成功')
      router.push('/dashboard')
    }
  } catch {
    // error handled by interceptor
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <h2 class="login-title">新农农机租赁</h2>
      <p class="login-subtitle">{{ isRegister ? '管理员注册' : '管理后台' }}</p>

      <el-form
        ref="formRef"
        :model="form"
        :rules="isRegister ? registerRules : loginRules"
        size="large"
        @keyup.enter="handleSubmit"
      >
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="管理员账号" prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="密码" prefix-icon="Lock" show-password />
        </el-form-item>
        <el-form-item v-if="isRegister" prop="phone">
          <el-input v-model="form.phone" placeholder="手机号" prefix-icon="Phone" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" style="width: 100%" @click="handleSubmit">
            {{ isRegister ? '注 册' : '登 录' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="toggle-mode">
        <span v-if="!isRegister">
          还没有管理员账号？
          <el-link type="primary" @click="toggleMode">去注册</el-link>
        </span>
        <span v-else>
          已有账号？
          <el-link type="primary" @click="toggleMode">去登录</el-link>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  width: 400px;
  padding: 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.login-title {
  text-align: center;
  font-size: 24px;
  color: #333;
  margin-bottom: 4px;
}

.login-subtitle {
  text-align: center;
  font-size: 14px;
  color: #999;
  margin-bottom: 30px;
}

.toggle-mode {
  text-align: center;
  font-size: 13px;
  color: #999;
  margin-top: 8px;
}
</style>
