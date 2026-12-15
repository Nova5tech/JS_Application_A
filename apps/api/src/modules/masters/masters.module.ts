import { Module } from '@nestjs/common';
import { PartyService } from './party.service';
import { PartyController } from './party.controller';
import { MaterialService } from './material.service';
import { MaterialController } from './material.controller';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';

@Module({
  controllers: [PartyController, MaterialController, AccountsController],
  providers: [PartyService, MaterialService, AccountsService],
  exports: [PartyService, MaterialService, AccountsService]
})
export class MastersModule {}
