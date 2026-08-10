import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { FileModule } from 'src/file/file.module';
import { getJwtSecret } from 'src/config/security.config';
import { UniqueFieldUser } from 'src/validator/uniqueField.validator';
import { UserResolver } from './user.resolver';
import { UserService } from './user.service';
import { AppGateway } from './app.gateway';
import { UserController } from './user.controller';

@Module({
    imports: [
        FileModule,
        JwtModule.registerAsync({
            useFactory: () => ({
                secret: getJwtSecret(),
            }),
        }),
    ],
    providers: [UserService, UserResolver, UniqueFieldUser, AppGateway],
    exports: [UserService],
    controllers: [UserController],
})
export class UserModule {}
