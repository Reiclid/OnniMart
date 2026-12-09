import { Module } from '@nestjs/common';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';
import { PipelineService } from './pipeline.service';

@Module({
  controllers: [MonitoringController],
  providers: [MonitoringService, PipelineService],
})
export class MonitoringModule {}
