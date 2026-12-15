import { Module } from '@nestjs/common';
import { WeighbridgeService } from './weighbridge.service';
import { WeighbridgeController } from './weighbridge.controller';
import { AuditModule } from '../audit/audit.module';
import { VehiclesModule } from '../vehicles/vehicles.module';

@Module({
  imports: [AuditModule, VehiclesModule],
  controllers: [WeighbridgeController],
  providers: [WeighbridgeService],
  exports: [WeighbridgeService]
})
export class WeighbridgeModule {}
