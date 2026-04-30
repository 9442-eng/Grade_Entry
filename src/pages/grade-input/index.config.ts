export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '成绩录入' })
  : { navigationBarTitleText: '成绩录入' }
