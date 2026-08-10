import { Injectable } from "@nestjs/common";
import { UserService } from "src/user/user.service";

@Injectable()
export class CallService {
  constructor(private readonly userService: UserService) {}

  async removeCallStatusUsers(userId: string, frendId: string) {
    await this.userService.setUsersCallStatus(userId, frendId, false);
  }
}
