import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { CurrentUserData } from '../auth/current-user.decorator';

@Controller('v1/users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() currentUser: CurrentUserData) {
    // Ensure user exists in database
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    };
  }

  @Patch('me')
  async updateMe(
    @CurrentUser() currentUser: CurrentUserData,
    @Body('name') name: string,
  ) {
    // Ensure user exists
    const user = await this.usersService.findOrCreateBySupabaseUid(
      currentUser.supabaseUid,
      currentUser.email,
    );

    // Update profile
    const updated = await this.usersService.updateProfile(user.id, { name });

    return {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      createdAt: updated.createdAt,
    };
  }
}

