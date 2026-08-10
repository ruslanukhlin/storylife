import {
    MessageBody,
    SubscribeMessage,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets/interfaces/hooks';
import { Logger } from '@nestjs/common';
import { UserService } from './user.service';

@WebSocketGateway(4000, {
    cors: {
        origin: '*',
    },
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly logger = new Logger(AppGateway.name);

    constructor(private readonly userService: UserService) {}

    @WebSocketServer()
    server;

    @SubscribeMessage('join')
    join(socket: any, data: any) {
        socket.join(data.userId);
    }

    async handleConnection(client: any) {
        await this.changeOnlineStatus(client, true);
    }

    async handleDisconnect(client: any) {
        await this.changeOnlineStatus(client, false);
    }

    private async changeOnlineStatus(client: any, online: boolean) {
        const userId = client.handshake.query.userId;

        try {
            await this.userService.updateOnlineStatus(userId, online);
        } catch (e) {
            this.logger.error(
                `Failed to set online status ${online} for user ${userId}`,
                e instanceof Error ? e.stack : e,
            );
            return;
        }

        client.in(userId).emit('ChangeOnline', online, userId);
    }
}
