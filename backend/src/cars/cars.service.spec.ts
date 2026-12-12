import { describe, expect, it, afterEach } from 'vitest';
import { CarsService } from './cars.service.js';

describe('CarsService', () => {
  const services: CarsService[] = [];

  afterEach(() => {
    services.forEach((service) => service.onModuleDestroy());
  });

  it('filters cars and returns pagination metadata', () => {
    const service = new CarsService();
    services.push(service);

    const result = service.findAll({
      q: 'Skoda',
      page: 1,
      limit: 12,
      sort: 'newest',
    });

    expect(result.meta.total).toBe(2);
    expect(result.data).toHaveLength(2);
    expect(result.data.every((car) => car.brand === 'Skoda')).toBe(true);
  });

  it('returns a car by id and brand totals', () => {
    const service = new CarsService();
    services.push(service);

    expect(service.findOne(1)?.model).toBe('Yeti');
    expect(service.findBrands()).toHaveLength(2);
  });
});
