import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, Headers } from '@nestjs/common'
import { ClassesService } from './classes.service'
import { AuthService } from '../auth/auth.service'

@Controller('classes')
export class ClassesController {
  constructor(
    private readonly classesService: ClassesService,
    private readonly authService: AuthService
  ) {}

  private async getUserId(authHeader: string): Promise<string> {
    const token = authHeader?.replace('Bearer ', '')
    const payload = await this.authService.verifyToken(token)
    return payload.userId
  }

  @Get()
  @HttpCode(200)
  async getAll(@Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const classes = await this.classesService.getClasses(userId)
      return { code: 200, msg: 'success', data: classes }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get('unassigned')
  @HttpCode(200)
  async getUnassignedStudents(@Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const students = await this.classesService.getUnassignedStudents(userId)
      return { code: 200, msg: 'success', data: students }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get(':id')
  @HttpCode(200)
  async getById(@Param('id') id: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const cls = await this.classesService.getClassById(userId, id)
      return { code: 200, msg: 'success', data: cls }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Get(':id/students')
  @HttpCode(200)
  async getStudents(@Param('id') id: string, @Headers('authorization') authHeader: string) {
    try {
      const userId = await this.getUserId(authHeader)
      const students = await this.classesService.getStudentsByClass(userId, id)
      return { code: 200, msg: 'success', data: students }
    } catch (error) {
      return { code: 400, msg: error.message || '查询失败', data: null }
    }
  }

  @Post()
  @HttpCode(200)
  async create(
    @Body() body: { name: string; description?: string },
    @Headers('authorization') authHeader: string
  ) {
    try {
      const userId = await this.getUserId(authHeader)
      const cls = await this.classesService.createClass(userId, body.name, body.description)
      return { code: 200, msg: 'success', data: cls }
    } catch (error) {
      return { code: 400, msg: error.message || '创建失败', data: null }
    }
  }

  @Post(':id/students')
  @HttpCode(200)
  async addStudent(
    @Param('id') id: string,
    @Body() body: { name: string; student_no: string },
    @Headers('authorization') authHeader: string
  ) {
    try {
      const userId = await this.getUserId(authHeader)
      const student = await this.classesService.addStudentToClass(
        userId,
        id,
        body.name,
        body.student_no
      )
      return { code: 200, msg: 'success', data: student }
    } catch (error) {
      return { code: 400, msg: error.message || '添加失败', data: null }
    }
  }

  @Put(':id')
  @HttpCode(200)
  async update(
    @Param('id') id: string,
    @Body() body: { name: string; description?: string },
    @Headers('authorization') authHeader: string
  ) {
    try {
      const userId = await this.getUserId(authHeader)
      const cls = await this.classesService.updateClass(userId, id, body.name, body.description)
      return { code: 200, msg: 'success', data: cls }
    } catch (error) {
      return { code: 400, msg: error.message || '更新失败', data: null }
    }
  }

  @Put('students/:studentId')
  @HttpCode(200)
  async updateStudent(
    @Param('studentId') studentId: string,
    @Body() body: { class_id: string | null },
    @Headers('authorization') authHeader: string
  ) {
    try {
      const userId = await this.getUserId(authHeader)
      const student = await this.classesService.updateStudentClass(userId, studentId, body.class_id)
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
      await this.classesService.deleteClass(userId, id)
      return { code: 200, msg: 'success', data: null }
    } catch (error) {
      return { code: 400, msg: error.message || '删除失败', data: null }
    }
  }
}
