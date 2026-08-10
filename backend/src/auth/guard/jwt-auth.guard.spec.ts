import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
    let reflector: { getAllAndOverride: jest.Mock };
    let guard: JwtAuthGuard;

    const createContext = (parentTypeName: string, req: any = {}): ExecutionContext =>
        ({
            getHandler: () => jest.fn(),
            getClass: () => class {},
            getArgs: () => [
                undefined,
                undefined,
                { req },
                { parentType: { name: parentTypeName } },
            ],
            getType: () => 'graphql',
        } as unknown as ExecutionContext);

    beforeEach(() => {
        reflector = { getAllAndOverride: jest.fn() };
        guard = new JwtAuthGuard(reflector as unknown as Reflector);
    });

    it('allows public handlers without authentication', () => {
        reflector.getAllAndOverride.mockReturnValue(true);

        expect(guard.canActivate(createContext('Query'))).toBe(true);
    });

    it('allows subscriptions because jwt is not used for them', () => {
        reflector.getAllAndOverride.mockReturnValue(false);

        expect(guard.canActivate(createContext('Subscription'))).toBe(true);
    });

    it('falls back to passport for protected operations', () => {
        reflector.getAllAndOverride.mockReturnValue(false);
        const superCanActivate = jest
            .spyOn(AuthGuard('jwt').prototype as any, 'canActivate')
            .mockReturnValue(true);

        expect(guard.canActivate(createContext('Query'))).toBe(true);
        expect(superCanActivate).toHaveBeenCalled();

        superCanActivate.mockRestore();
    });

    it('reads the request from the graphql context', () => {
        const req = { headers: {} };

        expect(guard.getRequest(createContext('Query', req))).toBe(req);
    });
});
