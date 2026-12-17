import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { PartyService } from '../masters/party.service';
import { MaterialService } from '../masters/material.service';
import { AccountsService } from '../masters/accounts.service';
import { SalesService } from '../sales/sales.service';
import { PurchasesService } from '../purchases/purchases.service';
import { AccountingService } from '../accounting/accounting.service';
import { InventoryService } from '../inventory/inventory.service';
import { VehiclesService } from '../vehicles/vehicles.service';
import { seedDemoMasters } from './demo-data/masters.seed';
import { seedDemoTransactions } from './demo-data/transactions.seed';

@Injectable()
export class DemoSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoSeedService.name);
  private seeded = false;

  constructor(
    private readonly partyService: PartyService,
    private readonly materialService: MaterialService,
    private readonly accountsService: AccountsService,
    private readonly salesService: SalesService,
    private readonly purchasesService: PurchasesService,
    private readonly accountingService: AccountingService,
    private readonly inventoryService: InventoryService,
    private readonly vehiclesService: VehiclesService
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.seeded) return;
    if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test') {
      return;
    }
    if (process.env.ENABLE_DEMO_DATA !== 'true') {
      return;
    }

    this.seeded = true;
    const companyId = '50000000-0000-0000-0000-000000000001';
    const fyId = '60000000-0000-0000-0000-000000000001';

    try {
      const mastersCtx = await seedDemoMasters(
        companyId,
        fyId,
        this.partyService,
        this.materialService,
        this.accountsService,
        this.vehiclesService
      );

      await seedDemoTransactions(
        mastersCtx,
        this.salesService,
        this.purchasesService,
        this.accountingService,
        this.inventoryService,
        this.accountsService
      );

      this.logger.log(
        `Demo dataset seeded: ${mastersCtx.customers.length} customers, ${mastersCtx.suppliers.length} suppliers, ${mastersCtx.transporters.length} transporters, ${mastersCtx.vehicleNumbers.length} vehicles.`
      );
    } catch (err) {
      this.logger.error('Failed to seed demo dataset', err instanceof Error ? err.stack : String(err));
    }
  }
}
