import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { OutputsController } from './outputs.controller';
import { OutputsService } from './outputs.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'source-processing' }),
    StorageModule,
  ],
  controllers: [OutputsController],
  providers: [OutputsService],
  exports: [OutputsService],
})
export class OutputsModule { }
