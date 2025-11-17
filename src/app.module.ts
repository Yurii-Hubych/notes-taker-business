import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validationSchema } from './config/env.validation';
import { DatabaseService } from './db/database.service';
import { SupabaseService } from './supabase/supabase.service';
import { AuthGuard } from './auth/auth.guard';
import { UsersService } from './users/users.service';
import { UsersController } from './users/users.controller';
import { LecturesService } from './lectures/lectures.service';
import { LecturesController } from './lectures/lectures.controller';
import { ProcessingController } from './lectures/processing.controller';
import { ArtifactsController } from './lectures/artifacts.controller';
import { LecturesGateway } from './lectures/lectures.gateway';
import { AiServiceClient } from './ai-service/ai-service.client';
import { AiCompletionWorker } from './queues/ai-completion.worker';
import { PdfCompletionWorker } from './queues/pdf-completion.worker';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema,
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('REDIS_HOST'),
          port: config.get<number>('REDIS_PORT'),
        },
      }),
    }),
    BullModule.registerQueue(
      {
        name: 'ai-processing-jobs',
      },
      {
        name: 'ai-completion-events',
      },
      {
        name: 'ai-pdf-completion-events',
      },
    ),
  ],
  controllers: [
    UsersController,
    LecturesController,
    ProcessingController,
    ArtifactsController,
  ],
  providers: [
    DatabaseService,
    SupabaseService,
    AuthGuard,
    UsersService,
    LecturesService,
    AiServiceClient,
    AiCompletionWorker,
    PdfCompletionWorker,
    LecturesGateway,
  ],
})
export class AppModule {}
