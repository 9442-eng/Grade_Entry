import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '../../storage/database/supabase-client'

@Injectable()
export class ClassesService {
  private readonly client = getSupabaseClient()

  async createClass(userId: string, name: string, description?: string) {
    const { data, error } = await this.client
      .from('classes')
      .insert({
        user_id: userId,
        name,
        description
      })
      .select()
      .single()

    if (error) {
      throw new Error(`创建班级失败: ${error.message}`)
    }

    return data
  }

  async updateClass(userId: string, classId: string, name: string, description?: string) {
    const { data, error } = await this.client
      .from('classes')
      .update({
        name,
        description,
        updated_at: new Date().toISOString()
      })
      .eq('id', classId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`更新班级失败: ${error.message}`)
    }

    return data
  }

  async deleteClass(userId: string, classId: string) {
    const { error } = await this.client
      .from('classes')
      .delete()
      .eq('id', classId)
      .eq('user_id', userId)

    if (error) {
      throw new Error(`删除班级失败: ${error.message}`)
    }

    return { success: true }
  }

  async getClasses(userId: string) {
    const { data, error } = await this.client
      .from('classes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`查询班级失败: ${error.message}`)
    }

    // 获取每个班级的学生数量
    const classesWithCount = await Promise.all(
      (data || []).map(async (cls) => {
        const { count } = await this.client
          .from('students')
          .select('*', { count: 'exact', head: true })
          .eq('class_id', cls.id)
        
        return {
          ...cls,
          student_count: count || 0
        }
      })
    )

    return classesWithCount
  }

  async getClassById(userId: string, classId: string) {
    const { data, error } = await this.client
      .from('classes')
      .select('*')
      .eq('id', classId)
      .eq('user_id', userId)
      .single()

    if (error) {
      throw new Error(`查询班级失败: ${error.message}`)
    }

    return data
  }

  async addStudentToClass(userId: string, classId: string, name: string, studentNo: string) {
    // 验证班级存在
    const cls = await this.getClassById(userId, classId)
    if (!cls) {
      throw new Error('班级不存在')
    }

    const { data, error } = await this.client
      .from('students')
      .insert({
        user_id: userId,
        class_id: classId,
        name,
        student_no: studentNo
      })
      .select()
      .single()

    if (error) {
      throw new Error(`添加学生失败: ${error.message}`)
    }

    return data
  }

  async updateStudentClass(userId: string, studentId: string, classId: string | null) {
    // 验证学生存在且属于当前用户
    const { data: student, error: studentError } = await this.client
      .from('students')
      .select('id')
      .eq('id', studentId)
      .eq('user_id', userId)
      .single()

    if (studentError || !student) {
      throw new Error('学生不存在')
    }

    const { data, error } = await this.client
      .from('students')
      .update({
        class_id: classId,
        updated_at: new Date().toISOString()
      })
      .eq('id', studentId)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`更新学生班级失败: ${error.message}`)
    }

    return data
  }

  async getStudentsByClass(userId: string, classId: string) {
    // 验证班级存在
    const cls = await this.getClassById(userId, classId)
    if (!cls) {
      throw new Error('班级不存在')
    }

    const { data, error } = await this.client
      .from('students')
      .select('*, grades(count)')
      .eq('user_id', userId)
      .eq('class_id', classId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`查询学生失败: ${error.message}`)
    }

    return data || []
  }

  async getUnassignedStudents(userId: string) {
    const { data, error } = await this.client
      .from('students')
      .select('*')
      .eq('user_id', userId)
      .is('class_id', null)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`查询学生失败: ${error.message}`)
    }

    return data || []
  }
}
