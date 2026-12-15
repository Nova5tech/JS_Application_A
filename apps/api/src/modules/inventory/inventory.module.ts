import { Module } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { CompanyModule } from '../company/company.module';
import { MastersModule } from '../masters/masters.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [CompanyModule, MastersModule, AuditModule],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService]
})
export class InventoryModule {}
