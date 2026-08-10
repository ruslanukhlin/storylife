import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { LocalStrategy } from './local.strategy';

describe('LocalStrategy', () => {
    let authService: { validateUser: jest.Mock };
    let strategy: LocalStrategy;

    beforeEach(() => {
        authService = { validateUser: jest.fn() };
        strategy = new LocalStrategy(authService as unknown as AuthService);
    });

    it('returns the validated user', async () => {
        const user = { id: '1', phone: '79000000000' };
        authService.validateUser.mockResolvedValue(user);

        await expect(strategy.validate('79000000000', 'secret')).resolves.toBe(user);
        expect(authService.validateUser).toHaveBeenCalledWith('79000000000', 'secret');
    });

    it('rejects invalid credentials', async () => {
        authService.validateUser.mockResolvedValue(null);

        await expect(strategy.validate('79000000000', 'wrong')).rejects.toBeInstanceOf(
            UnauthorizedException,
        );
    });
});
