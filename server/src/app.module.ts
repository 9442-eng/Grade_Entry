import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { AuthModule } from '@/modules/auth/auth.module';
import { StudentsModule } from '@/modules/students/students.module';
import { GradesModule } from '@/modules/grades/grades.module';

@Module({
  imports: [AuthModule, StudentsModule, GradesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
