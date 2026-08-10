import { ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { IsNotEmpty, MinLength } from 'class-validator';
import { CustomValidationPipe } from './validation.pipe';

class TestDto {
    @IsNotEmpty({ message: 'phone is required' })
    phone: string;

    @MinLength(6, { message: 'password is too short' })
    password: string;
}

describe('CustomValidationPipe', () => {
    let pipe: CustomValidationPipe;

    const metadata = (metatype: any): ArgumentMetadata => ({
        type: 'body',
        metatype,
        data: '',
    });

    beforeEach(() => {
        pipe = new CustomValidationPipe();
    });

    it('returns the value unchanged when there is no metatype', async () => {
        const value = { phone: '' };

        await expect(pipe.transform(value, metadata(undefined))).resolves.toBe(value);
    });

    it.each([String, Boolean, Number, Array, Object])(
        'skips validation for the primitive type %p',
        async (metatype) => {
            await expect(pipe.transform('value', metadata(metatype))).resolves.toBe('value');
        },
    );

    it('returns the value when the object is valid', async () => {
        const value = { phone: '79000000000', password: 'secret1' };

        await expect(pipe.transform(value, metadata(TestDto))).resolves.toBe(value);
    });

    it('throws a bad request with one message per invalid property', async () => {
        const value = { phone: '', password: '123' };

        await expect(pipe.transform(value, metadata(TestDto))).rejects.toBeInstanceOf(
            BadRequestException,
        );

        try {
            await pipe.transform(value, metadata(TestDto));
        } catch (err) {
            expect((err as BadRequestException).getResponse()).toEqual({
                phone: 'phone is required',
                password: 'password is too short',
            });
        }
    });
});
