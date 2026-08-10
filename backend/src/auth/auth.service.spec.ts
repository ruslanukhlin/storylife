import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
    let service: AuthService;
    let userService: { findOneField: jest.Mock };
    let jwtService: { sign: jest.Mock; decode: jest.Mock };

    beforeEach(async () => {
        userService = { findOneField: jest.fn() };
        jwtService = { sign: jest.fn(), decode: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                { provide: UserService, useValue: userService },
                { provide: JwtService, useValue: jwtService },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('validateUser', () => {
        it('returns the user without the password when the credentials match', async () => {
            userService.findOneField.mockResolvedValue({
                id: '1',
                phone: '79000000000',
                password: bcrypt.hashSync('secret', 6),
            });

            const result = await service.validateUser('79000000000', 'secret');

            expect(userService.findOneField).toHaveBeenCalledWith('79000000000', 'phone');
            expect(result).toEqual({ id: '1', phone: '79000000000' });
        });

        it('returns null when the password does not match', async () => {
            userService.findOneField.mockResolvedValue({
                id: '1',
                phone: '79000000000',
                password: bcrypt.hashSync('secret', 6),
            });

            await expect(service.validateUser('79000000000', 'wrong')).resolves.toBeNull();
        });
    });

    describe('login', () => {
        it('signs a token with the phone and id', async () => {
            jwtService.sign.mockReturnValue('token');

            await expect(service.login({ id: '1', phone: '79000000000' } as any)).resolves.toEqual({
                access_token: 'token',
            });
            expect(jwtService.sign).toHaveBeenCalledWith({
                phone: '79000000000',
                id: '1',
            });
        });
    });

    describe('getToketPayload', () => {
        it('decodes the token', () => {
            service.getToketPayload('token');

            expect(jwtService.decode).toHaveBeenCalledWith('token');
        });
    });
});
