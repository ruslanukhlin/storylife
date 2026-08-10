import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets/interfaces/hooks';
import { JwtService } from '@nestjs/jwt';
import { getCorsOrigins } from 'src/config/security.config';
import { UserService } from './user.service';

@WebSocketGateway(4000, {
    cors: {
        origin: getCorsOrigins(),
    },
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
    constructor(
        private readonly userService: UserService,
        private readonly jwtService: JwtService,
    ) {}

    @WebSocketServer()
    server;

    @SubscribeMessage('join')
    join(socket: any, data: any) {
        const userId = this.getUserId(socket);
        if (!userId || userId !== data?.userId) return;

        socket.join(userId);
    }

    handleConnection(client: any) {
        const userId = this.getUserId(client);
        if (!userId) {
            client.disconnect(true);
            return;
        }

        this.userService.updateOnlineStatus(userId, true);
        client.in(userId).emit('ChangeOnline', true, userId);
    }

    handleDisconnect(client: any) {
        const userId = this.getUserId(client);
        if (!userId) return;

        this.userService.updateOnlineStatus(userId, false);
        client.in(userId).emit('ChangeOnline', false, userId);
    }

    private getUserId(client: any): string | null {
        const token: string | undefined =
            client?.handshake?.auth?.token ?? client?.handshake?.query?.token;

        if (!token) return null;

        try {
            const payload = this.jwtService.verify<{ id: string }>(token);
            return payload?.id ?? null;
        } catch {
            return null;
        }
    }
}
