import { DocumentBuilder } from '@nestjs/swagger';

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('API do Auri Motion')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
}
