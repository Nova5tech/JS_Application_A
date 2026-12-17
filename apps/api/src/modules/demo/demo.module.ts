import { Module } from '@nestjs/common';
import { MastersModule } from '../masters/masters.module';
import { SalesModule } from '../sales/sales.module';
import { PurchasesModule } from '../purchases/purchases.module';
import { AccountingModule } from '../accounting/accounting.module';
import { InventoryModule } from '../inventory/inventory.module';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { DemoSeedService } from './demo-seed.service';

@Module({
  imports: [
    MastersModule,
    SalesModule,
    PurchasesModule,
    AccountingModule,
    InventoryModule,
    VehiclesModule
  ],
  providers: [DemoSeedService]
})
export class DemoModule {}
