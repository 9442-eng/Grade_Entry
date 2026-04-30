export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '成绩管理' })
  : { navigationBarTitleText: '成绩管理' }
