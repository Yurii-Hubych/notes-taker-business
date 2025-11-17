import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class AuthGuard implements CanActivate {
  private supabaseClient;

  constructor(private configService: ConfigService) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL')!;
    const supabaseKey = this.configService.get<string>('SUPABASE_ANON_KEY')!;
    this.supabaseClient = createClient(supabaseUrl, supabaseKey);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const enableAuth = this.configService.get<boolean>('ENABLE_AUTH');
    
    // Skip auth if disabled (for development/testing)
    if (!enableAuth) {
      const request = context.switchToHttp().getRequest();
      request.user = {
        id: 'dev-user',
        email: 'dev@example.com',
        supabaseUid: 'dev-supabase-uid',
      };
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);

    try {
      const {
        data: { user },
        error,
      } = await this.supabaseClient.auth.getUser(token);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      // Attach user to request
      request.user = {
        id: user.id,
        email: user.email,
        supabaseUid: user.id,
      };

      return true;
    } catch (error) {
      throw new UnauthorizedException('Token verification failed');
    }
  }
}

