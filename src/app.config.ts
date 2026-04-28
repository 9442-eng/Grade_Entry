// @ts-ignore
import { defineAppConfig } from '@tarojs/taro'

export default (defineAppConfig as any)({
  pages: [
    'pages/login/index',
    'pages/home/index',
    'pages/students/index',
    'pages/grade-input/index',
    'pages/grade-list/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '成绩管理系统',
    navigationBarTextStyle: 'black'
  }
})
