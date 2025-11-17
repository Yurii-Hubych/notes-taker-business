import {
  Controller,
  Post,
  Param,
  UseGuards,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { LecturesService } from './lectures.service';
import { UsersService } from '../users/users.service';
import { SupabaseService } from '../supabase/supabase.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { CurrentUserData } from '../auth/current-user.decorator';
import { AiProcessingJob } from '../queues/types';

@Controller('v1/lectures')
@UseGuards(AuthGuard)
export class ProcessingController {
  constructor(
    private lecturesService: LecturesService,
    private usersService: UsersService,
    private supabaseService: SupabaseService,
    @InjectQueue('ai-processing-jobs')
    private aiProcessingQueue: Queue<AiProcessingJob>,
  ) {}

  @Post(':id/process')
  async process(
    @CurrentUser() currentUser: CurrentUserData,
    @Param('id') lectureId: string,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    // Find lecture
    const lecture = await this.lecturesService.findById(lectureId, user.id);
    if (!lecture) {
      throw new NotFoundException('Lecture not found');
    }

    if (lecture.status !== 'uploaded') {
      throw new BadRequestException(
        `Cannot process lecture in status: ${lecture.status}`,
      );
    }

    if (!lecture.filePath) {
      throw new BadRequestException('Lecture has no uploaded file');
    }

    // Generate signed download URL for AI service (valid for 1 hour)
    const downloadUrl = await this.supabaseService.getDownloadUrl(
      lecture.filePath,
      3600,
    );

    // Enqueue job to AI service
    const job = await this.aiProcessingQueue.add(
      'process',
      {
        lectureId: lecture.id,
        fileUrl: downloadUrl,
        userId: user.id,
        strictCoverage: lecture.strictCoverage || false,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 10000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    // Update lecture status to processing
    await this.lecturesService.updateStatus(lecture.id, 'processing', {
      aiJobId: job.id as string,
    });

    return {
      lectureId: lecture.id,
      status: 'processing',
      jobId: job.id,
    };
  }
}

