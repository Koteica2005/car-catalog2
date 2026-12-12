import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import path from 'node:path';
import type { CarRow, CarSort } from './cars.types.js';

export interface CarFilters {
  q?: string;
  brandId?: number;
  yearFrom?: number;
  yearTo?: number;
  minPrice?: number;
  maxPrice?: number;
  engine?: string;
  sort?: CarSort;
  page: number;
  limit: number;
}

@Injectable()
export class CarsService implements OnModuleDestroy {
  private readonly db: Database.Database;

  constructor() {
    const databasePath =
      process.env.DATABASE_PATH ??
      path.resolve(process.cwd(), '..', 'var', 'data.db');
    this.db = new Database(databasePath, { readonly: true, fileMustExist: true });
  }

  onModuleDestroy(): void {
    this.db.close();
  }

  findBrands() {
    return this.db
      .prepare(
        `SELECT b.id, b.name, b.country, COUNT(c.id) AS carCount
         FROM brand b
         LEFT JOIN car c ON c.brand_id = b.id
         GROUP BY b.id, b.name, b.country
         ORDER BY b.name`,
      )
      .all();
  }

  findAll(filters: CarFilters) {
    const conditions: string[] = [];
    const params: Record<string, string | number> = {};

    if (filters.q) {
      conditions.push(
        '(c.model LIKE @q OR b.name LIKE @q OR b.country LIKE @q OR c.engine LIKE @q)',
      );
      params.q = `%${filters.q}%`;
    }
    if (filters.brandId) {
      conditions.push('b.id = @brandId');
      params.brandId = filters.brandId;
    }
    if (filters.yearFrom) {
      conditions.push('c.year >= @yearFrom');
      params.yearFrom = filters.yearFrom;
    }
    if (filters.yearTo) {
      conditions.push('c.year <= @yearTo');
      params.yearTo = filters.yearTo;
    }
    if (filters.minPrice) {
      conditions.push('c.price >= @minPrice');
      params.minPrice = filters.minPrice;
    }
    if (filters.maxPrice) {
      conditions.push('c.price <= @maxPrice');
      params.maxPrice = filters.maxPrice;
    }
    if (filters.engine) {
      conditions.push('c.engine LIKE @engine');
      params.engine = `%${filters.engine}%`;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy: Record<CarSort, string> = {
      newest: 'c.year DESC, c.id DESC',
      oldest: 'c.year ASC, c.id ASC',
      price_asc: 'c.price ASC, c.id ASC',
      price_desc: 'c.price DESC, c.id DESC',
      name: 'b.name ASC, c.model ASC',
    };

    const countRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM car c
         JOIN brand b ON b.id = c.brand_id
         ${where}`,
      )
      .get(params) as { total: number };

    const offset = (filters.page - 1) * filters.limit;
    const rows = this.db
      .prepare(
        `SELECT c.id, c.model, c.year, c.engine, c.price, c.description,
                c.brand_id AS brandId, b.name AS brand, b.country
         FROM car c
         JOIN brand b ON b.id = c.brand_id
         ${where}
         ORDER BY ${orderBy[filters.sort ?? 'newest']}
         LIMIT @limit OFFSET @offset`,
      )
      .all({ ...params, limit: filters.limit, offset }) as CarRow[];

    return {
      data: rows,
      meta: {
        total: countRow.total,
        page: filters.page,
        limit: filters.limit,
        totalPages: Math.ceil(countRow.total / filters.limit),
      },
    };
  }

  findOne(id: number): CarRow | undefined {
    return this.db
      .prepare(
        `SELECT c.id, c.model, c.year, c.engine, c.price, c.description,
                c.brand_id AS brandId, b.name AS brand, b.country
         FROM car c
         JOIN brand b ON b.id = c.brand_id
         WHERE c.id = ?`,
      )
      .get(id) as CarRow | undefined;
  }

  getStats() {
    return this.db
      .prepare(
        `SELECT COUNT(*) AS totalCars,
                (SELECT COUNT(*) FROM brand) AS totalBrands,
                MIN(c.price) AS minPrice,
                MAX(c.price) AS maxPrice,
                MIN(c.year) AS minYear,
                MAX(c.year) AS maxYear
         FROM car c
         JOIN brand b ON b.id = c.brand_id`,
      )
      .get();
  }
}
