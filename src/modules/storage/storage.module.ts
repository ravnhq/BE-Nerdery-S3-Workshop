import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';
import { S3_CLIENT, createS3Client } from '../../common/config/s3.config';

@Module({
  imports: [
    MulterModule.register({
      storage: memoryStorage(),
    }),
  ],
  controllers: [StorageController],
  providers: [
    StorageService,
    {
      provide: S3_CLIENT,
      useFactory: createS3Client,
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
