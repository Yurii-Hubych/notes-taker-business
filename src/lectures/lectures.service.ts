import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../db/database.service';
import { lectures } from '../db/schema';
import { eq, and, desc } from 'drizzle-orm';

@Injectable()
export class LecturesService {
  constructor(private databaseService: DatabaseService) {}

  async create(userId: string, title?: string, strictCoverage = false) {
    const db = this.databaseService.db;
    const result = await db
      .insert(lectures)
      .values({
        userId,
        title: title || 'Untitled Lecture',
        strictCoverage,
        status: 'created',
      })
      .returning();

    return result[0];
  }

  async findById(id: string, userId: string) {
    const db = this.databaseService.db;
    const result = await db
      .select()
      .from(lectures)
      .where(and(eq(lectures.id, id), eq(lectures.userId, userId)))
      .limit(1);

    return result[0] || null;
  }

  async findByUser(userId: string, limit = 50, offset = 0) {
    const db = this.databaseService.db;
    return db
      .select()
      .from(lectures)
      .where(eq(lectures.userId, userId))
      .orderBy(desc(lectures.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async updateUploadInfo(
    id: string,
    userId: string,
    filePath: string,
    fileSizeBytes?: number,
  ) {
    const db = this.databaseService.db;
    const result = await db
      .update(lectures)
      .set({
        filePath,
        fileSizeBytes,
        status: 'uploaded',
      })
      .where(and(eq(lectures.id, id), eq(lectures.userId, userId)))
      .returning();

    return result[0];
  }

  async updateStatus(
    id: string,
    status: 'processing' | 'completed' | 'failed',
    updates?: {
      aiJobId?: string;
      errorMessage?: string;
      completedAt?: Date;
    },
  ) {
    const db = this.databaseService.db;
    const result = await db
      .update(lectures)
      .set({
        status,
        ...updates,
      })
      .where(eq(lectures.id, id))
      .returning();

    return result[0];
  }

  async deleteById(id: string, userId: string) {
    const db = this.databaseService.db;
    await db
      .delete(lectures)
      .where(and(eq(lectures.id, id), eq(lectures.userId, userId)));
  }
}

