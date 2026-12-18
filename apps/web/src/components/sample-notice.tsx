export function SampleNotice({ children }: { children?: React.ReactNode }) {
  return <aside className="sample-notice" aria-label="اطلاعیهٔ محیط نمونه">
    <span className="notice-dot" aria-hidden="true" />
    <strong>نسخهٔ نمایشی</strong>
    <span>{children ?? 'همهٔ محصولات، تصاویر و قیمت‌ها ساختگی‌اند؛ موجودی، خرید و خدمات واقعی در دسترس نیست.'}</span>
  </aside>;
}
