const axios = require('axios')

const BASE = 'http://localhost:8080'

async function getToken() {
  const res = await axios.post(`${BASE}/api/public/login`, {
    username: 'admin',
    password: '123456'
  })
  return res.data.token
}

const categoryDefaults = {
  harvester: {
    min_rent_days: 3,
    min_rent_area: 20,
    daily_capacity: 80,
    deposit: 5000,
  },
  seeder: {
    min_rent_days: 2,
    min_rent_area: 15,
    daily_capacity: 60,
    deposit: 3000,
  },
  drone: {
    min_rent_days: 1,
    min_rent_area: 10,
    daily_capacity: 200,
    deposit: 8000,
  },
  tractor: {
    min_rent_days: 3,
    min_rent_area: 30,
    daily_capacity: 50,
    deposit: 5000,
  },
  sprayer: {
    min_rent_days: 1,
    min_rent_area: 10,
    daily_capacity: 100,
    deposit: 2000,
  },
  transplanter: {
    min_rent_days: 2,
    min_rent_area: 15,
    daily_capacity: 40,
    deposit: 4000,
  },
}

async function main() {
  console.log('正在登录获取 token...')
  let token
  try {
    token = await getToken()
  } catch (e) {
    console.error('登录失败:', e.response?.data || e.message)
    process.exit(1)
  }
  console.log('登录成功')

  const headers = { Authorization: `Bearer ${token}` }

  // 分页获取所有农机
  let allMachines = []
  let page = 1
  while (true) {
    const res = await axios.get(`${BASE}/api/public/machinery/list`, {
      params: { page, page_size: 50 }
    })
    const list = res.data.list || []
    allMachines = allMachines.concat(list)
    if (list.length < 50) break
    page++
  }
  console.log(`共 ${allMachines.length} 台农机`)

  let success = 0
  for (const m of allMachines) {
    const defaults = categoryDefaults[m.category] || {
      min_rent_days: 2, min_rent_area: 10, daily_capacity: 50, deposit: 3000,
    }

    const updateData = {
      min_rent_days: defaults.min_rent_days,
      min_rent_area: defaults.min_rent_area,
      daily_capacity: defaults.daily_capacity,
      deposit: defaults.deposit,
    }

    try {
      await axios.put(`${BASE}/api/admin/machinery/${m.id}`, updateData, { headers })
      console.log(`[OK] #${m.id} ${m.name} (${m.category}) - ${updateData.min_rent_days}天起, ${updateData.min_rent_area}亩起, ${updateData.daily_capacity}亩/天, 押金¥${updateData.deposit}`)
      success++
    } catch (e) {
      console.error(`[FAIL] #${m.id} ${m.name}: ${e.response?.data?.error || e.message}`)
    }
  }

  console.log(`\n完成！成功 ${success}/${allMachines.length} 台`)
}

main()
