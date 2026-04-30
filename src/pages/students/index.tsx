import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Tabs, TabsTrigger } from '@/components/ui/tabs'
import Taro from '@tarojs/taro'
import { Network } from '@/network'
import { Upload, Download, Users, Plus, Trash2, Pencil } from 'lucide-react-taro'

interface Student {
  id: string
  name: string
  student_no: string
  class_id?: string
  classes?: { name: string }
}

interface Class {
  id: string
  name: string
  description?: string
  student_count: number
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('students')
  const [filterClassId, setFilterClassId] = useState('') // 筛选班级的ID

  // 手动录入弹窗
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', student_no: '', class_id: '' })

  // 编辑学生弹窗
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [editForm, setEditForm] = useState({ name: '', student_no: '', class_id: '' })

  // 班级管理弹窗
  const [showClassDialog, setShowClassDialog] = useState(false)
  const [classForm, setClassForm] = useState({ name: '', description: '' })

  useEffect(() => {
    fetchStudents()
    fetchClasses()
  }, [])

  // 监听班级筛选变化
  useEffect(() => {
    if (activeTab === 'students') {
      fetchStudents()
    }
  }, [filterClassId])

  const fetchStudents = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const params: any = {}
      if (filterClassId) {
        params.class_id = filterClassId
      }
      const res = await Network.request({
        url: '/api/students',
        header: { Authorization: `Bearer ${token}` },
        data: params
      })
      if (res.data.code === 200) {
        setStudents(res.data.data || [])
      }
    } catch (error) {
      console.error('获取学生列表失败', error)
    }
  }

  const fetchClasses = async () => {
    try {
      const token = Taro.getStorageSync('token')
      const res = await Network.request({
        url: '/api/classes',
        header: { Authorization: `Bearer ${token}` }
      })
      if (res.data.code === 200) {
        setClasses(res.data.data || [])
      }
    } catch (error) {
      console.error('获取班级列表失败', error)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      Taro.showLoading({ title: '下载中...' })
      const token = Taro.getStorageSync('token')
      const res = await Network.requestExtended({
        url: '/api/students/template',
        method: 'GET',
        header: { Authorization: `Bearer ${token}` },
        responseType: 'arraybuffer'
      })

      const fs = Taro.getFileSystemManager()
      const tempFilePath = `${Taro.env.USER_DATA_PATH}/student_template.xlsx`
      const uint8Array = new Uint8Array(res.data as ArrayBuffer)
      let binary = ''
      for (let i = 0; i < uint8Array.length; i++) {
        binary += String.fromCharCode(uint8Array[i])
      }
      fs.writeFile({
        filePath: tempFilePath,
        data: binary,
        encoding: 'binary',
        success: () => {
          Taro.hideLoading()
          Taro.openDocument({
            filePath: tempFilePath,
            fileType: 'xlsx',
            success: () => {
              Taro.showToast({ title: '模板打开成功', icon: 'success' })
            },
            fail: () => {
              Taro.showToast({ title: '打开失败', icon: 'none' })
            }
          })
        },
        fail: () => {
          Taro.hideLoading()
          Taro.showToast({ title: '保存失败', icon: 'none' })
        }
      })
    } catch (error) {
      console.error('下载模板失败', error)
      Taro.hideLoading()
      Taro.showToast({ title: '下载失败，请重试', icon: 'none' })
    }
  }

  // 导入学生弹窗
  const [showImportDialog, setShowImportDialog] = useState(false)
  const [importClassId, setImportClassId] = useState('')

  const handleUploadExcel = async () => {
    if (!importClassId) {
      Taro.showToast({ title: '请先选择班级', icon: 'none' })
      return
    }

    try {
      const res = await Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['xlsx', 'xls']
      })

      const tempFilePath = res.tempFiles[0].path
      setLoading(true)

      // 读取文件内容
      const fs = Taro.getFileSystemManager()
      const fileContent = fs.readFileSync(tempFilePath, 'base64')

      const token = Taro.getStorageSync('token')
      const result = await Network.request({
        url: '/api/students/upload',
        method: 'POST',
        header: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        data: {
          file: fileContent,
          class_id: importClassId
        }
      })

      if (result.data.code === 200) {
        Taro.showToast({ title: `成功导入 ${result.data.data?.count || 0} 名学生`, icon: 'success' })
        setShowImportDialog(false)
        setImportClassId('')
        fetchStudents()
        fetchClasses()
      } else {
        Taro.showToast({ title: result.data.msg || '上传失败', icon: 'none' })
      }
    } catch (error) {
      console.error('上传失败', error)
      Taro.showToast({ title: '上传失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleAddStudent = async () => {
    if (!addForm.name.trim() || !addForm.student_no.trim()) {
      Taro.showToast({ title: '请填写姓名和学号', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const token = Taro.getStorageSync('token')
      const result = await Network.request({
        url: '/api/students',
        method: 'POST',
        header: { Authorization: `Bearer ${token}` },
        data: addForm
      })

      if (result.data.code === 200) {
        Taro.showToast({ title: '添加成功', icon: 'success' })
        setShowAddDialog(false)
        setAddForm({ name: '', student_no: '', class_id: '' })
        fetchStudents()
        fetchClasses()
      } else {
        Taro.showToast({ title: result.data.msg || '添加失败', icon: 'none' })
      }
    } catch (error) {
      console.error('添加失败', error)
      Taro.showToast({ title: '添加失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStudent = async () => {
    if (!editingStudent || !editForm.name.trim() || !editForm.student_no.trim()) {
      Taro.showToast({ title: '请填写姓名和学号', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const token = Taro.getStorageSync('token')
      const result = await Network.request({
        url: `/api/students/${editingStudent.id}`,
        method: 'PUT',
        header: { Authorization: `Bearer ${token}` },
        data: editForm
      })

      if (result.data.code === 200) {
        Taro.showToast({ title: '更新成功', icon: 'success' })
        setEditingStudent(null)
        setEditForm({ name: '', student_no: '', class_id: '' })
        fetchStudents()
        fetchClasses()
      } else {
        Taro.showToast({ title: result.data.msg || '更新失败', icon: 'none' })
      }
    } catch (error) {
      console.error('更新失败', error)
      Taro.showToast({ title: '更新失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteStudent = async (student: Student) => {
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除学生 "${student.name}" 吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const token = Taro.getStorageSync('token')
            const result = await Network.request({
              url: `/api/students/${student.id}`,
              method: 'DELETE',
              header: { Authorization: `Bearer ${token}` }
            })
            if (result.data.code === 200) {
              Taro.showToast({ title: '删除成功', icon: 'success' })
              fetchStudents()
              fetchClasses()
            } else {
              Taro.showToast({ title: result.data.msg || '删除失败', icon: 'none' })
            }
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  const handleAddClass = async () => {
    if (!classForm.name.trim()) {
      Taro.showToast({ title: '请填写班级名称', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const token = Taro.getStorageSync('token')
      const result = await Network.request({
        url: '/api/classes',
        method: 'POST',
        header: { Authorization: `Bearer ${token}` },
        data: classForm
      })

      if (result.data.code === 200) {
        Taro.showToast({ title: '创建成功', icon: 'success' })
        setShowClassDialog(false)
        setClassForm({ name: '', description: '' })
        fetchClasses()
      } else {
        Taro.showToast({ title: result.data.msg || '创建失败', icon: 'none' })
      }
    } catch (error) {
      console.error('创建失败', error)
      Taro.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteClass = async (cls: Class) => {
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除班级 "${cls.name}" 吗？该班级的学生将变为未分班状态。`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const token = Taro.getStorageSync('token')
            const result = await Network.request({
              url: `/api/classes/${cls.id}`,
              method: 'DELETE',
              header: { Authorization: `Bearer ${token}` }
            })
            if (result.data.code === 200) {
              Taro.showToast({ title: '删除成功', icon: 'success' })
              fetchClasses()
              fetchStudents()
            } else {
              Taro.showToast({ title: result.data.msg || '删除失败', icon: 'none' })
            }
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  const openEditStudent = (student: Student) => {
    setEditingStudent(student)
    setEditForm({
      name: student.name,
      student_no: student.student_no,
      class_id: student.class_id || ''
    })
  }

  const getClassName = (classId?: string) => {
    if (!classId) return '未分班'
    const cls = classes.find(c => c.id === classId)
    return cls?.name || '未知班级'
  }

  const renderStudentsTab = () => (
    <>
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="text-lg">导入学生</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <View className="bg-blue-50 rounded-lg p-4 mb-4">
            <Text className="block text-sm font-medium text-gray-700 mb-2">
              Excel 文件格式要求
            </Text>
            <Text className="block text-xs text-gray-600 mb-2">
              文件必须包含以下两列：
            </Text>
            <Text className="block text-xs text-gray-500 mb-1">
              - 第一列：姓名
            </Text>
            <Text className="block text-xs text-gray-500">
              - 第二列：学号
            </Text>
          </View>

          <View className="flex flex-col gap-2">
            <View className="flex gap-2">
              <Button
                className="flex-1 bg-gray-500"
                onClick={handleDownloadTemplate}
              >
                <Download size={18} color="#ffffff" className="mr-2" />
                下载模板
              </Button>
              <Button
                className="flex-1 bg-blue-500"
                onClick={() => {
                  if (classes.length === 0) {
                    Taro.showToast({ title: '请先创建班级', icon: 'none' })
                    return
                  }
                  setShowImportDialog(true)
                }}
                disabled={loading}
              >
                <Upload size={18} color="#ffffff" className="mr-2" />
                导入名单
              </Button>
            </View>
            <Button
              className="w-full bg-green-500"
              onClick={() => setShowAddDialog(true)}
            >
              <Plus size={18} color="#ffffff" className="mr-2" />
              手动录入学生
            </Button>
          </View>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <View className="flex items-center justify-between mb-2">
            <CardTitle className="text-lg flex items-center">
              <Users size={20} color="#1890ff" className="mr-2" />
              学生列表 ({students.length})
            </CardTitle>
          </View>
          {/* 班级筛选 */}
          <View className="w-full">
            <Select value={filterClassId} onValueChange={setFilterClassId}>
              <SelectTrigger className="w-full">
                <View className="flex items-center">
                  <Text className="text-sm text-gray-600">
                    {filterClassId 
                      ? classes.find(c => c.id === filterClassId)?.name || '全部班级'
                      : '全部班级'}
                  </Text>
                </View>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">全部班级</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name} ({cls.student_count}人)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </View>
        </CardHeader>
        <CardContent>
          {students.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                暂无学生信息{'\n'}请先添加学生
              </Text>
            </View>
          ) : (
            <View className="space-y-2">
              {students.map((student) => (
                <View
                  key={student.id}
                  className="bg-gray-50 rounded-lg p-3 flex justify-between items-center"
                >
                  <View className="flex-1">
                    <Text className="block text-sm font-medium text-gray-900">
                      {student.name}
                    </Text>
                    <Text className="block text-xs text-gray-500">
                      学号：{student.student_no} | 班级：{getClassName(student.class_id)}
                    </Text>
                  </View>
                  <View className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditStudent(student)}
                    >
                      <Pencil size={16} color="#666" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteStudent(student)}
                    >
                      <Trash2 size={16} color="#ff4444" />
                    </Button>
                  </View>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </>
  )

  const renderClassesTab = () => (
    <>
      <Card className="mb-4">
        <CardContent className="p-4">
          <Button
            className="w-full bg-blue-500"
            onClick={() => {
              setClassForm({ name: '', description: '' })
              setShowClassDialog(true)
            }}
          >
            <Plus size={18} color="#ffffff" className="mr-2" />
            新建班级
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">班级列表 ({classes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-12">
              <Text className="block text-gray-500 text-center">
                暂无班级{'\n'}点击上方按钮创建班级
              </Text>
            </View>
          ) : (
            <View className="space-y-2">
              {classes.map((cls) => (
                <View
                  key={cls.id}
                  className="bg-gray-50 rounded-lg p-3 flex justify-between items-center"
                >
                  <View>
                    <Text className="block text-sm font-medium text-gray-900">
                      {cls.name}
                    </Text>
                    <Text className="block text-xs text-gray-500">
                      {cls.student_count} 名学生
                      {cls.description && ` | ${cls.description}`}
                    </Text>
                  </View>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteClass(cls)}
                  >
                    <Trash2 size={16} color="#ff4444" />
                  </Button>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </>
  )

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="mb-4"
      >
        <TabsTrigger value="students" className="flex-1">
          <Users size={16} color="#1890ff" className="mr-1" />
          学生管理
        </TabsTrigger>
        <TabsTrigger value="classes" className="flex-1">
          <Text className="mr-1">🏫</Text>
          班级管理
        </TabsTrigger>
      </Tabs>

      {activeTab === 'students' && renderStudentsTab()}
      {activeTab === 'classes' && renderClassesTab()}

      {/* 手动录入弹窗 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>手动录入学生</DialogTitle>
          </DialogHeader>
          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">姓名 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="请输入学生姓名"
                  value={addForm.name}
                  onInput={(e) => setAddForm({ ...addForm, name: e.detail.value })}
                />
              </View>
            </View>
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">学号 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="请输入学号"
                  value={addForm.student_no}
                  onInput={(e) => setAddForm({ ...addForm, student_no: e.detail.value })}
                />
              </View>
            </View>
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">班级</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <View className="flex flex-wrap gap-2">
                  <View
                    className={`px-3 py-1 rounded-full text-sm cursor-pointer ${!addForm.class_id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
                    onClick={() => setAddForm({ ...addForm, class_id: '' })}
                  >
                    未分班
                  </View>
                  {classes.map((cls) => (
                    <View
                      key={cls.id}
                      className={`px-3 py-1 rounded-full text-sm cursor-pointer ${addForm.class_id === cls.id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
                      onClick={() => setAddForm({ ...addForm, class_id: cls.id })}
                    >
                      {cls.name}
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>取消</Button>
            <Button onClick={handleAddStudent} disabled={loading}>
              确认添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑学生弹窗 */}
      <Dialog open={!!editingStudent} onOpenChange={(open) => !open && setEditingStudent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑学生</DialogTitle>
          </DialogHeader>
          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">姓名 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="请输入学生姓名"
                  value={editForm.name}
                  onInput={(e) => setEditForm({ ...editForm, name: e.detail.value })}
                />
              </View>
            </View>
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">学号 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="请输入学号"
                  value={editForm.student_no}
                  onInput={(e) => setEditForm({ ...editForm, student_no: e.detail.value })}
                />
              </View>
            </View>
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">班级</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <View className="flex flex-wrap gap-2">
                  <View
                    className={`px-3 py-1 rounded-full text-sm cursor-pointer ${!editForm.class_id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
                    onClick={() => setEditForm({ ...editForm, class_id: '' })}
                  >
                    未分班
                  </View>
                  {classes.map((cls) => (
                    <View
                      key={cls.id}
                      className={`px-3 py-1 rounded-full text-sm cursor-pointer ${editForm.class_id === cls.id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
                      onClick={() => setEditForm({ ...editForm, class_id: cls.id })}
                    >
                      {cls.name}
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingStudent(null)}>取消</Button>
            <Button onClick={handleUpdateStudent} disabled={loading}>
              保存修改
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建班级弹窗 */}
      <Dialog open={showClassDialog} onOpenChange={setShowClassDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建班级</DialogTitle>
          </DialogHeader>
          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">班级名称 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="如：一年级一班"
                  value={classForm.name}
                  onInput={(e) => setClassForm({ ...classForm, name: e.detail.value })}
                />
              </View>
            </View>
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">备注</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="w-full bg-transparent"
                  placeholder="可选"
                  value={classForm.description}
                  onInput={(e) => setClassForm({ ...classForm, description: e.detail.value })}
                />
              </View>
            </View>
          </View>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClassDialog(false)}>取消</Button>
            <Button onClick={handleAddClass} disabled={loading}>
              确认创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 导入学生弹窗 */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>导入学生名单</DialogTitle>
          </DialogHeader>
          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-medium text-gray-700 mb-1">选择班级 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <View className="flex flex-wrap gap-2">
                  {classes.map((cls) => (
                    <View
                      key={cls.id}
                      className={`px-3 py-1 rounded-full text-sm cursor-pointer ${importClassId === cls.id ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
                      onClick={() => setImportClassId(cls.id)}
                    >
                      {cls.name}
                    </View>
                  ))}
                </View>
              </View>
            </View>
            <View className="bg-blue-50 rounded-lg p-3">
              <Text className="block text-sm text-blue-700">
                提示：{'\n'}
                1. 请先下载模板，按格式填写学生信息{'\n'}
                2. Excel 文件需包含「姓名」和「学号」两列{'\n'}
                3. 导入的学生将自动关联到所选班级
              </Text>
            </View>
          </View>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowImportDialog(false)
                setImportClassId('')
              }}
            >
              取消
            </Button>
            <Button onClick={handleUploadExcel} disabled={loading || !importClassId}>
              {loading ? '处理中...' : '选择文件导入'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
