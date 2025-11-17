# Notes-Taker MBS (Main Business Service)

Multi-tenant business service for managing AI-powered lecture note generation. Handles authentication, file uploads, lecture lifecycle, and integrates with the AI processing service via BullMQ.

## Architecture

```
Frontend → MBS (Port 3001) ←→ BullMQ ←→ AI Service (Port 3000)
              ↓
    PostgreSQL, Redis, Supabase
```

## Features

- 🔐 **Authentication**: Supabase JWT-based auth
- 📤 **File Upload**: Direct-to-Supabase signed URLs
- 📊 **Lecture Management**: Create, upload, process, download
- 🔄 **BullMQ Integration**: Queue-based communication with AI service
- 💾 **PostgreSQL**: Drizzle ORM for relational data
- ☁️ **Supabase Storage**: Secure file storage

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your credentials:

```env
PORT=3001
NODE_ENV=development

# PostgreSQL
DATABASE_URL=postgresql://user:password@localhost:5432/notes_taker_mbs

# Redis (shared with AI service)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=lecture-files
SUPABASE_JWT_SECRET=your-jwt-secret

# Feature Flags
ENABLE_AUTH=true  # Set to false for development without Supabase
```

### 3. Setup Database

Generate and run migrations:

```bash
npm run db:push
```

Or manually:

```bash
npm run db:generate  # Generate migrations
npm run db:migrate   # Run migrations
```

### 4. Start Services

**Prerequisites**: Redis and PostgreSQL must be running.

Start MBS:
```bash
npm run start:dev
```

Start AI Service (in separate terminal):
```bash
cd ../notes-taker
npm run start:dev
```

## API Endpoints

Base URL: `http://localhost:3001/api`

### Authentication

All endpoints require `Authorization: Bearer <token>` header (except when `ENABLE_AUTH=false`).

### Users

- `GET /v1/users/me` - Get current user profile
- `PATCH /v1/users/me` - Update user profile

### Lectures

- `POST /v1/lectures` - Create lecture & get upload URL
  ```json
  {
    "title": "Machine Learning Basics",
    "strictCoverage": false
  }
  ```

- `POST /v1/lectures/:id/confirm-upload` - Confirm file uploaded
  ```json
  {
    "filePath": "user-id/lecture-id/1234567890-lecture",
    "fileSizeBytes": 12345678
  }
  ```

- `POST /v1/lectures/:id/process` - Start AI processing

- `GET /v1/lectures` - List user's lectures

- `GET /v1/lectures/:id` - Get lecture details

- `GET /v1/lectures/:id/pdf` - Get PDF download URL

- `DELETE /v1/lectures/:id` - Delete lecture

## Development

### Database Commands

```bash
npm run db:studio      # Open Drizzle Studio (GUI)
npm run db:push        # Push schema changes
npm run db:generate    # Generate migrations
```

### Running with Docker

```bash
docker-compose up
```

This starts PostgreSQL, Redis, and both services.

## Lecture Processing Flow

1. **Create**: `POST /v1/lectures` → Get upload URL
2. **Upload**: Client uploads file directly to Supabase
3. **Confirm**: `POST /v1/lectures/:id/confirm-upload`
4. **Process**: `POST /v1/lectures/:id/process`
   - MBS enqueues job to `ai-processing-jobs`
   - AI Service processes (transcribe → summarize → PDF)
   - AI Service sends completion to `ai-completion-events`
   - MBS updates lecture status
5. **Download**: `GET /v1/lectures/:id/pdf`

## Project Structure

```
src/
├── auth/              # Auth guard & decorators
├── config/            # Environment validation
├── db/                # Database (Drizzle schema & service)
├── lectures/          # Lectures CRUD, processing, artifacts
├── users/             # Users service & controller
├── supabase/          # Supabase storage client
├── ai-service/        # AI service HTTP client
├── queues/            # BullMQ workers & types
└── main.ts            # Application entry point
```

## Technologies

- **NestJS**: Web framework
- **Drizzle ORM**: Type-safe SQL
- **BullMQ**: Queue management
- **Supabase**: Auth & Storage
- **PostgreSQL**: Primary database
- **Redis**: Queue backend
