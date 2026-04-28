import { Injectable, UnauthorizedException } from '@nestjs/common'
import { AuthService } from './auth.service'

@Injectable()
export class SimpleJwtGuard {
  constructor(private authService: AuthService) {}

  async canActivate(context: any): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const authHeader = request.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('未提供认证令牌')
    }

    const token = authHeader.substring(7)
    try {
      const decoded = await this.authService.verifyToken(token)
      request.user = decoded
      return true
    } catch (error) {
      throw new UnauthorizedException('Token 无效或已过期')
    }
  }
}

// 别名，用于兼容
export const JwtAuthGuard = SimpleJwtGuard
