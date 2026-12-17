import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { AuditModule } from './modules/audit/audit.module';
import { HealthModule } from './modules/health/health.module';
import { CompanyModule } from './modules/company/company.module';
import { MastersModule } from './modules/masters/masters.module';
import { AccountingModule } from './modules/accounting/accounting.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { SalesModule } from './modules/sales/sales.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { ReportsModule } from './modules/reports/reports.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { WeighbridgeModule } from './modules/weighbridge/weighbridge.module';
import { ProcurementModule } from './modules/procurement/procurement.module';
import { DemoModule } from './modules/demo/demo.module';

@Module({
  imports: [
    AuditModule,
    AuthModule,
    HealthModule,
    CompanyModule,
    MastersModule,
    AccountingModule,
    InventoryModule,
    SalesModule,
    PurchasesModule,
    ReportsModule,
    VehiclesModule,
    WeighbridgeModule,
    ProcurementModule,
    DemoModule
  ]
})
export class AppModule {}
