# 成绩管理系统设计指南

## 品牌定位

**应用定位**: 教师专用的智能成绩管理工具，支持语音录入、批量管理、数据分析
**设计风格**: 简洁专业、操作高效、数据清晰
**目标用户**: 教师、教务管理人员

## 配色方案

### 主色板
- **主色**: `blue-500` (#3b82f6) - 主要操作按钮、激活状态
- **主色变体**: `blue-600` (#2563eb) - 按钮悬停状态

### 辅助色
- **成功色**: `green-500` (#22c55e) - 导出成功、录入成功
- **警告色**: `yellow-500` (#eab308) - 数据异常提示
- **错误色**: `red-500` (#ef4444) - 删除操作、错误提示

### 中性色
- **主背景**: `gray-50` (#f9fafb) - 页面背景
- **卡片背景**: `white` (#ffffff) - 卡片、输入框背景
- **边框色**: `gray-200` (#e5e7eb) - 分隔线、边框
- **主文本**: `gray-900` (#111827) - 标题、重要信息
- **次要文本**: `gray-500` (#6b7280) - 提示文本、辅助信息
- **禁用文本**: `gray-300` (#d1d5db) - 禁用状态

### Tailwind 类名参考
```tsx
// 主色
className="bg-blue-500 text-white"
className="hover:bg-blue-600"

// 成功色
className="text-green-500"
className="bg-green-50 border-green-200"

// 中性色
className="bg-gray-50"
className="text-gray-900"
className="text-gray-500"
```

## 字体规范

- **H1 (页面标题)**: `text-2xl font-bold text-gray-900`
- **H2 (区块标题)**: `text-xl font-semibold text-gray-900`
- **H3 (小标题)**: `text-lg font-medium text-gray-900`
- **正文**: `text-base text-gray-700`
- **辅助文本**: `text-sm text-gray-500`
- **微文本**: `text-xs text-gray-400`

## 间距系统

### 页面间距
- **页面边距**: `p-4` (16px) - 页面容器内边距
- **区块间距**: `mb-4` (16px) - 区块之间间距
- **列表项间距**: `gap-3` (12px) - 列表项之间间距

### 卡片间距
- **卡片内边距**: `p-4` (16px) - 卡片内容内边距
- **分组间距**: `space-y-4` (16px) - 垂直方向分组间距

### 组件间距
- **按钮间距**: `gap-3` (12px) - 按钮之间间距
- **表单项间距**: `mb-4` (16px) - 表单项之间间距

## 组件使用原则

### 通用组件优先级

CRITICAL: 所有通用 UI 组件必须优先使用 `@/components/ui/*`，禁止用 `View/Text` 手搓。

**按钮组件**
- 主要操作: `Button` (variant="default", size="default")
- 次要操作: `Button` (variant="outline", size="default")
- 危险操作: `Button` (variant="destructive", size="default")

**输入组件**
- 单行输入: `Input` (使用 View 包裹实现样式)
- 多行输入: `Textarea`
- 选择器: `Select`

**卡片组件**
- 信息展示: `Card` + `CardHeader` + `CardContent`
- 操作容器: `Card` + `CardContent` + `CardFooter`

**弹窗组件**
- 确认弹窗: `AlertDialog`
- 信息弹窗: `Dialog`
- 操作抽屉: `Sheet`

**反馈组件**
- 成功提示: `Toast`
- 警告提示: `Alert`
- 加载状态: `Skeleton`

### 页面组件映射

**登录/注册页**
- Logo区域: View + Text (block)
- 登录表单: View (flex-col, space-y-4) + Input + Button
- 微信登录: Button (variant="outline")

**首页**
- 功能入口: Card (flex, items-center) + Button
- 学生信息列表: Card + CardHeader + CardContent (space-y-3)
- 成绩录入区域: Card + ButtonGroup (逐个/批量切换)

**成绩录入页**
- 语音按钮: Button (size="lg", variant="default")
- 文本输入: View 包裹 + Textarea
- 录入结果: Card + CardContent (space-y-3)

**成绩列表页**
- 筛选器: View (flex, gap-3) + Input + Select
- 列表项: Card + CardHeader + CardContent
- 操作按钮: ButtonGroup (编辑/删除)

## 导航结构

### 页面路由
```
pages/login/index      - 登录/注册页
pages/home/index       - 首页
pages/students/index   - 学生信息管理
pages/grade-input/index - 成绩录入
pages/grade-list/index - 成绩列表页
```

### 导航流程
- 登录页 → 首页 (登录成功后跳转)
- 首页 → 学生信息管理 (点击卡片)
- 首页 → 成绩录入 (点击卡片)
- 首页 → 成绩列表 (点击卡片)
- 任意页 → 返回首页 (左上角返回按钮)

## 小程序约束

### 包体积控制
- TabBar 图标: 使用 `src/assets/tabbar/` 本地 PNG (仅 TabBar 图标)
- 其他资源: 全部通过 TOS 对象存储引用
- 禁止: 大图片、视频直接打包到项目中

### 性能优化
- 列表分页: 每页 20 条，使用虚拟滚动
- 图片懒加载: 使用 `Image` 的 `lazyLoad` 属性
- 语音上传: 录音文件立即上传，不缓存本地

### 平台兼容
- 语音识别: 仅小程序端支持 (微信/抖音)，H5 端提供文本输入降级
- 文件上传: 使用 `Network.uploadFile`，跨端兼容
- 平台检测: 使用 `Taro.getEnv()` 直接判断

## 状态展示

### 加载状态
- 页面加载: `Skeleton` 骨架屏
- 按钮加载: 按钮显示 "处理中..." 文本，禁用点击

### 空状态
- 无数据: View 居中显示 Text (gray-500)
- 无学生信息: 显示"暂无学生信息，请先上传Excel"
- 无成绩记录: 显示"暂无成绩记录"

### 错误状态
- 网络错误: `Alert` (variant="destructive")
- 录音失败: `Toast` 提示 "录音失败，请重试"
- 数据验证: `Alert` (variant="destructive") 显示具体错误信息
