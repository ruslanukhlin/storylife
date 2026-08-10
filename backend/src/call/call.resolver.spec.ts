import { Test, TestingModule } from '@nestjs/testing';
import { CallResolver } from './call.resolver';
import { CallService } from './call.service';

// The pubsub module opens a Redis connection as soon as it is imported.
jest.mock('src/pubsub/pubsub.module', () => ({ PUB_SUB: 'PUB_SUB' }));

describe('CallResolver', () => {
    let resolver: CallResolver;
    let callService: { removeCallStatusUsers: jest.Mock };
    let pubSub: { publish: jest.Mock; asyncIterator: jest.Mock };

    const currentUser = { id: 'user-1', phone: '79000000000' };

    beforeEach(async () => {
        callService = { removeCallStatusUsers: jest.fn() };
        pubSub = { publish: jest.fn(), asyncIterator: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CallResolver,
                { provide: CallService, useValue: callService },
                { provide: 'PUB_SUB', useValue: pubSub },
            ],
        }).compile();

        resolver = module.get<CallResolver>(CallResolver);
    });

    it('should be defined', () => {
        expect(resolver).toBeDefined();
    });

    describe('createOffer', () => {
        it('publishes the offer without the recipient id', () => {
            expect(resolver.createOffer({ userId: 'user-2', offer: 'sdp' } as any)).toBe('success');
            expect(pubSub.publish).toHaveBeenCalledWith('CREATE_OFFERuser-2', {
                newCreateOffer: { offer: 'sdp' },
            });
        });
    });

    describe('createCandidate', () => {
        it('publishes the ice candidate to the recipient', () => {
            expect(resolver.createCandidate({ userId: 'user-2', candidate: 'ice' } as any)).toBe(
                'success',
            );
            expect(pubSub.publish).toHaveBeenCalledWith('CREATE_CANDIDATEuser-2', {
                newCreateOffer: 'ice',
            });
        });
    });

    describe('answerOnCallPage', () => {
        it('notifies that the user reached the call page', () => {
            expect(resolver.answerOnCallPage('user-2')).toBe('success');
            expect(pubSub.publish).toHaveBeenCalledWith('ANSWE_ON_CALLPAGEuser-2', {
                newAnswerOnCallPage: 'user-2',
            });
        });
    });

    describe('leaveCall', () => {
        it('clears the call status of both users and notifies the other one', async () => {
            await expect(resolver.leaveCall(currentUser, 'user-2')).resolves.toBe('success');
            expect(callService.removeCallStatusUsers).toHaveBeenCalledWith('user-1', 'user-2');
            expect(pubSub.publish).toHaveBeenCalledWith('LEAVE_CALLuser-2', {
                newLeaveCall: 'user-2',
            });
        });
    });

    describe('media toggles', () => {
        it('publishes a video change', async () => {
            await expect(resolver.changeVideo('user-2')).resolves.toBe('success');
            expect(pubSub.publish).toHaveBeenCalledWith('CHANGE_VIDEOuser-2', {
                newChangeVideo: 'user-2',
            });
        });

        it('publishes an audio change', async () => {
            await expect(resolver.changeAudio('user-2')).resolves.toBe('success');
            expect(pubSub.publish).toHaveBeenCalledWith('CHANGE_AUDIOuser-2', {
                newChangeAudio: 'user-2',
            });
        });
    });

    describe('subscriptions', () => {
        it.each([
            ['newCreateOffer', 'CREATE_OFFERuser-2'],
            ['newCreateCandidate', 'CREATE_CANDIDATEuser-2'],
            ['newAnswerOnCallPage', 'ANSWE_ON_CALLPAGEuser-2'],
            ['newLeaveCall', 'LEAVE_CALLuser-2'],
            ['newChangeVideo', 'CHANGE_VIDEOuser-2'],
            ['newChangeAudio', 'CHANGE_AUDIOuser-2'],
        ])('%s listens on the %s channel', (method, channel) => {
            const iterator = {};
            pubSub.asyncIterator.mockReturnValue(iterator);

            expect(resolver[method]('user-2')).toBe(iterator);
            expect(pubSub.asyncIterator).toHaveBeenCalledWith(channel);
        });
    });
});
