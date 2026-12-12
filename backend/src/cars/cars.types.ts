export type CarSort =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc'
  | 'name';

export interface CarRow {
  id: number;
  brand: string;
  country: string;
  model: string;
  year: number;
  engine: string;
  price: number;
  description: string | null;
  brandId: number;
}
