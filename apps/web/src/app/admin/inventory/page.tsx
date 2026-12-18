import type { Metadata } from 'next';
import { AdminInventoryPanel } from '@/components/admin-inventory-panel';

export const metadata: Metadata = { title: 'مدیریت موجودی', robots: { index: false, follow: false } };

export default function AdminInventoryPage() { return <AdminInventoryPanel />; }
