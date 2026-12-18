/*
 * Design-only prototype. Data is fictional; there are no API, account, supplier,
 * carrier or payment integrations. State lives only in memory and resets on refresh.
 */
const products = [
  {
    id: 'sample-a14', brand: 'برند آزمایشی آ', name: 'لپ‌تاپ ۱۴ اینچ — مدل آزمایشی A',
    code: 'DEMO-A14', use: 'روزمره', cpu: 'پردازنده نمونه سری A', gpu: 'گرافیک نمونه مجتمع', ram: '۱۶ گیگابایت نمونه', storage: '۵۱۲ گیگابایت نمونه', screen: '۱۴ اینچ نمونه',
    price: 68900000, availability: 'موجود در فروشگاه · نمونه', availabilityType: 'own', availabilitySource: 'انبار فروشگاه · مقدار ساختگی', availabilityDetail: 'موجودی فیزیکی فروشگاه در داده ساختگی از گزارش تأمین‌کننده جداست.', warranty: 'ضمانت آزمایشی · غیرواقعی', art: 'art-violet', label: 'سبک و متعادل'
  },
  {
    id: 'sample-g16', brand: 'برند آزمایشی ب', name: 'لپ‌تاپ ۱۶ اینچ — مدل آزمایشی G',
    code: 'DEMO-G16', use: 'بازی', cpu: 'پردازنده نمونه سری G', gpu: 'گرافیک نمونه مستقل', ram: '۳۲ گیگابایت نمونه', storage: '۱ ترابایت نمونه', screen: '۱۶ اینچ نمونه',
    price: 112900000, availability: 'گزارش تأمین‌کننده · تأییدنشده · نمونه', availabilityType: 'supplier-reported', availabilitySource: 'گزارش ساختگی تأمین‌کننده', availabilityDetail: 'گزارش نمونه نه تأیید موجودی فروشگاه است و نه دریافت یا تخصیص کالا.', warranty: 'شرایط ضمانت نمونه', art: 'art-copper', label: 'توان گرافیکی نمونه'
  },
  {
    id: 'sample-c15', brand: 'برند آزمایشی پ', name: 'لپ‌تاپ ۱۵ اینچ — مدل آزمایشی C',
    code: 'DEMO-C15', use: 'طراحی', cpu: 'پردازنده نمونه سری C', gpu: 'گرافیک نمونه Creator', ram: '۳۲ گیگابایت نمونه', storage: '۱ ترابایت نمونه', screen: '۱۵ اینچ نمونه',
    price: 97900000, availability: 'موجودی نامعلوم · گزارش کهنه · نمونه', availabilityType: 'stale', availabilitySource: 'گزارش ساختگی با زمان ساختگی', availabilityDetail: 'داده کهنه یا نامطمئن است؛ موجودی باید دوباره استعلام شود و خرید قطعی مجاز نیست.', warranty: 'ضمانت نمونه و غیرواقعی', art: 'art-blue', label: 'نمایشگر نمونه'
  },
  {
    id: 'sample-s13', brand: 'برند آزمایشی ت', name: 'لپ‌تاپ ۱۳ اینچ — مدل آزمایشی S',
    code: 'DEMO-S13', use: 'دانشجویی', cpu: 'پردازنده نمونه سری S', gpu: 'گرافیک نمونه مجتمع', ram: '۱۶ گیگابایت نمونه', storage: '۵۱۲ گیگابایت نمونه', screen: '۱۳ اینچ نمونه',
    price: 58900000, availability: 'موجود در فروشگاه · نمونه', availabilityType: 'own', availabilitySource: 'انبار فروشگاه · مقدار ساختگی', availabilityDetail: 'موجودی فیزیکی فروشگاه در داده ساختگی از گزارش تأمین‌کننده جداست.', warranty: 'ضمانت آزمایشی · غیرواقعی', art: 'art-mint', label: 'وزن کم · نمونه'
  },
  {
    id: 'sample-p15', brand: 'برند آزمایشی ث', name: 'لپ‌تاپ ۱۵ اینچ — مدل آزمایشی P',
    code: 'DEMO-P15', use: 'برنامه‌نویسی', cpu: 'پردازنده نمونه سری P', gpu: 'گرافیک نمونه مجتمع', ram: '۳۲ گیگابایت نمونه', storage: '۱ ترابایت نمونه', screen: '۱۵ اینچ نمونه',
    price: 89900000, availability: 'تأییدشده نزد تأمین‌کننده · نمونه', availabilityType: 'supplier-verified', availabilitySource: 'تأمین‌کننده نمونه · وضعیت ساختگی', availabilityDetail: 'گزارش نمونه تأیید شده اما کالا در موجودی فیزیکی فروشگاه نیست؛ مقدار/زمان هم ساختگی است.', warranty: 'ضمانت آزمایشی · غیرواقعی', art: 'art-rose', label: 'چندوظیفگی · نمونه'
  },
  {
    id: 'sample-r14', brand: 'برند آزمایشی ج', name: 'لپ‌تاپ ۱۴ اینچ — مدل آزمایشی R',
    code: 'DEMO-R14', use: 'روزمره', cpu: 'پردازنده نمونه سری R', gpu: 'گرافیک نمونه مجتمع', ram: '۱۶ گیگابایت نمونه', storage: '۵۱۲ گیگابایت نمونه', screen: '۱۴ اینچ نمونه',
    price: 74900000, availability: 'اختصاص‌یافته از تأمین‌کننده · دریافت‌نشده · نمونه', availabilityType: 'supplier-allocated', availabilitySource: 'تخصیص ساختگی تأمین‌کننده', availabilityDetail: 'تخصیص گزارش‌شده به معنی دریافت، شمارش یا موجودی فیزیکی فروشگاه نیست.', warranty: 'ضمانت آزمایشی · غیرواقعی', art: 'art-violet', label: 'تخصیص نمونه'
  }
];

const formatToman = (amount) => new Intl.NumberFormat('fa-IR').format(amount);
const formatCount = (amount) => new Intl.NumberFormat('fa-IR').format(amount);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const getProduct = (id) => products.find((item) => item.id === id) || products[0];

const state = {
  view: 'home', query: '', usecase: '', sort: 'recommended', filtersOpen: false,
  filters: { ownOnly: false, maxPrice: 140, brands: new Set() },
  favorites: new Set(), compare: new Set(), cart: new Map(), guideUse: '', guideBudget: 90
};
const app = document.getElementById('app');
const toast = document.getElementById('toast');
let toastTimer;

function productArt(product, extraClass = '') {
  return `<div class="product-art ${product.art} ${extraClass}" role="img" aria-label="تصویرسازی آزمایشی لپ‌تاپ؛ محصول واقعی نیست">
    <span class="art-label">تصویرسازی نمونه</span>
    <div class="mini-device"><div class="mini-screen"><span class="screen-glow"></span><span class="screen-line line-a"></span><span class="screen-line line-b"></span><span class="screen-orbit"></span></div><div class="mini-base"></div><div class="mini-shadow"></div></div>
  </div>`;
}

function availabilityClass(type) {
  if (type === 'own') return 'status-own';
  if (type.startsWith('supplier')) return 'status-supplier';
  return 'status-check';
}

function productCard(product) {
  const favorite = state.favorites.has(product.id);
  const compared = state.compare.has(product.id);
  return `<article class="product-card">
    <div class="product-card-top">
      ${productArt(product)}
      <span class="product-pill ${availabilityClass(product.availabilityType)}"><i aria-hidden="true"></i>${escapeHTML(product.availability)}</span>
      <div class="card-icon-actions">
        <button class="round-action ${favorite ? 'is-selected' : ''}" type="button" data-action="favorite" data-id="${product.id}" aria-label="${favorite ? 'حذف از' : 'افزودن به'} علاقه‌مندی‌ها: ${escapeHTML(product.name)}" aria-pressed="${favorite}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 5.8a4.8 4.8 0 0 0-6.8 0L12 7.3l-1.5-1.5a4.8 4.8 0 0 0-6.8 6.8l1.5 1.5L12 21l6.8-6.9 1.5-1.5a4.8 4.8 0 0 0 0-6.8Z"/></svg>
        </button>
        <button class="round-action ${compared ? 'is-selected' : ''}" type="button" data-action="compare-toggle" data-id="${product.id}" aria-label="${compared ? 'حذف از' : 'افزودن به'} مقایسه: ${escapeHTML(product.name)}" aria-pressed="${compared}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16M18 4v16M9 8h6M9 12h6M9 16h6"/></svg>
        </button>
      </div>
    </div>
    <div class="product-card-body">
      <div class="product-brand-row"><span>${escapeHTML(product.brand)}</span><span class="demo-chip">آزمایشی</span></div>
      <button class="product-title" type="button" data-action="open-product" data-id="${product.id}">${escapeHTML(product.name)}</button>
      <p class="product-code">کد نمایشی <bdi>${escapeHTML(product.code)}</bdi></p>
      <div class="product-specs"><span>${escapeHTML(product.cpu)}</span><span>${escapeHTML(product.ram)}</span></div>
      <div class="product-price-row"><div><span class="price-caption">قیمت نمونه</span><strong class="product-price">${formatToman(product.price)} <small>تومان</small></strong></div><span class="demo-pill">ساختگی</span></div>
      <p class="product-warranty">${escapeHTML(product.warranty)}</p>
      <button class="button button-primary card-cta" type="button" data-action="open-product" data-id="${product.id}">مشاهده جزئیات <span aria-hidden="true">←</span></button>
    </div>
  </article>`;
}

function sectionHeading(kicker, title, body = '', action = '') {
  return `<div class="section-heading"><div><span class="eyebrow">${kicker}</span><h2>${title}</h2>${body ? `<p>${body}</p>` : ''}</div>${action}</div>`;
}

function homeView() {
  const featured = products.slice(0, 4);
  return `<section class="hero-grid">
      <div class="hero-copy">
        <span class="eyebrow eyebrow-light"><span class="eyebrow-spark"></span>طراحی‌شده برای انتخاب دقیق</span>
        <h1>انتخابی مطمئن،<br><em>از مشخصات شروع می‌شود.</em></h1>
        <p class="hero-lede">مدل‌ها را بر اساس کاربرد و بودجه پیدا کنید؛ موجودی، قیمت و شرایط تأمین باید روشن و قابل بررسی باشند.</p>
        <div class="hero-actions"><button class="button button-light" type="button" data-view="store">دیدن لپ‌تاپ‌های نمونه <span aria-hidden="true">←</span></button><button class="button button-ghost-light" type="button" data-view="guide">شروع راهنمای انتخاب</button></div>
        <div class="hero-note"><span class="hero-note-icon">✳</span><span>این نمونه فقط زبان بصری را نمایش می‌دهد.<b> همه محصولات و اعداد ساختگی‌اند.</b></span></div>
      </div>
      <div class="hero-art" role="img" aria-label="تصویرسازی تزئینی لپ‌تاپ آزمایشی؛ محصول واقعی نیست">
        <div class="hero-orbit orbit-one"></div><div class="hero-orbit orbit-two"></div><div class="hero-glow"></div>
        <div class="hero-device"><div class="hero-screen"><div class="screen-topline"><span></span><span></span><span></span></div><div class="screen-visual"><div class="visual-sphere"></div><div class="visual-panel"></div><div class="visual-text-lines"><i></i><i></i><i></i></div></div></div><div class="hero-hinge"></div><div class="hero-base"><div class="hero-keyboard"></div><div class="hero-trackpad"></div></div></div>
        <div class="hero-float-card float-spec"><span class="float-icon">01</span><span><small>شناسه مدل</small><b>DEMO · آزمایشی</b></span></div>
        <div class="hero-float-card float-status"><span class="float-check">✓</span><span><small>وضعیت کالا</small><b>شفاف و زمان‌دار</b></span></div>
        <span class="hero-coordinate">DESIGN STUDY / 01</span>
      </div>
    </section>

    <section class="category-section">
      ${sectionHeading('انتخاب مسیر', 'اول از همه، برای چه کاری؟', 'دسته‌ها در این نمونه فقط برای نمایش تجربه انتخاب هستند.')}
      <div class="category-grid">
        <button class="category-tile" data-action="usecase" data-use="روزمره"><span class="category-icon icon-sun">◌</span><b>کار روزمره</b><small>سبک، ساده، قابل‌اتکا</small><span class="tile-arrow">←</span></button>
        <button class="category-tile" data-action="usecase" data-use="دانشجویی"><span class="category-icon icon-book">▤</span><b>دانشجویی</b><small>قابل‌حمل و متعادل</small><span class="tile-arrow">←</span></button>
        <button class="category-tile" data-action="usecase" data-use="طراحی"><span class="category-icon icon-pen">✳</span><b>طراحی و تدوین</b><small>نمایشگر و گرافیک</small><span class="tile-arrow">←</span></button>
        <button class="category-tile" data-action="usecase" data-use="بازی"><span class="category-icon icon-game">⌘</span><b>بازی</b><small>توان و خنک‌کاری</small><span class="tile-arrow">←</span></button>
        <button class="category-tile" data-action="usecase" data-use="برنامه‌نویسی"><span class="category-icon icon-code">{ }</span><b>برنامه‌نویسی</b><small>چندوظیفگی و حافظه</small><span class="tile-arrow">←</span></button>
      </div>
    </section>

    <section class="featured-section">
      ${sectionHeading('گزیده آزمایشی', 'چند مدل برای دیدن تجربه کارت محصول', 'نام‌ها، مشخصات و قیمت‌ها واقعی نیستند.', '<button class="text-link" data-view="store">همه مدل‌های نمونه <span aria-hidden="true">←</span></button>')}
      <div class="product-grid">${featured.map(productCard).join('')}</div>
    </section>

    <section class="trust-panel">
      <div class="trust-panel-intro"><span class="eyebrow eyebrow-light">طراحی برای اعتماد</span><h2>وضعیت کالا،<br>بخشی از تصمیم است.</h2><p>موجودی فروشگاه با موجودی گزارش‌شده تأمین‌کننده یکی نیست. در تجربه نهایی، هر وضعیت باید با متن روشن و زمان به‌روزرسانی نمایش داده شود.</p><button class="button button-outline-light" data-view="store">دیدن نمونه وضعیت‌ها</button></div>
      <div class="trust-points"><div><span>01</span><b>موجود در فروشگاه</b><p>موجودی فیزیکی فروشگاه؛ در نمونه مقدار ساختگی است.</p></div><div><span>02</span><b>گزارش تأمین‌کننده</b><p>فقط گزارش است؛ تأیید یا دریافت فروشگاه محسوب نمی‌شود.</p></div><div><span>03</span><b>تأییدشده نزد تأمین‌کننده</b><p>کالا هنوز در موجودی فیزیکی فروشگاه نیست.</p></div><div><span>04</span><b>اختصاص‌یافته، دریافت‌نشده</b><p>تخصیص تأمین‌کننده را با کالای تحویل‌شده اشتباه نگیرید.</p></div><div><span>05</span><b>داده کهنه یا نامعلوم</b><p>نیازمند استعلام دوباره؛ خرید قطعی در این وضعیت مجاز نیست.</p></div></div>
    </section>

    <section class="guide-banner">
      <div class="guide-mark" aria-hidden="true"><span>⌁</span><i></i><i></i></div>
      <div><span class="eyebrow">راهنمای انتخاب</span><h2>از نیاز خود شروع کنید، نه از فهرست مشخصات.</h2><p>یک مسیر کوتاه برای تعیین بودجه و کاربری؛ پیشنهاد نهایی هنوز آزمایشی است.</p></div>
      <button class="button button-primary" data-view="guide">شروع راهنما <span aria-hidden="true">←</span></button>
    </section>

    <section class="editorial-section">
      ${sectionHeading('یادداشت طراحی', 'اطلاعات کمتر، اما مفیدتر', 'در نسخه واقعی، محتوای آموزشی باید منبع و تاریخ بازبینی داشته باشد.')}
      <div class="editorial-card"><div class="editorial-number">01</div><div><span class="eyebrow">مقاله نمونه · ساختگی</span><h3>چطور مشخصات لپ‌تاپ را به زبان کار روزمره بخوانیم؟</h3><p>نمونه‌ای برای سنجش تراکم تیتر و متن فارسی؛ محتوای فنی واقعی نیست.</p></div><button class="round-arrow" type="button" data-view="support" aria-label="مشاهده صفحه راهنما">←</button></div>
    </section>`;
}

function visibleProducts() {
  let result = products.filter((product) => {
    const query = state.query.trim().toLocaleLowerCase('fa');
    const searchable = `${product.name} ${product.brand} ${product.code} ${product.use} ${product.cpu} ${product.gpu}`.toLocaleLowerCase('fa');
    const matchesQuery = !query || searchable.includes(query);
    const matchesUse = !state.usecase || product.use === state.usecase;
    const matchesBrand = !state.filters.brands.size || state.filters.brands.has(product.brand);
    const matchesOwn = !state.filters.ownOnly || product.availabilityType === 'own';
    const matchesBudget = product.price <= state.filters.maxPrice * 1000000;
    return matchesQuery && matchesUse && matchesBrand && matchesOwn && matchesBudget;
  });
  if (state.sort === 'low') result = result.slice().sort((a,b) => a.price - b.price);
  if (state.sort === 'high') result = result.slice().sort((a,b) => b.price - a.price);
  return result;
}

function storeView() {
  const current = visibleProducts();
  const hasSearch = Boolean(state.query || state.usecase);
  const mobileFilterDialog = state.filtersOpen && window.matchMedia('(max-width: 767px)').matches;
  const filterCount = state.filters.brands.size + Number(state.filters.ownOnly) + Number(state.filters.maxPrice < 140) + Number(Boolean(state.usecase));
  const brandFilters = [...new Set(products.map((product) => product.brand))].map((brand) => `<label class="check-row"><input type="checkbox" data-filter-brand="${escapeHTML(brand)}" ${state.filters.brands.has(brand) ? 'checked' : ''}><span>${escapeHTML(brand)}</span><small>${formatCount(products.filter((p)=>p.brand===brand).length)}</small></label>`).join('');
  const activeChips = [
    ...[...state.filters.brands].map((brand)=>`<button class="filter-chip" data-action="clear-brand" data-brand="${escapeHTML(brand)}">${escapeHTML(brand)} <span>×</span></button>`),
    state.filters.ownOnly ? '<button class="filter-chip" data-action="clear-own">فقط موجود در فروشگاه <span>×</span></button>' : '',
    state.filters.maxPrice < 140 ? `<button class="filter-chip" data-action="clear-budget">تا ${formatCount(state.filters.maxPrice)} میلیون تومان <span>×</span></button>` : '',
    state.usecase ? `<button class="filter-chip" data-action="clear-usecase">${escapeHTML(state.usecase)} <span>×</span></button>` : ''
  ].filter(Boolean).join('');
  return `<div class="page-heading store-heading"><div><span class="eyebrow">فروشگاه نمونه · همه داده‌ها ساختگی</span><h1>${state.query ? `نتیجه جست‌وجو برای «${escapeHTML(state.query)}»` : state.usecase ? `لپ‌تاپ‌های نمونه برای ${escapeHTML(state.usecase)}` : 'همه لپ‌تاپ‌های نمونه'}</h1><p>مشخصات و وضعیت‌ها برای نمایش طراحی ساخته شده‌اند و پیشنهاد خرید واقعی نیستند.</p></div><span class="sample-count">${formatCount(current.length)} مدل نمایشی</span></div>
    <div class="catalog-toolbar"><button class="button button-secondary filter-trigger" data-action="toggle-filters" aria-controls="filterPanel" aria-expanded="${state.filtersOpen}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10m-7 6h4"/><circle cx="8" cy="6" r="1.5"/><circle cx="15" cy="12" r="1.5"/></svg>فیلترها <span class="filter-count">${formatCount(filterCount)}</span></button><div class="active-filters">${activeChips || '<span class="filter-help">فیلتر اختیاری · داده آزمایشی</span>'}</div><label class="sort-select">مرتب‌سازی <select id="sortSelect" aria-label="مرتب‌سازی نتایج"><option value="recommended" ${state.sort==='recommended'?'selected':''}>پیشنهادی</option><option value="low" ${state.sort==='low'?'selected':''}>قیمت: کم به زیاد</option><option value="high" ${state.sort==='high'?'selected':''}>قیمت: زیاد به کم</option></select></label></div>
    <div class="catalog-layout ${state.filtersOpen ? 'filters-visible' : ''}">
      ${mobileFilterDialog?'<button class="filter-backdrop" type="button" data-action="toggle-filters" aria-hidden="true" tabindex="-1"></button>':''}
      <div id="filterPanel" class="filter-panel ${state.filtersOpen ? 'is-open' : ''}" ${mobileFilterDialog?'role="dialog" aria-modal="true" aria-labelledby="filterPanelTitle"':'role="region" aria-label="فیلترهای نمونه"'}>
        <div class="filter-panel-scroll"><div class="filter-panel-head"><b id="filterPanelTitle">فیلترهای نمونه</b><button class="text-link" data-action="clear-filters">پاک‌کردن همه</button><button class="close-filter" data-action="toggle-filters" aria-label="بستن فیلترها">×</button></div>
        <fieldset><legend>برندهای آزمایشی</legend>${brandFilters}<p class="filter-help">اگر انتخابی نکنید، همه برندهای ساختگی نمایش داده می‌شوند.</p></fieldset>
        <fieldset><legend>وضعیت موجودی</legend><label class="check-row"><input type="checkbox" data-filter-own ${state.filters.ownOnly?'checked':''}><span>فقط موجود در فروشگاه</span><small>نمونه</small></label><p class="filter-help">مقادیر نمایشی‌اند؛ اینجا موجودی واقعی بررسی نمی‌شود.</p></fieldset>
        <fieldset><legend>حداکثر بودجه · تومان نمونه</legend><div class="range-labels"><span>۰</span><span>۱۴۰ میلیون</span></div><input class="range-input" type="range" min="40" max="140" step="5" value="${state.filters.maxPrice}" data-filter-budget aria-label="حداکثر بودجه نمونه"><output class="budget-output">تا ${formatCount(state.filters.maxPrice)} میلیون تومان · آزمایشی</output></fieldset>
        <fieldset><legend>کاربری نمونه</legend><div class="filter-options">${['روزمره','دانشجویی','طراحی','بازی','برنامه‌نویسی'].map((use) => `<button type="button" class="filter-option ${state.usecase===use?'is-selected':''}" data-action="usecase" data-use="${use}" aria-pressed="${state.usecase===use}">${use}</button>`).join('')}</div></fieldset>
        </div><button class="button button-primary filter-apply" data-action="apply-filters">نمایش ${formatCount(current.length)} مدل نمونه</button>
      </div>
      <div class="catalog-results"><div class="results-context"><span>${hasSearch ? 'نتایج با انتخاب فعلی' : 'برای تصمیم‌گیری سریع، ابتدا نیاز خود را مشخص کنید.'}</span><span>فهرست آزمایشی · ${formatCount(current.length)} مدل</span></div>
        ${current.length ? `<div class="product-grid catalog-grid">${current.map(productCard).join('')}</div>` : `<div class="empty-state"><span class="empty-icon">⌕</span><h2>مدلی با این عبارت پیدا نشد</h2><p>عبارت یا فیلتر را تغییر دهید؛ داده‌های این صفحه فقط نمونه هستند.</p><button class="button button-primary" data-action="clear-filters">پاک‌کردن فیلترها</button></div>`}
      </div>
    </div>`;
}
function productView(id = 'sample-a14') {
  const product = getProduct(id);
  return `<div class="breadcrumbs"><button data-view="home">خانه</button><span>/</span><button data-view="store">فروشگاه نمونه</button><span>/</span><span>${escapeHTML(product.code)}</span></div>
    <section class="product-detail-grid">
      <div class="pdp-media-column"><div class="pdp-main-image">${productArt(product, 'pdp-art')}<span class="image-sample-label">تصویرسازی نمونه · نه عکس محصول</span><button class="zoom-control" type="button" data-action="image-note" aria-label="تصویرسازی محصول آزمایشی">↗</button></div><div class="thumbnail-row"><div class="thumb active" role="img" aria-label="تصویرسازی آزمایشی اول">${productArt(product,'thumb-art')}</div><div class="thumb" role="img" aria-label="نمای دوم تصویرسازی آزمایشی">◈</div><div class="thumb" role="img" aria-label="نمای پورت‌های خیالی، فقط نمونه">▤</div><span class="thumb-caption">تصویر واقعی SKU هنوز تأیید نشده</span></div></div>
      <div class="pdp-purchase">
        <div class="pdp-brand-line"><span>${escapeHTML(product.brand)}</span><span class="demo-chip">مدل ساختگی</span></div>
        <h1>${escapeHTML(product.name)}</h1><p class="pdp-code">شناسه نمایشی: <bdi>${escapeHTML(product.code)}</bdi></p>
        <div class="pdp-status ${availabilityClass(product.availabilityType)}"><i aria-hidden="true"></i><div><b>${escapeHTML(product.availability)}</b><small>منبع نمونه: ${escapeHTML(product.availabilitySource || 'ثبت‌نشده')} · زمان به‌روزرسانی: ساختگی</small><small>${escapeHTML(product.availabilityDetail || 'وضعیت فقط برای نمایش طراحی است و موجودی واقعی را تأیید نمی‌کند.')}</small></div></div>
        <div class="pdp-price-card"><div><span>قیمت آزمایشی</span><strong>${formatToman(product.price)} <small>تومان</small></strong></div><span class="sample-watermark">غیرواقعی</span></div>
        <div class="pdp-warranty"><span class="warranty-mark">✓</span><div><b>${escapeHTML(product.warranty)}</b><small>هیچ ضمانت واقعی به این prototype متصل نیست.</small></div></div>
        <div class="pdp-cta-row"><button class="button button-primary" data-action="add-cart" data-id="${product.id}" ${product.availabilityType==='own'?'':'disabled aria-describedby="pdpPurchaseNote"'}>${product.availabilityType==='own'?'افزودن به سبد نمونه':'خرید غیرفعال · نیازمند تأیید'}</button><button class="round-action large-round ${state.favorites.has(product.id)?'is-selected':''}" data-action="favorite" data-id="${product.id}" aria-label="${state.favorites.has(product.id)?'حذف از':'افزودن به'} علاقه‌مندی‌ها: ${escapeHTML(product.name)}" aria-pressed="${state.favorites.has(product.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.3 5.8a4.8 4.8 0 0 0-6.8 0L12 7.3l-1.5-1.5a4.8 4.8 0 0 0-6.8 6.8l1.5 1.5L12 21l6.8-6.9 1.5-1.5a4.8 4.8 0 0 0 0-6.8Z"/></svg></button><button class="button button-secondary" data-action="compare-toggle" data-id="${product.id}" aria-pressed="${state.compare.has(product.id)}">${state.compare.has(product.id)?'حذف از مقایسه':'افزودن به مقایسه'}</button></div>
        <p class="pdp-demo-warning" id="pdpPurchaseNote">داده‌های قیمت و موجودی این نمونه واقعی یا تأییدشده نیستند. غیرفعال بودن خرید برای هر وضعیت غیر از موجودی فروشگاه صرفاً یک safeguard نمایشی است؛ حتی CTA فعال هم فقط سبد محلی نمونه را تغییر می‌دهد.</p>
        <div class="pdp-quick-specs"><div><span>پردازنده</span><b>${escapeHTML(product.cpu)}</b></div><div><span>گرافیک</span><b>${escapeHTML(product.gpu)}</b></div><div><span>حافظه</span><b>${escapeHTML(product.ram)}</b></div></div>
      </div>
    </section>
    <nav class="pdp-tabs" aria-label="بخش‌های صفحه محصول"><a href="#specs">مشخصات نمونه</a><a href="#aboutSample">درباره این نمونه</a><a href="#similarSample">مدل‌های آزمایشی دیگر</a></nav>
    <section class="spec-section" id="specs"><div><span class="eyebrow">مشخصات ساختگی</span><h2>جزئیات فنی، بدون ابهام</h2><p>مقادیر زیر برای نمایش چیدمان هستند و هیچ‌کدام مشخصات محصول واقعی محسوب نمی‌شوند.</p></div><div class="spec-table">${[['پردازنده',product.cpu],['گرافیک',product.gpu],['حافظه رم',product.ram],['حافظه ذخیره‌سازی',product.storage],['نمایشگر',product.screen],['باتری','ظرفیت نمونه · تأییدنشده'],['وزن','مقدار نمونه · تأییدنشده'],['درگاه‌ها','USB-C / HDMI · نمونه'],['سیستم‌عامل','ثبت نشده در داده آزمایشی'],['ضمانت',product.warranty]].map(([key,val])=>`<div class="spec-row"><span>${key}</span><b>${escapeHTML(val)}</b></div>`).join('')}</div></section>
    <section class="sample-about" id="aboutSample"><b>درباره داده این صفحه</b><p>نام، شناسه، قیمت، موجودی، ضمانت و همه مشخصات ساختگی‌اند. هیچ‌یک برای خرید یا تصمیم واقعی قابل استناد نیستند.</p></section>
    <section class="featured-section" id="similarSample">${sectionHeading('گزینه‌های نمایشی', 'مدل‌های دیگر برای مقایسه')}<div class="product-grid">${products.filter((p)=>p.id!==product.id).slice(0,3).map(productCard).join('')}</div></section>`;
}

function compareView() {
  const selected = [...state.compare].map(getProduct);
  if (selected.length < 2) {
    const suggestions = products.filter((p) => !state.compare.has(p.id)).slice(0,3);
    return `<div class="page-heading"><div><span class="eyebrow">ابزار انتخاب · نمونه</span><h1>مقایسه لپ‌تاپ‌ها</h1><p>برای دیدن تفاوت‌ها، دست‌کم دو مدل آزمایشی انتخاب کنید.</p></div><span class="sample-count">${formatCount(selected.length)} از ۳ مدل</span></div>
      <div class="compare-empty"><div class="compare-empty-symbol">⇄</div><h2>${selected.length ? 'یک مدل دیگر هم انتخاب کنید' : 'هنوز مدلی برای مقایسه انتخاب نشده'}</h2><p>مقایسه‌ها فقط در همین جلسه نمونه و با داده‌های ساختگی نگهداری می‌شوند.</p><div class="compare-selected">${selected.map((p)=>`<span>${escapeHTML(p.name)}<button data-action="compare-toggle" data-id="${p.id}" aria-label="حذف ${escapeHTML(p.name)}">×</button></span>`).join('')}</div></div>
      ${sectionHeading('برای شروع', 'مدل‌های آزمایشی')}<div class="product-grid">${suggestions.map(productCard).join('')}</div>`;
  }
  return `<div class="page-heading"><div><span class="eyebrow">ابزار انتخاب · داده ساختگی</span><h1>تفاوت‌ها را کنار هم ببینید.</h1><p>قیمت، موجودی و همه مشخصات این جدول نمونه هستند.</p></div><button class="button button-secondary" data-action="clear-compare">پاک‌کردن مقایسه</button></div>
    <div class="compare-scroll"><table class="compare-table"><thead><tr><th scope="col">مشخصه</th>${selected.map((p)=>`<th scope="col"><div class="compare-product-head">${productArt(p,'compare-art')}<span class="demo-chip">آزمایشی</span><b>${escapeHTML(p.name)}</b><small>${escapeHTML(p.code)}</small><strong>${formatToman(p.price)} تومان · نمونه</strong><button data-action="compare-toggle" data-id="${p.id}" class="text-link">حذف از جدول</button></div></th>`).join('')}</tr></thead><tbody>${[['نوع موجودی','availability'],['پردازنده','cpu'],['گرافیک','gpu'],['حافظه رم','ram'],['ذخیره‌سازی','storage'],['نمایشگر','screen'],['ضمانت','warranty']].map(([label,key])=>`<tr><th scope="row">${label}</th>${selected.map((p)=>`<td>${escapeHTML(key==='availability'?p.availability:p[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="compare-mobile-cards" role="list" aria-label="مقایسه کارت‌به‌کارت مدل‌های آزمایشی">${selected.map((p)=>`<div class="compare-mobile-card" role="listitem"><div class="compare-mobile-head"><div><span class="demo-chip">مدل ساختگی</span><h2>${escapeHTML(p.name)}</h2><small><bdi>${escapeHTML(p.code)}</bdi></small></div><button class="button button-secondary button-small" data-action="compare-toggle" data-id="${p.id}" aria-label="حذف ${escapeHTML(p.name)} از مقایسه">حذف</button></div>${productArt(p,'compare-mobile-art')}<p class="mobile-stock ${availabilityClass(p.availabilityType)}"><i aria-hidden="true"></i>${escapeHTML(p.availability)}</p><p class="mobile-compare-price"><span>قیمت آزمایشی · ساختگی</span><b>${formatToman(p.price)} تومان</b></p><dl>${[['پردازنده',p.cpu],['گرافیک',p.gpu],['حافظه رم',p.ram],['ذخیره‌سازی',p.storage],['نمایشگر',p.screen],['ضمانت',p.warranty]].map(([label,value])=>`<div><dt>${label}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl><button class="button button-primary full-button" data-action="open-product" data-id="${p.id}">مشاهده صفحه نمونه</button></div>`).join('')}</div>
    <p class="sample-callout">قیمت، وضعیت تأمین و مشخصات جدول کاملاً آزمایشی‌اند؛ از این مقایسه برای خرید واقعی استفاده نکنید.</p>`;
}

function wishlistView() {
  const saved = [...state.favorites].map(getProduct);
  return `<div class="page-heading"><div><span class="eyebrow">فهرست شخصی · نمونه</span><h1>علاقه‌مندی‌ها</h1><p>در این prototype داده‌ها فقط تا زمان تازه‌سازی صفحه نگهداری می‌شوند.</p></div><span class="sample-count">${formatCount(saved.length)} مدل</span></div>
    ${saved.length ? `<div class="product-grid">${saved.map(productCard).join('')}</div>` : `<div class="empty-state"><span class="empty-icon">♡</span><h2>هنوز مدلی ذخیره نشده</h2><p>از قلب روی کارت مدل‌های نمونه استفاده کنید تا در این صفحه نمایش داده شوند.</p><button class="button button-primary" data-view="store">دیدن مدل‌های آزمایشی</button></div>`}`;
}

function cartItems() {
  return [...state.cart.entries()].map(([id, qty]) => ({ product: getProduct(id), qty }));
}
function totalCart() {
  return cartItems().reduce((total, line) => total + line.product.price * line.qty, 0);
}
function cartView() {
  const rows = cartItems();
  if (!rows.length) return `<div class="page-heading"><div><span class="eyebrow">سبد خرید · نمونه</span><h1>سبد خرید</h1></div></div><div class="empty-state cart-empty"><span class="empty-icon">⌑</span><h2>سبد نمونه خالی است</h2><p>با افزودن یک مدل آزمایشی، مراحل خرید را بدون اتصال واقعی مرور کنید.</p><button class="button button-primary" data-view="store">رفتن به فروشگاه نمونه</button></div>`;
  return `<div class="page-heading"><div><span class="eyebrow">بازبینی قبل از سفارش · داده آزمایشی</span><h1>سبد خرید</h1><p>این اقلام واقعی نیستند؛ سبد هم موجودی را رزرو نمی‌کند.</p></div><span class="sample-count">${formatCount(rows.length)} مدل نمونه</span></div>
    <div class="cart-layout"><div class="cart-lines">${rows.map(({product,qty})=>`<article class="cart-line"><div class="cart-thumb">${productArt(product,'cart-art')}</div><div class="cart-line-main"><span class="demo-chip">محصول ساختگی</span><h2>${escapeHTML(product.name)}</h2><p>${escapeHTML(product.availability)} · ${escapeHTML(product.warranty)}</p><div class="quantity-control"><button data-action="qty-down" data-id="${product.id}" aria-label="کاهش تعداد">−</button><b>${formatCount(qty)}</b><button data-action="qty-up" data-id="${product.id}" aria-label="افزایش تعداد">+</button><button class="remove-line" data-action="remove-cart" data-id="${product.id}">حذف</button></div></div><div class="cart-price"><span>قیمت نمونه</span><b>${formatToman(product.price*qty)} تومان</b></div></article>`).join('')}</div>
      <aside class="order-summary"><span class="eyebrow">خلاصه آزمایشی</span><h2>جمع سفارش</h2><div class="summary-row"><span>جمع کالاها</span><b>${formatToman(totalCart())} تومان</b></div><div class="summary-row"><span>ارسال</span><b>در مرحله بعد · نمونه</b></div><div class="summary-divider"></div><div class="summary-row summary-total"><span>جمع آزمایشی</span><b>${formatToman(totalCart())} <small>تومان</small></b></div><p class="summary-note">قیمت و هزینه ارسال واقعی نیستند.</p><button class="button button-primary full-button" data-view="checkout">ادامه به بررسی سفارش <span aria-hidden="true">←</span></button><button class="text-link center-link" data-view="store">بازگشت به مدل‌ها</button></aside></div>`;
}

function checkoutView() {
  const rows = cartItems();
  if (!rows.length) return `<div class="empty-state"><h2>برای ادامه، سبد نمونه را پر کنید</h2><button class="button button-primary" data-view="store">بازگشت به فروشگاه نمونه</button></div>`;
  return `<div class="checkout-header"><button class="back-link" data-view="cart">← بازگشت به سبد</button><span class="eyebrow">Checkout · نمایشی</span><h1>بررسی نهایی سفارش</h1><p>این مسیر فقط نمونه طراحی است؛ هیچ داده شخصی یا پرداختی ارسال نمی‌شود.</p></div>
    <div class="checkout-steps" aria-label="مراحل خرید نمونه"><span class="step done"><i>✓</i>سبد</span><span class="step active"><i>۲</i>اطلاعات</span><span class="step"><i>۳</i>پرداخت نمایشی</span></div>
    <div class="checkout-layout"><div class="checkout-form-column">
      <section class="checkout-card"><div class="checkout-card-title"><span class="step-number">۱</span><div><h2>اطلاعات گیرنده</h2><p>تمام اطلاعات زیر نمونه و غیرواقعی است.</p></div><span class="demo-chip">آزمایشی</span></div><div class="form-grid"><label class="field"><span>نام گیرنده نمونه</span><input value="کاربر نمونه" autocomplete="off"></label><label class="field"><span>شماره تماس ساختگی</span><input value="09xx xxx xxxx" inputmode="tel" autocomplete="off"></label><label class="field full-field"><span>نشانی آزمایشی</span><input value="نشانی نمایشی — برای خرید واقعی استفاده نکنید" autocomplete="off"></label><label class="field"><span>استان نمونه</span><select><option>انتخاب نشده</option><option>گزینه آزمایشی</option></select></label><label class="field"><span>کدپستی نمونه</span><input value="XXXXXXXXXX" inputmode="numeric" autocomplete="off"></label></div></section>
      <section class="checkout-card"><div class="checkout-card-title"><span class="step-number">۲</span><div><h2>روش ارسال</h2><p>شرکت حمل یا هزینه واقعی انتخاب نشده است.</p></div></div><label class="shipping-option selected"><input type="radio" name="shipping" checked><span class="radio-custom"></span><span class="shipping-copy"><b>ارسال معمولی — نمونه</b><small>زمان تحویل نمایشی · بدون شرکت واقعی</small></span><strong>آزمایشی</strong></label><label class="shipping-option"><input type="radio" name="shipping"><span class="radio-custom"></span><span class="shipping-copy"><b>ارسال سریع — نمونه</b><small>گزینه نمایشی برای سنجش UI</small></span><strong>آزمایشی</strong></label></section>
      <section class="checkout-card"><div class="checkout-card-title"><span class="step-number">۳</span><div><h2>یادآوری مهم</h2><p>در مسیر واقعی، قیمت و موجودی پیش از پرداخت دوباره بررسی می‌شوند.</p></div></div><div class="notice-box"><span aria-hidden="true">i</span><p>این نمونه به درگاه پرداخت، سرویس ارسال، انبار یا حساب کاربری متصل نیست. دکمه بعدی فقط صفحه توضیح آزمایشی را نمایش می‌دهد.</p></div><label class="acceptance-row"><input id="demoAcknowledgement" type="checkbox" checked><span>متوجه‌ام که این یک نمونه طراحی با داده‌های ساختگی است.</span></label></section>
    </div><aside class="order-summary checkout-summary"><span class="eyebrow">سبد آزمایشی</span><h2>خلاصه سفارش</h2>${rows.map(({product,qty})=>`<div class="summary-product"><div class="summary-product-art">${productArt(product,'summary-art')}</div><span>${escapeHTML(product.name)}<small>${formatCount(qty)} عدد · نمونه</small></span><b>${formatToman(product.price*qty)}</b></div>`).join('')}<div class="summary-row"><span>ارسال نمونه</span><b>نمایشی</b></div><div class="summary-divider"></div><div class="summary-row summary-total"><span>جمع ساختگی</span><b>${formatToman(totalCart())} <small>تومان</small></b></div><button class="button button-primary full-button" data-action="mock-pay" aria-describedby="paymentMockNote">ادامه به پرداخت نمایشی <span aria-hidden="true">←</span></button><p class="summary-note" id="paymentMockNote">با کلیک، هیچ تراکنش یا سفارش واقعی ثبت نمی‌شود.</p></aside></div>`;
}

function paymentResultView() {
  return `<section class="payment-result-card"><span class="result-symbol">!</span><span class="eyebrow">پایان امن نمونه</span><h1>پرداختی انجام نشد.</h1><p>این prototype هیچ درگاه یا API پرداختی ندارد. هیچ پولی جابه‌جا نشده و هیچ سفارش واقعی ثبت نشده است.</p><div class="result-reference"><span>وضعیت</span><b>نمونه متوقف‌شده · بدون تراکنش</b></div><div class="result-actions"><button class="button button-primary" data-view="cart">بازگشت به سبد نمونه</button><button class="button button-secondary" data-view="home">بازگشت به خانه</button></div><small>این صفحه عمداً موفقیت پرداخت را شبیه‌سازی نمی‌کند.</small></section>`;
}

function accountView() {
  return `<div class="page-heading"><div><span class="eyebrow">حساب کاربری · نمایشی</span><h1>پیگیری سفارش نمونه</h1><p>حساب، شماره سفارش و اطلاعات زیر ساختگی‌اند؛ ورود واقعی وجود ندارد.</p></div><span class="demo-chip">داده آزمایشی</span></div>
    <div class="account-layout"><aside class="account-nav"><b>حساب نمونه</b><button class="is-active">سفارش‌های من</button><button data-action="account-note">پروفایل نمونه</button><button data-view="wishlist">علاقه‌مندی‌ها</button><button data-action="account-note">اعلان‌ها</button></aside><section class="account-main"><article class="order-preview"><div class="order-preview-head"><div><span class="demo-chip">سفارش ساختگی</span><h2>سفارش نمایشی <bdi>#DEMO-2048</bdi></h2><p>تاریخ نمونه · مبلغ و اقلام ساختگی</p></div><span class="order-status-demo">در حال آماده‌سازی · نمونه</span></div><div class="order-preview-product">${productArt(products[0],'order-art')}<div><b>${escapeHTML(products[0].name)}</b><small>شناسه آزمایشی ${escapeHTML(products[0].code)}</small></div><strong>${formatToman(products[0].price)} تومان · نمونه</strong></div><button class="button button-secondary" data-action="show-tracking" aria-expanded="false" aria-controls="trackingPanel">نمایش رهگیری آزمایشی</button></article><div id="trackingPanel" class="tracking-panel"><h3>مراحل نمونه</h3><ol class="timeline"><li class="is-done"><i>✓</i><div><b>سفارش نمونه ثبت شد</b><small>زمان نمایشی · بدون ثبت واقعی</small></div></li><li class="is-current"><i>02</i><div><b>آماده‌سازی نمونه</b><small>وضعیت ثابت نمایشی</small></div></li><li><i>03</i><div><b>تحویل به شرکت حمل</b><small>رهگیری واقعی وجود ندارد</small></div></li><li><i>04</i><div><b>تحویل به گیرنده</b><small>رویداد آینده در مسیر واقعی</small></div></li></ol><p class="sample-callout">هیچ carrier یا داده سفارش واقعی به این صفحه متصل نیست.</p></div></section></div>`;
}

function guideView() {
  const uses = ['روزمره','دانشجویی','طراحی','بازی','برنامه‌نویسی'];
  const recommended = state.guideUse ? products.filter((p)=>p.use===state.guideUse && p.price<=state.guideBudget*1000000).sort((a,b)=>a.price-b.price)[0] || null : null;
  return `<div class="guide-page"><div class="guide-intro"><span class="eyebrow">راهنمای انتخاب · prototype</span><h1>اول نیازتان را مشخص کنید.</h1><p>یک نمونه کوتاه برای دیدن جریان انتخاب؛ پاسخ‌ها در این صفحه ذخیره نمی‌شوند و پیشنهادها ساختگی‌اند.</p></div><section class="guide-question"><div class="question-progress"><span>تنظیم نیاز · نمونه</span><div><i style="width:60%"></i></div></div><h2>لپ‌تاپ را بیشتر برای چه کاری می‌خواهید؟</h2><div class="guide-options">${uses.map((use)=>`<button class="guide-option ${state.guideUse===use?'selected':''}" data-action="guide-select" data-use="${use}"><span class="guide-option-icon">${use==='بازی'?'⌘':use==='طراحی'?'✳':use==='دانشجویی'?'▤':use==='برنامه‌نویسی'?'{ }':'◌'}</span><b>${use}</b><small>پاسخ آزمایشی</small></button>`).join('')}</div>
      <div class="guide-budget"><label for="guideBudget">حداکثر بودجه (تومان · نمونه)</label><div><input id="guideBudget" type="range" min="40" max="140" step="5" value="${state.guideBudget}"><output aria-live="polite">تا ${formatCount(state.guideBudget)} میلیون تومان · ساختگی</output></div></div>
      ${recommended?`<div class="guide-recommendation"><span class="eyebrow">پیشنهاد آزمایشی · نه توصیه خرید</span><div>${productArt(recommended,'guide-art')}<div><h3>${escapeHTML(recommended.name)}</h3><p>انتخاب بر اساس کاربرد نمونه «${escapeHTML(state.guideUse)}» و سقف بودجه ساختگی؛ مشخصات/قیمت واقعی نیست.</p><button class="button button-primary" data-action="open-product" data-id="${recommended.id}">دیدن صفحه نمونه</button></div></div></div>`:state.guideUse?'<div class="empty-state guide-empty"><span class="empty-icon">⌕</span><h2>مدلی در بودجه نمونه پیدا نشد</h2><p>سقف بودجه را تغییر دهید یا مدل‌های آزمایشی را جداگانه مرور کنید.</p></div>':''}
      <div class="guide-actions"><button class="button button-secondary" data-action="reset-guide">شروع دوباره</button><button class="button button-primary" data-action="guide-results">مشاهده مدل‌های آزمایشی</button></div>
    </section></div>`;
}

function adminView() {
  const desktopTable = !window.matchMedia('(max-width: 767px)').matches;
  return `<div class="admin-demo-shell"><aside class="admin-sidebar"><div class="admin-brand"><span class="brand-mark small-mark"><svg viewBox="0 0 40 40"><path d="M8 13V8h9M32 13V8h-9M8 27v5h9M32 27v5h-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M15 20h10M20 15v10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><span><b>پنل مدیریت</b><small>نمونه آزمایشی</small></span></div><div class="admin-side-label">نمایش پنل</div><button class="admin-side-link active" data-action="admin-section" data-section="داشبورد">◫ <span>داشبورد</span></button><button class="admin-side-link" data-action="admin-section" data-section="محصولات">▦ <span>محصولات</span></button><button class="admin-side-link" data-action="admin-section" data-section="تأمین و موجودی">◈ <span>تأمین و موجودی</span></button><button class="admin-side-link" data-action="admin-section" data-section="سفارش‌ها">▤ <span>سفارش‌ها</span></button><button class="admin-side-link" data-action="admin-section" data-section="گزارش‌ها">▥ <span>گزارش‌ها</span></button><div class="admin-sidebar-footer">بدون داده یا دسترسی واقعی</div></aside><section class="admin-content"><div class="admin-topline"><span class="eyebrow">پنل مدیریتی · طرح مفهومی</span><span class="admin-user"><i></i>کاربر مدیر نمونه</span></div><nav class="admin-mobile-nav" aria-label="ناوبری مدیر نمونه"><button class="admin-mobile-link active" data-action="admin-section" data-section="داشبورد">داشبورد</button><button class="admin-mobile-link" data-action="admin-section" data-section="محصولات">محصولات</button><button class="admin-mobile-link" data-action="admin-section" data-section="تأمین و موجودی">موجودی</button><button class="admin-mobile-link" data-action="admin-section" data-section="سفارش‌ها">سفارش‌ها</button><button class="admin-mobile-link" data-action="admin-section" data-section="گزارش‌ها">گزارش‌ها</button></nav><div class="admin-heading"><div><h1 id="adminTitle">داشبورد</h1><p>اعداد و رکوردهای این نما ساختگی‌اند.</p></div><span class="demo-chip">حالت نمایشی</span></div><div class="admin-stats"><article><small>سفارش‌های نمونه</small><b>۱۲</b><span>آزمایشی</span></article><article><small>استعلام‌های نیازمند بررسی</small><b>۰۳</b><span class="stat-warn">نمونه ساختگی</span></article><article><small>پرداخت‌های نامشخص</small><b>۰۱</b><span>بدون تراکنش واقعی</span></article><article><small>موجودی فروشگاه (نمونه)</small><b>۲۴</b><span>عدد آزمایشی</span></article></div><div class="admin-grid"><section class="admin-card"><div class="admin-card-head"><div><h2>صف کارهای نمونه</h2><p>هیچ عملیات واقعی انجام نمی‌شود.</p></div><button class="text-link" data-action="admin-section" data-section="سفارش‌ها">دیدن همه</button></div><div class="admin-task"><span class="task-mark warning-mark">!</span><div><b>استعلام نمونه نیازمند بازبینی</b><small>DEMO-G16 · زمان ساختگی</small></div><span class="task-tag">نمونه</span></div><div class="admin-task"><span class="task-mark info-mark">i</span><div><b>سفارش آزمایشی برای پیگیری</b><small>DEMO-2048 · بدون ثبت واقعی</small></div><span class="task-tag">نمایشی</span></div><div class="admin-task"><span class="task-mark neutral-mark">↗</span><div><b>قیمت نمونه نیازمند تطبیق</b><small>مقدار illustrative · منبع واقعی ندارد</small></div><span class="task-tag">آزمایشی</span></div></section><section class="admin-card"><div class="admin-card-head"><div><h2>تفکیک موجودی</h2><p>تفکیک مفهومی؛ ارقام ساختگی‌اند.</p></div><span class="mini-legend">نمونه</span></div><div class="stock-visual"><div><span>موجودی فیزیکی</span><b>۲۴</b><i style="width:70%"></i></div><div><span>رزروشده</span><b>۰۴</b><i style="width:28%"></i></div><div><span>گزارش تأمین‌کننده</span><b>۱۱</b><i style="width:44%"></i></div></div><p class="admin-footnote">گزارش تأمین‌کننده هرگز به موجودی فروشگاه اضافه نمی‌شود.</p></section></div><section class="admin-card admin-table-card"><div class="admin-card-head"><div><h2>آخرین سفارش‌های نمونه</h2><p>حالت‌های سفارش و پرداخت جدا هستند.</p></div><button class="button button-secondary button-small" data-action="admin-section" data-section="سفارش‌ها">مدیریت نمونه</button></div><div class="admin-table-wrap" ${desktopTable?'tabindex="0" role="region" aria-label="جدول سفارش‌های نمونه، قابل پیمایش افقی"':''}><table class="admin-table" aria-label="آخرین سفارش‌های نمونه"><thead><tr><th scope="col">شناسه</th><th scope="col">مشتری</th><th scope="col">مبلغ</th><th scope="col">پرداخت</th><th scope="col">تأمین</th></tr></thead><tbody><tr><td><bdi>DEMO-2048</bdi></td><td>مشتری نمونه</td><td>۶۸٬۹۰۰٬۰۰۰ تومان · آزمایشی</td><td><span class="admin-status status-info">نمایشی</span></td><td>نمونه</td></tr><tr><td><bdi>DEMO-2047</bdi></td><td>مشتری ساختگی</td><td>۹۷٬۹۰۰٬۰۰۰ تومان · آزمایشی</td><td><span class="admin-status status-warning">نامشخص · نمونه</span></td><td>نیازمند استعلام · mock</td></tr></tbody></table><div class="admin-order-cards" aria-label="کارت‌های سفارش نمونه"><article class="admin-order-mobile-card"><h3>سفارش <bdi>DEMO-2048</bdi> · نمونه</h3><div><span>مشتری</span><b>مشتری نمونه</b></div><div><span>مبلغ آزمایشی</span><b>۶۸٬۹۰۰٬۰۰۰ تومان · ساختگی</b></div><div><span>پرداخت</span><b>نمایشی · بدون تراکنش</b></div><div><span>تأمین</span><b>داده نمونه</b></div></article><article class="admin-order-mobile-card"><h3>سفارش <bdi>DEMO-2047</bdi> · نمونه</h3><div><span>مشتری</span><b>مشتری ساختگی</b></div><div><span>مبلغ آزمایشی</span><b>۹۷٬۹۰۰٬۰۰۰ تومان · ساختگی</b></div><div><span>پرداخت</span><b>نامشخص · نمونه ساختگی</b></div><div><span>تأمین</span><b>نیازمند استعلام · mock</b></div></article></div></div></section></section></div>`;
}

function supportView() {
  return `<div class="page-heading"><div><span class="eyebrow">راهنما و پشتیبانی · نمونه</span><h1>پاسخ‌های روشن، بدون ادعای ساختگی.</h1><p>این صفحه معماری اطلاعات نمونه را نشان می‌دهد؛ کانال تماس واقعی هنوز انتخاب نشده است.</p></div></div><div class="support-grid"><article class="support-card"><span>01</span><h2>موجودی چطور نمایش داده می‌شود؟</h2><p>موجودی انبار فروشگاه از گزارش تأمین‌کننده جداست؛ داده نامطمئن نیازمند استعلام می‌ماند.</p></article><article class="support-card"><span>02</span><h2>قیمت و تومان</h2><p>در محصول واقعی واحد کنار قیمت می‌آید و مبلغ پیش از پرداخت دوباره بررسی می‌شود.</p></article><article class="support-card"><span>03</span><h2>ضمانت</h2><p>شرایط فقط پس از تأیید مدرک همان مدل نمایش داده می‌شوند.</p></article></div><div class="sample-callout">هیچ شماره تماس، شرکت حمل، درگاه، ضمانت‌نامه یا سیاست حقوقی واقعی در این نمونه ارائه نشده است.</div>`;
}

function updateCounts() {
  const cartCount = [...state.cart.values()].reduce((sum, amount) => sum + amount, 0);
  const values = { compareCount: state.compare.size, favoriteCount: state.favorites.size, cartCount, dockCartCount: cartCount };
  for (const [id,value] of Object.entries(values)) {
    const node = document.getElementById(id);
    if (node) node.textContent = formatCount(value);
  }
}

function syncModalState() {
  const menuOpen = Boolean(document.getElementById('mobileMenu') && !document.getElementById('mobileMenu').hidden);
  const filterOpen = state.view === 'store' && state.filtersOpen && window.matchMedia('(max-width: 767px)').matches;
  const modalOpen = menuOpen || filterOpen;
  document.body.classList.toggle('modal-open',modalOpen);
  for (const selector of ['.site-header','.site-footer','.mobile-dock']) {
    const element = document.querySelector(selector);
    if (element) element.inert = modalOpen;
  }
  const main = document.getElementById('main');
  if (main) main.inert = menuOpen;
  for (const selector of ['#app > .page-heading','#app > .catalog-toolbar','#app .catalog-results']) {
    const element = document.querySelector(selector);
    if (element) element.inert = filterOpen;
  }
}

function render() {
  const previousScroll = window.scrollY;
  const focused = document.activeElement;
  const focusAction = focused?.dataset?.action;
  const focusId = focused?.dataset?.id;
  const focusControlId = focused?.id || '';
  const focusBrand = focused?.hasAttribute('data-filter-brand') ? focused.dataset.filterBrand : null;
  const focusOwnFilter = focused?.hasAttribute('data-filter-own') || false;
  const focusBudgetFilter = focused?.hasAttribute('data-filter-budget') || false;
  const templates = {
    home: homeView, store: storeView, product: () => productView(state.productId), compare: compareView,
    wishlist: wishlistView, cart: cartView, checkout: checkoutView, 'payment-result': paymentResultView,
    account: accountView, guide: guideView, admin: adminView, support: supportView
  };
  app.setAttribute('aria-busy','true');
  app.innerHTML = (templates[state.view] || homeView)();
  app.setAttribute('aria-busy','false');
  const globalQuery = document.getElementById('globalQuery');
  if (globalQuery && document.activeElement !== globalQuery) globalQuery.value = state.query;
  document.querySelectorAll('[data-view]').forEach((element) => {
    const active = element.dataset.view === state.view || (state.view === 'product' && element.dataset.view === 'store');
    element.classList.toggle('is-active', active && (element.classList.contains('nav-link') || element.classList.contains('dock-item')));
  });
  updateCounts();
  const compareTray = document.getElementById('compareTray');
  if (compareTray) compareTray.remove();
  if (state.compare.size > 0 && !['compare','admin'].includes(state.view)) {
    const tray = document.createElement('div');
    tray.id = 'compareTray'; tray.className = 'compare-tray';
    tray.innerHTML = `<span>${formatCount(state.compare.size)} مدل برای مقایسه · نمونه</span><button class="button button-primary button-small" data-view="compare">مشاهده مقایسه</button><button class="tray-clear" data-action="clear-compare" aria-label="پاک‌کردن انتخاب مقایسه">×</button>`;
    document.body.appendChild(tray);
  }
  syncModalState();
  const isMobileFilterOpen = state.view === 'store' && state.filtersOpen && window.matchMedia('(max-width: 767px)').matches;
  const controlToRestore = focusControlId ? app.querySelector(`#${focusControlId}`) : null;
  if (controlToRestore) controlToRestore.focus({preventScroll:true});
  else if (focusBrand !== null) [...app.querySelectorAll('[data-filter-brand]')].find((element) => element.dataset.filterBrand === focusBrand)?.focus({preventScroll:true});
  else if (focusOwnFilter) app.querySelector('[data-filter-own]')?.focus({preventScroll:true});
  else if (focusBudgetFilter) app.querySelector('[data-filter-budget]')?.focus({preventScroll:true});
  else if (focusAction && !(focusAction === 'toggle-filters' && isMobileFilterOpen) && !(focusAction === 'apply-filters' && window.matchMedia('(max-width: 767px)').matches)) {
    const nextFocus = [...app.querySelectorAll('[data-action]')].find((element) => element.dataset.action === focusAction && (!focusId || element.dataset.id === focusId));
    nextFocus?.focus({preventScroll:true});
  }
  window.scrollTo({top:previousScroll,behavior:'auto'});
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

function closeMobileMenu(returnFocus = false) {
  const menu = document.getElementById('mobileMenu');
  const trigger = document.querySelector('.mobile-menu-trigger');
  if (menu && !menu.hidden) menu.hidden = true;
  if (trigger) trigger.setAttribute('aria-expanded','false');
  syncModalState();
  if (returnFocus) trigger?.focus({preventScroll:true});
}

function goTo(view) {
  window.clearTimeout(toastTimer);
  toast.classList.remove('visible');
  toast.textContent = '';
  state.view = view;
  state.filtersOpen = false;
  closeMobileMenu(false);
  render();
  document.getElementById('main')?.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}

function updateSearchSuggestions(value) {
  const box = document.getElementById('searchSuggestions');
  if (!box) return;
  const query = value.trim();
  const input = document.getElementById('globalQuery');
  if (!query) { box.hidden = true; box.innerHTML = ''; input?.setAttribute('aria-expanded','false'); return; }
  const matches = products.filter((product) => `${product.name} ${product.brand} ${product.code} ${product.use}`.toLocaleLowerCase('fa').includes(query.toLocaleLowerCase('fa'))).slice(0,3);
  const options = matches.map((p)=>`<div role="option" tabindex="-1" data-action="choose-search" data-query="${escapeHTML(p.name)}"><span class="suggestion-symbol" aria-hidden="true">⌕</span><span>${escapeHTML(p.name)}<small>مدل نمونه · ساختگی</small></span><span class="suggestion-arrow" aria-hidden="true">↙</span></div>`).join('');
  box.innerHTML = `<div class="suggestion-heading" role="presentation">پیشنهادهای آزمایشی</div>${options || '<p class="suggestion-empty" role="presentation">مدلی در داده نمونه پیدا نشد؛ جست‌وجو را با Enter ادامه دهید.</p>'}<p role="presentation">پیشنهادها ساختگی‌اند و نتیجه نهایی پس از جست‌وجو نمایش داده می‌شود.</p>`;
  box.hidden = false;
  input?.setAttribute('aria-expanded','true');
}

// All navigation and demo interactions are local and in-memory.
document.addEventListener('click', (event) => {
  if (!event.target.closest('#searchForm')) updateSearchSuggestions('');
  const viewButton = event.target.closest('[data-view]');
  if (viewButton) {
    event.preventDefault();
    if (viewButton.dataset.view === 'store' && state.view !== 'store' && !state.query && !state.usecase) {
      state.query = '';
    }
    if (viewButton.dataset.view === 'checkout' && !state.cart.size) { goTo('cart'); return; }
    goTo(viewButton.dataset.view);
    return;
  }
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, id, use, section } = control.dataset;
  if (action === 'mobile-menu') {
    const menu=document.getElementById('mobileMenu');
    if(menu){menu.hidden=false;control.setAttribute('aria-expanded','true');syncModalState();menu.querySelector('[data-view]')?.focus({preventScroll:true});}
  }
  else if (action === 'close-mobile-menu') closeMobileMenu(true);
  else if (action === 'open-product') { state.productId = id; goTo('product'); }
  else if (action === 'favorite') {
    state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
    const wasSaved = state.favorites.has(id);
    render(); showToast(wasSaved ? 'به علاقه‌مندی‌های نمونه اضافه شد.' : 'از علاقه‌مندی‌های نمونه حذف شد.');
  } else if (action === 'compare-toggle') {
    if (state.compare.has(id)) { state.compare.delete(id); showToast('از مقایسه نمونه حذف شد.'); }
    else if (state.compare.size >= 3) { showToast('حداکثر سه مدل در این prototype قابل انتخاب است.'); }
    else { state.compare.add(id); showToast('به مقایسه آزمایشی اضافه شد.'); }
    render();
  } else if (action === 'clear-compare') { state.compare.clear(); render(); showToast('مقایسه نمونه پاک شد.'); }
  else if (action === 'add-cart') {
    const p = getProduct(id);
    if (p.availabilityType !== 'own') { showToast('این مدل نمونه موجودی فروشگاهِ تأییدشده ندارد؛ به سبد اضافه نشد.'); return; }
    state.cart.set(id, (state.cart.get(id) || 0) + 1);
    render(); showToast('به سبد محلی نمونه اضافه شد؛ رزرو یا سفارش واقعی انجام نشد.');
  } else if (action === 'qty-up') { state.cart.set(id, (state.cart.get(id) || 0) + 1); render(); }
  else if (action === 'qty-down') { const next = (state.cart.get(id) || 0) - 1; if (next <= 0) state.cart.delete(id); else state.cart.set(id,next); render(); }
  else if (action === 'remove-cart') { state.cart.delete(id); render(); showToast('از سبد آزمایشی حذف شد.'); }
  else if (action === 'toggle-filters') {
    const wasOpen = state.filtersOpen;
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    state.filtersOpen = !wasOpen;
    render();
    if (!wasOpen && mobile) document.querySelector('.filter-panel input, .filter-panel button:not(.close-filter)')?.focus({preventScroll:true});
    else if (wasOpen && mobile) document.querySelector('.filter-trigger')?.focus({preventScroll:true});
  }
  else if (action === 'clear-filters') { state.query=''; state.usecase=''; state.sort='recommended'; state.filters={ownOnly:false,maxPrice:140,brands:new Set()}; render(); }
  else if (action === 'clear-usecase') { state.usecase=''; render(); }
  else if (action === 'clear-brand') { state.filters.brands.delete(control.dataset.brand); render(); }
  else if (action === 'clear-own') { state.filters.ownOnly=false; render(); }
  else if (action === 'clear-budget') { state.filters.maxPrice=140; render(); }
  else if (action === 'apply-filters') {
    const wasMobileSheet = state.filtersOpen && window.matchMedia('(max-width: 767px)').matches;
    state.filtersOpen=false; render();
    if (wasMobileSheet) document.querySelector('.filter-trigger')?.focus({preventScroll:true});
  }
  else if (action === 'usecase') { state.usecase=use; state.query=''; if (state.view === 'store') render(); else goTo('store'); }
  else if (action === 'choose-search') { state.query=control.dataset.query || ''; state.usecase=''; const input=document.getElementById('globalQuery'); if(input) input.value=state.query; updateSearchSuggestions(''); goTo('store'); }
  else if (action === 'mock-pay') {
    if (!document.getElementById('demoAcknowledgement')?.checked) { showToast('برای ادامه، نمونه و ساختگی‌بودن اطلاعات را تأیید کنید.'); document.getElementById('demoAcknowledgement')?.focus(); return; }
    goTo('payment-result');
  }
  else if (action === 'guide-select') { state.guideUse=use; render(); }
  else if (action === 'guide-results') { state.usecase=state.guideUse; state.query=''; goTo('store'); }
  else if (action === 'reset-guide') { state.guideUse=''; state.guideBudget=90; render(); }
  else if (action === 'show-tracking') {
    const panel=document.getElementById('trackingPanel');
    if(panel){const expanded=panel.classList.toggle('is-expanded');control.setAttribute('aria-expanded',String(expanded));control.textContent=expanded?'بستن رهگیری آزمایشی':'نمایش رهگیری آزمایشی';}
  }
  else if (action === 'account-note') { showToast('این پنل حساب فقط نمونه است؛ ورود/اطلاعات واقعی فعال نیست.'); }
  else if (action === 'admin-section') { const title=document.getElementById('adminTitle'); if(title) title.textContent=section || 'بخش نمونه'; document.querySelectorAll('.admin-side-link,.admin-mobile-link').forEach((el)=>el.classList.toggle('active',el.dataset.section===section)); showToast(`نمای «${section || 'بخش'}» در prototype نمایشی است.`); }
  else if (action === 'image-note') { showToast('تصویرسازی نمونه است؛ تصویر محصول واقعی تأیید نشده.'); }
});

document.getElementById('searchForm').addEventListener('submit', (event) => {
  event.preventDefault();
  state.query = document.getElementById('globalQuery').value.trim();
  state.usecase = '';
  updateSearchSuggestions('');
  goTo('store');
});

document.getElementById('globalQuery').addEventListener('input', (event) => updateSearchSuggestions(event.target.value));
document.addEventListener('input', (event) => {
  if (event.target.id === 'guideBudget') {
    const output=event.target.parentElement.querySelector('output');
    if(output) output.textContent=`تا ${formatCount(Number(event.target.value))} میلیون تومان · ساختگی`;
  }
});
document.getElementById('globalQuery').addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    const first = document.querySelector('#searchSuggestions [role="option"]');
    if (first) { event.preventDefault(); first.focus(); }
  }
});
document.getElementById('searchSuggestions').addEventListener('keydown', (event) => {
  const options = [...document.querySelectorAll('#searchSuggestions [role="option"]')];
  if (!options.length) return;
  const index = options.indexOf(document.activeElement);
  if (event.key === 'ArrowDown') { event.preventDefault(); options[(index + 1) % options.length].focus(); }
  else if (event.key === 'ArrowUp') {
    event.preventDefault();
    if (index <= 0) document.getElementById('globalQuery').focus();
    else options[index - 1].focus();
  } else if (event.key === 'Home') { event.preventDefault(); options[0].focus(); }
  else if (event.key === 'End') { event.preventDefault(); options[options.length - 1].focus(); }
  else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); document.activeElement.click(); }
  else if (event.key === 'Escape') { event.preventDefault(); updateSearchSuggestions(''); document.getElementById('globalQuery').focus(); }
});
document.addEventListener('change', (event) => {
  if (event.target.id === 'sortSelect') { state.sort=event.target.value; render(); }
  if (event.target.matches('[data-filter-brand]')) {
    const brand = event.target.dataset.filterBrand;
    if (event.target.checked) state.filters.brands.add(brand); else state.filters.brands.delete(brand);
    render();
  }
  if (event.target.matches('[data-filter-own]')) { state.filters.ownOnly=event.target.checked; render(); }
  if (event.target.matches('[data-filter-budget]')) { state.filters.maxPrice=Number(event.target.value); render(); }
  if (event.target.id === 'guideBudget') { state.guideBudget=Number(event.target.value); render(); }
  if (event.target.id === 'demoAcknowledgement') {
    const button=document.querySelector('[data-action="mock-pay"]');
    if(button) button.disabled=!event.target.checked;
  }
  if (event.target.matches('.shipping-option input[type="radio"]')) {
    document.querySelectorAll('.shipping-option').forEach((node)=>node.classList.toggle('selected',node.contains(event.target)));
  }
});

function focusableIn(container) {
  return [...container.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.closest('[inert]') && element.getAttribute('aria-hidden') !== 'true');
}

function trapTab(event, container) {
  if (event.key !== 'Tab') return;
  const items = focusableIn(container);
  if (!items.length) { event.preventDefault(); container.focus(); return; }
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
    event.preventDefault(); first.focus();
  }
}

document.addEventListener('keydown', (event) => {
  const menu = document.getElementById('mobileMenu');
  if (menu && !menu.hidden) {
    if (event.key === 'Escape') { event.preventDefault(); closeMobileMenu(true); return; }
    trapTab(event, menu.querySelector('.mobile-menu-panel'));
    return;
  }
  const mobileFilters = state.view === 'store' && state.filtersOpen && window.matchMedia('(max-width: 767px)').matches;
  if (mobileFilters) {
    if (event.key === 'Escape') {
      event.preventDefault(); state.filtersOpen=false; render(); document.querySelector('.filter-trigger')?.focus({preventScroll:true}); return;
    }
    trapTab(event, document.querySelector('.filter-panel'));
    return;
  }
  if (event.key === 'Escape' && state.view === 'store' && state.filtersOpen) {
    state.filtersOpen=false; render(); document.querySelector('.filter-trigger')?.focus({preventScroll:true}); return;
  }
  if (event.key === 'Escape') {
    const box=document.getElementById('searchSuggestions');
    if (box && !box.hidden) { updateSearchSuggestions(''); document.getElementById('globalQuery')?.focus(); }
  }
});

render();