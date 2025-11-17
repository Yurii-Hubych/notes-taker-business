import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDatabase, Database } from './database';

@Injectable()
export class DatabaseService implements OnModuleInit {
  public db: Database;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const connectionString = this.configService.get<string>('DATABASE_URL')!;
    this.db = createDatabase(connectionString);
  }
}

