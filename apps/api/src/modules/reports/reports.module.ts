import { Module } from '@nestjs/common';
import { FinancialReportsService } from './reports.service';
import { FinancialReportsController } from './reports.controller';
import { CompanyModule } from '../company/company.module';
import { AccountingModule } from '../accounting/accounting.module';
import { InventoryModule } from '../inventory/inventory.module';
import { SalesModule } from '../sales/sales.module';
import { PurchasesModule } from '../purchases/purchases.module';
import { MastersModule } from '../masters/masters.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    CompanyModule,
    AccountingModule,
    InventoryModule,
    SalesModule,
    PurchasesModule,
    MastersModule,
    AuditModule
  ],
  controllers: [FinancialReportsController],
  providers: [FinancialReportsService],
  exports: [FinancialReportsService]
})
export class ReportsModule {}
