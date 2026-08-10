import { NestFactory } from '@nestjs/core';
import { useContainer } from 'class-validator';
import { AppModule } from './app.module';
import { CustomValidationPipe } from './pipe/validation.pipe';
import * as bodyParser from 'body-parser';
import { getCorsOrigins, getJwtSecret } from './config/security.config';

async function bootstrap() {
    getJwtSecret();

    const app = await NestFactory.create(AppModule, { cors: { origin: getCorsOrigins() } });
    app.useGlobalPipes(new CustomValidationPipe());
    useContainer(app.select(AppModule), { fallbackOnErrors: true });
    app.use(bodyParser.json({ limit: process.env.BODY_LIMIT ?? '25mb' }));
    app.use(bodyParser.urlencoded({ limit: process.env.BODY_LIMIT ?? '25mb', extended: true }));
    await app.listen(5000);
}

bootstrap();
