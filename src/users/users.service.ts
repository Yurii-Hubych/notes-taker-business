import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../db/database.service';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';

@Injectable()
export class UsersService {
  constructor(private databaseService: DatabaseService) {}

  /**
   * Find user by Supabase UID, create if doesn't exist
   */
  async findOrCreateBySupabaseUid(supabaseUid: string, email: string, name?: string) {
    const db = this.databaseService.db;

    // Try to find existing user
    const existingUsers = await db
      .select()
      .from(users)
      .where(eq(users.supabaseUid, supabaseUid))
      .limit(1);

    if (existingUsers.length > 0) {
      return existingUsers[0];
    }

    // Create new user
    const newUsers = await db
      .insert(users)
      .values({
        supabaseUid,
        email,
        name: name || email.split('@')[0],
      })
      .returning();

    return newUsers[0];
  }

  /**
   * Get user by ID
   */
  async findById(id: string) {
    const db = this.databaseService.db;
    const result = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return result[0] || null;
  }

  /**
   * Update user profile
   */
  async updateProfile(id: string, data: { name?: string }) {
    const db = this.databaseService.db;
    const result = await db
      .update(users)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    return result[0];
  }
}

