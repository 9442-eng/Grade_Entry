import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '../../storage/database/supabase-client'

@Injectable()
export class StudentsService {
  private readonly client = getSupabaseClient()

  async uploadStudents(userId: string, students: Array<{ name: string; student_no: string; class_id?: string }>) {
    const studentRecords = students.map(s => ({
      user_id: userId,
      name: s.name,
      student_no: s.student_no,
      class_id: s.class_id || null
    }))

    const { data, error } = await this.client
      .from('students')
      .insert(studentRecords)
      .select()

    if (error) {
      throw new Error(`导入失败: ${error.message}`)
    }

    return { count: data.length }
  }

  async getStudents(userId: string, classId?: string) {
    let query = this.client
      .from('students')
      .select('*, classes(name)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (classId) {
      query = query.eq('class_id', classId)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`查询失败: ${error.message}`)
    }

    return data || []
  }

  async createStudent(userId: string, name: string, studentNo: string, classId?: string) {
    const { data, error } = await this.client
      .from('students')
      .insert({
        user_id: userId,
        name,
        student_no: studentNo,
        class_id: classId || null
      })
      .select()
      .single()

    if (error) {
      throw new Error(`创建学生失败: ${error.message}`)
    }

    return data
  }

  async updateStudent(userId: string, studentId: string, name: string, studentNo: string, classId?: string) {
    const { data, error } = await this.client
      .from('students')
      .update({
        name,
        student_no: studentNo,
        class_id: classId || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', studentId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`更新学生失败: ${error.message}`)
    }

    return data
  }

  async deleteStudent(userId: string, studentId: string) {
    const { error } = await this.client
      .from('students')
      .delete()
      .eq('id', studentId)
      .eq('user_id', userId)

    if (error) {
      throw new Error(`删除学生失败: ${error.message}`)
    }

    return { success: true }
  }
}
