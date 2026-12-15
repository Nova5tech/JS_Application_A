import { Module } from '@nestjs/common';
import { ProcurementService } from './procurement.service';
import { ProcurementController } from './procurement.controller';
import { AuditModule } from '../audit/audit.module';
import { CompanyModule } from '../company/company.module';

@Module({
  imports: [AuditModule, CompanyModule],
  controllers: [ProcurementController],
  providers: [ProcurementService],
  exports: [ProcurementService]
})
export class ProcurementModule {}
