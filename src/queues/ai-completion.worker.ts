import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { LecturesService } from '../lectures/lectures.service';
import { LecturesGateway } from '../lectures/lectures.gateway';
import { AiCompletionEvent } from './types';

@Processor('ai-completion-events')
@Injectable()
export class AiCompletionWorker extends WorkerHost {
  private readonly logger = new Logger(AiCompletionWorker.name);

  constructor(
    private lecturesService: LecturesService,
    private lecturesGateway: LecturesGateway,
  ) {
    super();
  }

  async process(job: Job<AiCompletionEvent>): Promise<void> {
    const { lectureId, status, error } = job.data;

    this.logger.log(
      `Processing completion event for lecture ${lectureId}: ${status}`,
    );

    try {
      if (status === 'completed') {
        // Update lecture to completed
        await this.lecturesService.updateStatus(lectureId, 'completed', {
          completedAt: new Date(),
        });

        this.logger.log(`Lecture ${lectureId} marked as completed`);

        // Broadcast to WebSocket clients
        this.lecturesGateway.broadcastStatusUpdate(
          lectureId,
          'completed',
          100,
        );
      } else if (status === 'failed') {
        // Update lecture to failed
        await this.lecturesService.updateStatus(lectureId, 'failed', {
          errorMessage: error || 'Processing failed',
        });

        this.logger.error(`Lecture ${lectureId} marked as failed: ${error}`);

        // Broadcast to WebSocket clients
        this.lecturesGateway.broadcastStatusUpdate(lectureId, 'failed', 0);
      }
    } catch (err) {
      this.logger.error(
        `Failed to process completion event for lecture ${lectureId}`,
        err,
      );
      throw err;
    }
  }
}

