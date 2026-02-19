import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { SourcesController } from './sources.controller';
import { SourcesService } from './sources.service';
import { StorageModule } from '../storage/storage.module';
import { SourceProcessor } from '../workers/source.processor';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'source-processing' }),
    StorageModule,
  ],
  controllers: [SourcesController],
  providers: [SourcesService, SourceProcessor],
  exports: [SourcesService],
})
export class SourcesModule { }
