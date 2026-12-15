import { Module } from '@nestjs/common';
import { AccountingService } from './accounting.service';
import { AccountingController } from './accounting.controller';
import { CompanyModule } from '../company/company.module';
import { MastersModule } from '../masters/masters.module';

@Module({
  imports: [CompanyModule, MastersModule],
  controllers: [AccountingController],
  providers: [AccountingService],
  exports: [AccountingService]
})
export class AccountingModule {}
