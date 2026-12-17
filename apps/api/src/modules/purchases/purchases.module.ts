import { Module } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { PurchasesController } from './purchases.controller';
import { CompanyModule } from '../company/company.module';
import { MastersModule } from '../masters/masters.module';
import { InventoryModule } from '../inventory/inventory.module';
import { AuditModule } from '../audit/audit.module';
import { SalesModule } from '../sales/sales.module';
import { AccountingModule } from '../accounting/accounting.module';

@Module({
  imports: [CompanyModule, MastersModule, InventoryModule, AuditModule, SalesModule, AccountingModule],
  controllers: [PurchasesController],
  providers: [PurchasesService],
  exports: [PurchasesService]
})
export class PurchasesModule {}
