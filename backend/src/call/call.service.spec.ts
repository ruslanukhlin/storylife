import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CallService } from './call.service';

describe('CallService', () => {
    let service: CallService;
    let prisma: { user: { updateMany: jest.Mock } };

    beforeEach(async () => {
        prisma = { user: { updateMany: jest.fn() } };

        const module: TestingModule = await Test.createTestingModule({
            providers: [CallService, { provide: PrismaService, useValue: prisma }],
        }).compile();

        service = module.get<CallService>(CallService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('removeCallStatusUsers', () => {
        it('clears the call flag for both participants', async () => {
            await service.removeCallStatusUsers('user-1', 'user-2');

            expect(prisma.user.updateMany).toHaveBeenCalledWith({
                where: { OR: [{ id: 'user-1' }, { id: 'user-2' }] },
                data: { on_call: false },
            });
        });
    });
});
