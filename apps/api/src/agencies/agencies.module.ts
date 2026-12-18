// apps/api/src/agencies/agencies.module.ts
import { Module } from '@nestjs/common';
import { AgenciesController } from './agencies.controller';
import { AgenciesService } from './agencies.service';
import { AgenciesRepository } from './agencies.repository';

@Module({
  controllers: [AgenciesController],
  providers: [AgenciesService, AgenciesRepository],
})
export class AgenciesModule {}
