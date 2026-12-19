export interface MoneyView {
  amount: string;
  currency: 'IRR';
  unit: 'RIAL';
  scale: 0;
  display: {
    amount: string;
    unit: 'TOMAN';
    exact: true;
    factor: { numerator: 1; denominator: 10 };
  };
}

export interface CatalogMedia {
  url: string;
  alt: string;
  width: number;
  height: number;
  isPrimary: boolean;
  sortOrder: number;
}

export interface PublicSpecification {
  key: string;
  label: string;
  group: string;
  value: string | null;
  unit: string | null;
  verified: boolean;
}

export type PublicAvailability = 'READY_TO_SHIP' | 'ORDERABLE' | 'OUT_OF_STOCK' | 'STALE' | 'UNKNOWN';

export interface PublicVariant {
  id: string;
  availability: PublicAvailability;
  label: string;
  partNumber: string | null;
  isDefault: boolean;
  price: MoneyView | null;
  specifications: PublicSpecification[];
  media: CatalogMedia[];
}

export interface PublicProduct {
  slug: string;
  title: string;
  modelName: string;
  shortDescription: string;
  description: string;
  seo: { title: string; description: string };
  brand: { name: string; slug: string };
  category: { name: string; slug: string };
  priceRange: { min: MoneyView; max: MoneyView } | null;
  availability: PublicAvailability;
  variants: PublicVariant[];
  media: CatalogMedia[];
  dataNotice: string;
  publishedAt: string | null;
}

export interface ProductListResponse {
  items: PublicProduct[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  filters?: { q: string; brand: string | null; category: string | null; sort: string };
  dataNotice?: string;
  serviceUnavailable?: boolean;
}

export interface PublicBrand {
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent: { name: string; slug: string } | null;
  productCount: number;
}

export interface PublicSpecificationFilter {
  key: string;
  label: string;
  groupKey: string;
  valueType: 'TEXT' | 'INTEGER' | 'DECIMAL' | 'BOOLEAN' | 'ENUM';
  unitCode: string | null;
  options: string[];
}

export interface SpecificationFiltersResponse {
  items: PublicSpecificationFilter[];
}
