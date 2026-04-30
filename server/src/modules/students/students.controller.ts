import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseInterceptors, UploadedFile, HttpCode, Headers, Res } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Response } from 'express'
import { StudentsService } from './students.service'
import { AuthService } from '../auth/auth.service'

@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly authService: AuthService
  ) {}

  private async getUserId(authHeader: string): Promise<string> {
    const token = authHeader?.replace('Bearer ', '')
    const payload = await this.authService.verifyToken(token)
    return payload.userId
  }

  @Post('upload')
  @HttpCode(200)
  async upload(@Body() body: { file: string; class_id?: string }, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)

      // 解析 base64 文件数据
      const fileBuffer = Buffer.from(body.file, 'base64')

      const xlsx = require('xlsx')
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const jsonData = xlsx.utils.sheet_to_json(sheet)

      const students = jsonData.map((row: any) => ({
        name: row['姓名'] || row['name'],
        student_no: String(row['学号'] || row['student_no']),
        class_id: body.class_id || null
      })).filter(s => s.name && s.student_no)

      const result = await this.studentsService.uploadStudents(userId, students)
      return { code: 200, msg: 'success', data: result }
    } catch (error) {
      return { code: 400, msg: error.message || '上传失败', data: null }
    }
  }

  @Get()
  @HttpCode(200)
  async getAll(@Headers('authorization') authHeader: string, @Query('class_id') classId?: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const students = await this.studentsService.getStudents(userId, classId)
      return { code: 200, msg: 'success', data: students }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  // 获取班级学生姓名列表，用于语音识别匹配
  @Get('class/:classId/names')
  @HttpCode(200)
  async getClassStudentNames(@Param('classId') classId: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const students = await this.studentsService.getStudents(userId, classId)
      // 只返回姓名和学号列表
      const names = students.map(s => s.name)
      const studentNos = students.map(s => s.student_no)
      return { 
        code: 200, 
        msg: 'success', 
        data: { 
          students: students.map(s => ({ id: s.id, name: s.name, student_no: s.student_no })),
          names,
          studentNos 
        } 
      }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Post()
  @HttpCode(200)
  async create(@Body() body: { name: string; student_no: string; class_id?: string }, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const student = await this.studentsService.createStudent(userId, body.name, body.student_no, body.class_id)
      return { code: 200, msg: 'success', data: student }
    } catch (error) {
      return { code: 400, msg: error.message || '创建失败', data: null }
    }
  }

  @Put(':id')
  @HttpCode(200)
  async update(@Param('id') id: string, @Body() body: { name: string; student_no: string; class_id?: string }, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const student = await this.studentsService.updateStudent(userId, id, body.name, body.student_no, body.class_id)
      return { code: 200, msg: 'success', data: student }
    } catch (error) {
      return { code: 400, msg: error.message || '更新失败', data: null }
    }
  }

  @Delete(':id')
  @HttpCode(200)
  async delete(@Param('id') id: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      await this.studentsService.deleteStudent(userId, id)
      return { code: 200, msg: 'success', data: null }
    } catch (error) {
      return { code: 400, msg: error.message || '删除失败', data: null }
    }
  }

  @Get('template')
  @HttpCode(200)
  async downloadTemplate(@Body() body: { class_id?: string }, @Res() res: Response) {
    try {
      const { utils, write } = require('xlsx')

      // 创建模板数据
      const templateData = [
        {
          '姓名': '张三',
          '学号': '001'
        },
        {
          '姓名': '李四',
          '学号': '002'
        },
        {
          '姓名': '王五',
          '学号': '003'
        }
      ]

      // 创建工作簿
      const worksheet = utils.json_to_sheet(templateData)
      const workbook = utils.book_new()
      utils.book_append_sheet(workbook, worksheet, '学生名单')

      // 写入 buffer
      const buffer = write(workbook, { type: 'buffer', bookType: 'xlsx' })

      // 设置响应头
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename=student_template.xlsx')

      // 发送文件
      res.send(buffer)
    } catch (error) {
      console.error('生成模板失败', error)
      res.status(500).json({ code: 500, msg: '生成模板失败' })
    }
  }
}
