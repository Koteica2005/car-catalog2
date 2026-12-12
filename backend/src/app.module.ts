import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CarsModule } from './cars/cars.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), CarsModule],
})
export class AppModule {}
