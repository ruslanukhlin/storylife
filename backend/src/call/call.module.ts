import { Module } from "@nestjs/common";
import { UserModule } from "src/user/user.module";
import { CallResolver } from "./call.resolver";
import { CallService } from "./call.service";

@Module({
  imports: [UserModule],
  providers: [CallResolver, CallService],
})
export class CallModule {}
