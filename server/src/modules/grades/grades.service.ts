import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '../../storage/database/supabase-client'

@Injectable()
export class GradesService {
  private readonly client = getSupabaseClient()

  async addGrade(userId: string, studentId: string, subject: string, score: number) {
    const { data, error } = await this.client
      .from('grades')
      .upsert({
        user_id: userId,
        student_id: studentId,
        subject,
        score,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,student_id,subject'
      })
      .select(`
        *,
        students (name, student_no)
      `)
      .single()

    if (error) {
      throw new Error(`录入失败: ${error.message}`)
    }

    return data
  }

  async getGrades(userId: string, classId?: string) {
    let query = this.client
      .from('grades')
      .select(`
        *,
        students (name, student_no, class_id, classes(name))
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (classId) {
      query = query.eq('students.class_id', classId)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    return data.map((item: any) => ({
      ...item,
      student_name: item.students.name,
      student_no: item.students.student_no,
      class_name: item.students.classes?.name || '未分班'
    }))
  }

  async getRecentGrades(userId: string, limit = 10) {
    const { data, error } = await this.client
      .from('grades')
      .select(`
        *,
        students (name, student_no)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    return data.map((item: any) => ({
      ...item,
      student_name: item.students.name,
      student_no: item.students.student_no
    }))
  }

  async exportGrades(userId: string, classId?: string) {
    const grades = await this.getGrades(userId, classId)

    if (grades.length === 0) {
      throw new Error('暂无成绩数据')
    }

    const { utils, write } = require('xlsx')
    const wb = utils.book_new()

    const wsData = grades.map(g => ({
      '班级': g.class_name,
      '姓名': g.student_name,
      '学号': g.student_no,
      '科目': g.subject,
      '分数': g.score,
      '录入时间': new Date(g.created_at).toLocaleDateString()
    }))
    const ws = utils.json_to_sheet(wsData)
    
    // 设置列宽
    ws['!cols'] = [
      { wch: 15 },
      { wch: 10 },
      { wch: 15 },
      { wch: 10 },
      { wch: 10 },
      { wch: 15 }
    ]
    
    const sheetName = classId ? '班级成绩' : '全部成绩'
    utils.book_append_sheet(wb, ws, sheetName)

    const excelBuffer = write(wb, { type: 'buffer', bookType: 'xlsx' })
    return excelBuffer
  }

  async getGradesByStudent(userId: string, studentId: string) {
    const { data, error } = await this.client
      .from('grades')
      .select('*')
      .eq('user_id', userId)
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    return data || []
  }

  async deleteGrade(userId: string, gradeId: string) {
    const { error } = await this.client
      .from('grades')
      .delete()
      .eq('id', gradeId)
      .eq('user_id', userId)

    if (error) {
      throw new Error(`删除失败: ${error.message}`)
    }

    return { success: true }
  }

  async parseGradeText(userId: string, text: string, classId?: string) {
    const pattern = /([^\d]+)(\d*[\u4e00-\u9fa5]+|[\u4e00-\u9fa5]+\d*)(\d+)分/
    const match = text.match(pattern)

    if (!match) {
      throw new Error('无法识别成绩信息，格式应为：姓名 科目 分数')
    }

    const studentName = match[1].trim()
    const subject = match[2].trim()
    const score = parseInt(match[3])

    if (!studentName || !subject || isNaN(score)) {
      throw new Error('识别信息不完整')
    }

    // 构建查询条件
    const query = this.client
      .from('students')
      .select('id, name')
      .eq('user_id', userId)
      .eq('name', studentName)
    
    // 如果指定了班级，只在该班级内查找
    if (classId) {
      query.eq('class_id', classId)
    }
    
    const { data: students } = await query.maybeSingle()

    if (!students) {
      if (classId) {
        throw new Error(`班级内未找到学生：${studentName}`)
      }
      throw new Error(`未找到学生：${studentName}`)
    }

    return await this.addGrade(userId, students.id, subject, score)
  }
}
