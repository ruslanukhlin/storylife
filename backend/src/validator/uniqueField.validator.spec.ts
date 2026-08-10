import { Test, TestingModule } from '@nestjs/testing';
import { ValidationArguments } from 'class-validator';
import { UserService } from '../user/user.service';
import { UniqueFieldUser } from './uniqueField.validator';

describe('UniqueFieldUser', () => {
    let validator: UniqueFieldUser;
    let userService: { findOneField: jest.Mock };

    const args = { property: 'phone' } as ValidationArguments;

    beforeEach(async () => {
        userService = { findOneField: jest.fn() };

        const module: TestingModule = await Test.createTestingModule({
            providers: [UniqueFieldUser, { provide: UserService, useValue: userService }],
        }).compile();

        validator = module.get<UniqueFieldUser>(UniqueFieldUser);
    });

    it('passes when no user owns the value', async () => {
        userService.findOneField.mockResolvedValue(null);

        await expect(validator.validate('79000000000', args)).resolves.toBe(true);
        expect(userService.findOneField).toHaveBeenCalledWith('79000000000', 'phone');
    });

    it('fails when the value is already taken', async () => {
        userService.findOneField.mockResolvedValue({ id: '1' });

        await expect(validator.validate('79000000000', args)).resolves.toBe(false);
    });

    it('names the conflicting property in the default message', () => {
        expect(validator.defaultMessage(args)).toBe('phone is register');
    });
});
