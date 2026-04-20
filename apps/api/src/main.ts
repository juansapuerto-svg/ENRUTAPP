import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS
  app.enableCors({
    origin: ['http://localhost:4200', 'http://localhost'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Prefijo global de la API
  app.setGlobalPrefix('api');

  // Pipes globales — validación automática de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Filtro global de excepciones
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Interceptor de transformación de respuestas
  app.useGlobalInterceptors(new TransformInterceptor());

  // ClassSerializer para @Exclude() en entidades
  app.useGlobalInterceptors(
    new ClassSerializerInterceptor(app.get(Reflector)),
  );

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('EnRutApp API')
    .setDescription('API de gestión de operaciones de transporte de carga — EnRutApp')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Autenticación')
    .addTag('Superadmin — Empresas')
    .addTag('Usuarios')
    .addTag('Conductores')
    .addTag('Vehículos')
    .addTag('Clientes')
    .addTag('Viajes')
    .addTag('Tracking GPS')
    .addTag('Novedades (Incidents)')
    .addTag('Notificaciones')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`\n🚀 EnRutApp API corriendo en: http://localhost:${port}`);
  console.log(`📚 Swagger Docs:              http://localhost:${port}/api/docs`);
}

bootstrap();
