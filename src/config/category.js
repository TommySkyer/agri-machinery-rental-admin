export const machineryCategories = [
  { value: 'harvester', label: '收割机' },
  { value: 'seeder', label: '播种机' },
  { value: 'drone', label: '无人机' },
  { value: 'tractor', label: '拖拉机' },
  { value: 'sprayer', label: '喷雾机' },
  { value: 'transplanter', label: '插秧机' },
]

export const guideCategories = [
  ...machineryCategories,
  { value: 'general', label: '通用' },
]

export function getCategoryLabel(value) {
  const item = machineryCategories.find((c) => c.value === value)
  return item ? item.label : value
}
