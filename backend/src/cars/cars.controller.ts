import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { CarsService, type CarFilters } from './cars.service.js';
import type { CarSort } from './cars.types.js';

@Controller('api/cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Get('stats')
  getStats() {
    return this.carsService.getStats();
  }

  @Get('brands')
  getBrands() {
    return this.carsService.findBrands();
  }

  @Get()
  findAll(@Query() query: Record<string, string | undefined>) {
    const limit = this.positiveInt(query.limit, 12, 100);
    const page = this.positiveInt(query.page, 1);
    const filters: CarFilters = {
      q: query.q?.trim() || undefined,
      brandId: this.optionalInt(query.brandId),
      yearFrom: this.optionalInt(query.yearFrom),
      yearTo: this.optionalInt(query.yearTo),
      minPrice: this.optionalInt(query.minPrice),
      maxPrice: this.optionalInt(query.maxPrice),
      engine: query.engine?.trim() || undefined,
      sort: this.parseSort(query.sort),
      page,
      limit,
    };
    return this.carsService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    const car = this.carsService.findOne(id);
    if (!car) {
      throw new NotFoundException(`Car ${id} not found`);
    }
    return car;
  }

  private optionalInt(value?: string): number | undefined {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : undefined;
  }

  private positiveInt(value: string | undefined, fallback: number, max?: number) {
    const parsed = this.optionalInt(value);
    if (!parsed || parsed < 1) return fallback;
    return max ? Math.min(parsed, max) : parsed;
  }

  private parseSort(value?: string): CarSort {
    const allowed: CarSort[] = [
      'newest',
      'oldest',
      'price_asc',
      'price_desc',
      'name',
    ];
    return allowed.includes(value as CarSort) ? (value as CarSort) : 'newest';
  }
}
