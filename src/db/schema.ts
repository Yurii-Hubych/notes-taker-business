import { pgTable, uuid, text, timestamp, boolean, bigint } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  supabaseUid: text('supabase_uid').notNull().unique(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Lectures table
export const lectures = pgTable('lectures', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  title: text('title'),
  status: text('status', {
    enum: ['created', 'uploaded', 'processing', 'completed', 'failed'],
  })
    .notNull()
    .default('created'),
  filePath: text('file_path'),
  fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }),
  strictCoverage: boolean('strict_coverage').default(false).notNull(),
  aiJobId: text('ai_job_id'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  lectures: many(lectures),
}));

export const lecturesRelations = relations(lectures, ({ one }) => ({
  user: one(users, {
    fields: [lectures.userId],
    references: [users.id],
  }),
}));

