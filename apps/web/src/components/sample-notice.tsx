export function SampleNotice({ children }: { children?: React.ReactNode }) {
  return <div className="sample-notice" role="note">
    <span className="notice-dot" aria-hidden="true" />
    <strong>نسخهٔ نمایشی</strong>
    <span>{children ?? 'همهٔ محصولات، تصاویر و قیمت‌ها ساختگی‌اند؛ موجودی، خرید و خدمات واقعی در دسترس نیست.'}</span>
  </div>;
}
