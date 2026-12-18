import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminLoginForm } from '@/components/admin-login-form';

export const metadata: Metadata = { title: 'ورود مدیر آزمایشی', robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return <div className="shell page-shell admin-login-shell">
    <div className="admin-login-card">
      <span className="brand-mark admin-login-mark" aria-hidden="true">◈</span>
      <span className="eyebrow">مدیریت کاتالوگ · محیط محلی</span>
      <h1>ورود مدیر آزمایشی</h1>
      <p className="login-lede">این حساب فقط برای نمونهٔ محلی است. احراز هویت با نشست HttpOnly، کنترل نقش و CSRF انجام می‌شود.</p>
      <div className="demo-credentials"><strong>حساب seed آزمایشی</strong><span><bdi>catalog@example.test</bdi></span><small>گذرواژه را از <code>DEMO_ADMIN_PASSWORD</code> بگیرید؛ مقدار محلی پیش‌فرض در README آمده است.</small></div>
      <AdminLoginForm />
      <Link className="text-link login-back" href="/">بازگشت به کاتالوگ عمومی <span aria-hidden="true">←</span></Link>
    </div>
  </div>;
}
