import type { Metadata } from 'next';
import './globals.css';
import { SampleNotice } from '@/components/sample-notice';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: {
    default: 'فروشگاه لپ‌تاپ | کاتالوگ نمونه',
    template: '%s | فروشگاه لپ‌تاپ نمونه',
  },
  description: 'نمونهٔ فنی کاتالوگ فارسی لپ‌تاپ با داده‌های ساختگی؛ فاقد موجودی، خرید و خدمات واقعی.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>
    <a className="skip-link" href="#main">پرش به محتوای اصلی</a>
    <SampleNotice />
    <SiteHeader />
    <main id="main" className="main-content">{children}</main>
    <SiteFooter />
  </body></html>;
}
