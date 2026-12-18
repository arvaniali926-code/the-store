import type { Metadata } from 'next';
import { AdminSupplierPanel } from '@/components/admin-supplier-panel';

export const metadata: Metadata = { title: 'مدیریت تأمین‌کنندگان', robots: { index: false, follow: false } };

export default function AdminSuppliersPage() { return <AdminSupplierPanel />; }
