import type { Metadata } from 'next';
import { AdminCatalogPanel } from '@/components/admin-catalog-panel';

export const metadata: Metadata = { title: 'مدیریت کاتالوگ نمونه', robots: { index: false, follow: false } };

export default function AdminCatalogPage() {
  return <AdminCatalogPanel />;
}
