import type {LocaleCode} from '@packages/shared/src/index';

export interface TranslationDictionary {
  brand: {
    wordmark: string;
    subtitle: string;
    phaseNote: string;
  };
  nav: {
    dashboard: string;
    explore: string;
    businesses: string;
    marketAnalysis: string;
    reports: string;
    dataSources: string;
    settings: string;
    openMenu: string;
    closeMenu: string;
    primaryNavigation: string;
  };
  controls: {
    switchToEnglish: string;
    switchToPersian: string;
    switchToDark: string;
    switchToLight: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    languageLabel: string;
    themeLabel: string;
    inspectNormalization: string;
    reset: string;
    goToDashboard: string;
    viewDataSources: string;
    openSettings: string;
    trySample: string;
    clearInput: string;
  };
  dashboard: {
    title: string;
    description: string;
    countrySummaryTitle: string;
    countryLabel: string;
    countryCodeLabel: string;
    localeLabel: string;
    directionLabel: string;
    timeZoneLabel: string;
    displayCalendarLabel: string;
    internalDateLabel: string;
    currentReferenceDate: string;
    internalIsoLabel: string;
    adminHierarchyLabel: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    dataIntegrityTitle: string;
    dataIntegritySubtitle: string;
    readinessTitle: string;
    readinessSubtitle: string;
    datasetStatusHeading: string;
    noDatasetLoaded: string;
    noDatasetDetail: string;
    loadedBusinessRecords: string;
    geographicCoverage: string;
    competitorInsights: string;
    datasetFreshness: string;
    statusFoundation: string;
    statusPlanned: string;
    statusNotConnected: string;
    columnModule: string;
    columnScope: string;
    columnStage: string;
  };
  explore: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyBody: string;
    boundsHeading: string;
    centerLabel: string;
    boundsLabel: string;
    boundaryLayerStatus: string;
    tileLayerStatus: string;
    notLoaded: string;
    plannedCapabilitiesTitle: string;
  };
  businesses: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyBody: string;
    schemaHeading: string;
    schemaSubtitle: string;
    fieldDisplayText: string;
    fieldSearchText: string;
    fieldProvenance: string;
    fieldConfidence: string;
    fieldIntegrity: string;
    categoryDefinitionsHeading: string;
    categoriesCountLabel: string;
    searchLabel: string;
    searchPlaceholder: string;
    noMatchingCategories: string;
  };
  marketAnalysis: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyBody: string;
    modulesHeading: string;
  };
  reports: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyBody: string;
    principlesHeading: string;
  };
  dataSources: {
    title: string;
    description: string;
    noticeTitle: string;
    noticeBody: string;
    statusDisabledPhase0: string;
    statusPlannedOnly: string;
    statusEnabled: string;
    licenseLabel: string;
    attributionLabel: string;
    attributionYes: string;
    attributionNo: string;
    intendedUseLabel: string;
    limitationsLabel: string;
    refreshLabel: string;
    availabilityLabel: string;
    docReferenceNote: string;
  };
  settings: {
    title: string;
    description: string;
    localizationSection: string;
    localizationHint: string;
    appearanceSection: string;
    appearanceHint: string;
    countrySection: string;
    countryHint: string;
    countryLockedNote: string;
    normalizerSection: string;
    normalizerHint: string;
    inputLabel: string;
    inputPlaceholder: string;
    halfSpaceModeLabel: string;
    halfSpaceSpace: string;
    halfSpacePreserve: string;
    halfSpaceRemove: string;
    outputDisplayLabel: string;
    outputSearchLabel: string;
    outputNote: string;
    samplesLabel: string;
  };
  errors: {
    boundaryTitle: string;
    boundaryMessage: string;
    retry: string;
    notFoundTitle: string;
    notFoundMessage: string;
  };
  footer: {
    note: string;
  };
}

const FA_DICTIONARY: TranslationDictionary = {
  brand: {
    wordmark: 'MAPINTEL',
    subtitle: 'ایران · فاز صفر',
    phaseNote: 'زیرساخت و پیکربندی ایران',
  },
  nav: {
    dashboard: 'داشبورد',
    explore: 'کاوش نقشه',
    businesses: 'کسب‌وکارها',
    marketAnalysis: 'تحلیل بازار',
    reports: 'گزارش‌ها',
    dataSources: 'منابع داده',
    settings: 'تنظیمات',
    openMenu: 'باز کردن منوی ناوبری',
    closeMenu: 'بستن منوی ناوبری',
    primaryNavigation: 'ناوبری اصلی',
  },
  controls: {
    switchToEnglish: 'English',
    switchToPersian: 'فارسی',
    switchToDark: 'فعال‌سازی پوسته تیره',
    switchToLight: 'فعال‌سازی پوسته روشن',
    themeLight: 'روشن',
    themeDark: 'تیره',
    themeSystem: 'هماهنگ با سیستم',
    languageLabel: 'زبان رابط کاربری',
    themeLabel: 'پوسته نمایش',
    inspectNormalization: 'آزمایش نرمال‌سازی متن فارسی',
    reset: 'بازنشانی',
    goToDashboard: 'بازگشت به داشبورد',
    viewDataSources: 'مشاهده منابع داده',
    openSettings: 'تنظیمات سامانه',
    trySample: 'درج نمونه',
    clearInput: 'پاک کردن متن',
  },
  dashboard: {
    title: 'داشبورد',
    description: 'نمای کلی زیرساخت، پیکربندی کشور ایران و وضعیت واقعی ماژول‌های فاز صفر.',
    countrySummaryTitle: 'پیکربندی کشور فعال',
    countryLabel: 'کشور',
    countryCodeLabel: 'کد ISO',
    localeLabel: 'زبان پیش‌فرض',
    directionLabel: 'جهت چیدمان',
    timeZoneLabel: 'منطقه زمانی',
    displayCalendarLabel: 'تقویم نمایشی',
    internalDateLabel: 'قالب تاریخ داخلی',
    currentReferenceDate: 'تاریخ مرجع نمایشی (شمسی)',
    internalIsoLabel: 'مقدار داخلی (ISO 8601)',
    adminHierarchyLabel: 'ساختار تقسیمات کشوری',
    categoriesTitle: 'گروه‌های دسته‌بندی کسب‌وکار',
    categoriesSubtitle: 'تعاریف دوزبانه دسته‌ها (فاقد هرگونه رکورد کسب‌وکار یا آمار ساختگی)',
    dataIntegrityTitle: 'اصول یکپارچگی داده',
    dataIntegritySubtitle: 'در این پلتفرم، نبود رکورد هرگز به معنای عدم وجود کسب‌وکار در دنیای واقعی نیست.',
    readinessTitle: 'وضعیت پیاده‌سازی ماژول‌ها',
    readinessSubtitle: 'گزارش شفاف بخش‌های آماده در فاز صفر و بخش‌های موکول‌شده به فازهای بعدی.',
    datasetStatusHeading: 'وضعیت داده‌های واقعی',
    noDatasetLoaded: 'هیچ مجموعه‌داده‌ای بارگذاری نشده است',
    noDatasetDetail: 'در فاز صفر، هیچ اتصال خارجی یا فایل داده کسب‌وکار فعال نیست. تمامی مقادیر تحلیلی تا زمان ورود داده واقعی نمایش داده نمی‌شوند.',
    loadedBusinessRecords: 'رکوردهای کسب‌وکار',
    geographicCoverage: 'پوشش جغرافیایی',
    competitorInsights: 'تحلیل رقبا',
    datasetFreshness: 'به‌روزرسانی داده',
    statusFoundation: 'زیرساخت آماده',
    statusPlanned: 'در انتظار فازهای بعدی',
    statusNotConnected: 'متصل نشده',
    columnModule: 'ماژول',
    columnScope: 'محدوده',
    columnStage: 'وضعیت',
  },
  explore: {
    title: 'کاوش نقشه',
    description: 'بستر آینده برای کاوش جغرافیایی، مرزهای اداری و لایه‌های داده ایران.',
    emptyTitle: 'لایه نقشه در فاز صفر فعال نیست',
    emptyBody: 'هیچ کاشی نقشه خارجی، سرویس Overpass یا فایل مرز اداری در این فاز متصل نشده است تا از نمایش داده‌های ساختگی یا نادرست جلوگیری شود.',
    boundsHeading: 'مختصات پیکربندی‌شده ایران',
    centerLabel: 'مرکز پیش‌فرض نقشه',
    boundsLabel: 'محدوده جغرافیایی (Bounding Box)',
    boundaryLayerStatus: 'لایه مرزهای اداری',
    tileLayerStatus: 'لایه کاشی نقشه',
    notLoaded: 'بارگذاری نشده',
    plannedCapabilitiesTitle: 'قابلیت‌های برنامه‌ریزی‌شده برای فازهای بعدی',
  },
  businesses: {
    title: 'کسب‌وکارها',
    description: 'طرحواره داده کسب‌وکار، تفکیک متن نمایشی و جستجو و رجیستری تعاریف دوزبانه.',
    emptyTitle: 'هیچ رکورد کسب‌وکاری ثبت نشده است',
    emptyBody: 'این بخش در فاز صفر تنها قراردادهای داده و تعاریف دسته‌بندی را ارائه می‌دهد و فاقد هرگونه داده نمونه یا جعلی است.',
    schemaHeading: 'اجزای کلیدی طرحواره کسب‌وکار',
    schemaSubtitle: 'ساختار ذخیره‌سازی طراحی‌شده برای فاز ورود داده',
    fieldDisplayText: 'متن نمایشی اصلی (displayText) — بدون دستکاری',
    fieldSearchText: 'متن جستجوی نرمال‌شده (searchText) — برای نمایه‌سازی دقیق فارسی',
    fieldProvenance: 'منشأ داده و زمان بازیابی (provenance & retrievedAtIso)',
    fieldConfidence: 'سطح اطمینان داده (confidence)',
    fieldIntegrity: 'وضعیت یکپارچگی داده (integrityStatus)',
    categoryDefinitionsHeading: 'مرور تعاریف دسته‌بندی دوزبانه',
    categoriesCountLabel: 'تعریف گروه فعال',
    searchLabel: 'جستجو در تعاریف دسته (با نرمال‌سازی فارسی)',
    searchPlaceholder: 'مثال: رستوران، سلامت، خدمات مالي، ۲...',
    noMatchingCategories: 'هیچ تعریف دسته‌ای با عبارت جستجو‌شده مطابقت نداشت.',
  },
  marketAnalysis: {
    title: 'تحلیل بازار',
    description: 'زیرساخت ماژول‌های تحلیل رقابت، پوشش داده، شکاف بازار و سناریوهای جغرافیایی.',
    emptyTitle: 'موتورهای تحلیل در فاز صفر پیاده‌سازی نشده‌اند',
    emptyBody: 'بدون داده واقعی، هیچ شاخص فرصت، امتیاز رقابت یا درصد پوشش محاسبه یا نمایش داده نمی‌شود.',
    modulesHeading: 'قابلیت‌های تحلیلی برنامه‌ریزی‌شده',
  },
  reports: {
    title: 'گزارش‌ها',
    description: 'بستر آینده برای تولید گزارش‌های تحلیلی قابل ارجاع و خروجی استاندارد داده‌ها.',
    emptyTitle: 'هنوز گزارشی تولید نشده است',
    emptyBody: 'تولید گزارش تنها پس از اتصال منابع داده تاییدشده و فعال‌سازی ماژول‌های تحلیلی امکان‌پذیر خواهد بود.',
    principlesHeading: 'اصول گزارش‌دهی آتی',
  },
  dataSources: {
    title: 'منابع داده',
    description: 'فهرست مستند منابع داده کاندید برای ایران، شرایط مجوز و وضعیت فعلی اتصال.',
    noticeTitle: 'تمامی اتصالات خارجی در فاز صفر غیرفعال هستند',
    noticeBody: 'فایل PBF ایران دانلود نشده و هیچ درخواستی به Overpass، Google APIs یا سرویس‌های دیگر ارسال نمی‌شود.',
    statusDisabledPhase0: 'غیرفعال در فاز صفر',
    statusPlannedOnly: 'فقط در مرحله برنامه‌ریزی',
    statusEnabled: 'فعال',
    licenseLabel: 'مجوز',
    attributionLabel: 'الزام ارجاع (Attribution)',
    attributionYes: 'بله، الزامی است',
    attributionNo: 'بسته به مالکیت کاربر',
    intendedUseLabel: 'کاربرد موردنظر',
    limitationsLabel: 'محدودیت‌های شناخته‌شده',
    refreshLabel: 'راهبرد به‌روزرسانی',
    availabilityLabel: 'وضعیت دسترسی داده',
    docReferenceNote: 'مستندات کامل در فایل docs/data/IRAN_DATA_SOURCES.md نگهداری می‌شود.',
  },
  settings: {
    title: 'تنظیمات',
    description: 'مدیریت زبان، جهت چیدمان، پوسته ظاهری، بررسی پیکربندی ایران و ابزار نرمال‌سازی متن فارسی.',
    localizationSection: 'زبان و جهت چیدمان',
    localizationHint: 'تغییر زبان به‌صورت آنی جهت چیدمان (RTL/LTR)، برچسب‌ها، اعداد و تقویم نمایشی را به‌روزرسانی می‌کند.',
    appearanceSection: 'پوسته نمایش',
    appearanceHint: 'انتخاب بین پوسته روشن، تیره یا هماهنگ با تنظیمات سیستم عامل.',
    countrySection: 'پیکربندی کشور',
    countryHint: 'معماری مبتنی بر داده است و از افزودن کشورهای جدید در آینده پشتیبانی می‌کند.',
    countryLockedNote: 'در فاز صفر، تنها کشور ایران (IR) پیکربندی شده است.',
    normalizerSection: 'آزمایشگر نرمال‌سازی متن فارسی',
    normalizerHint: 'این ابزار نمایشی نیست؛ مستقیماً تابع واقعی @packages/data-normalizer را اجرا می‌کند تا حفظ متن اصلی و تولید متن جستجو را بررسی کنید.',
    inputLabel: 'متن ورودی فارسی یا ترکیبی',
    inputPlaceholder: 'متنی شامل ي/ك عربی، ارقام فارسی یا عربی و نیم‌فاصله وارد کنید...',
    halfSpaceModeLabel: 'رفتار با نیم‌فاصله (ZWNJ)',
    halfSpaceSpace: 'تبدیل به فاصله (پیشنهادی برای جستجو)',
    halfSpacePreserve: 'حفظ نیم‌فاصله',
    halfSpaceRemove: 'حذف نیم‌فاصله',
    outputDisplayLabel: 'متن نمایشی اصلی (بدون تغییر)',
    outputSearchLabel: 'متن نرمال‌شده برای جستجو',
    outputNote: 'مقایسه دقیق حفظ متن اصلی در برابر نسخه نمایه‌سازی‌شده.',
    samplesLabel: 'نمونه‌های آزمایشی سریع',
  },
  errors: {
    boundaryTitle: 'خطای غیرمنتظره در نمایش صفحه',
    boundaryMessage: 'در اجرای این بخش خطایی رخ داد. می‌توانید دوباره تلاش کنید یا به داشبورد بازگردید.',
    retry: 'تلاش مجدد',
    notFoundTitle: 'صفحه مورد نظر یافت نشد',
    notFoundMessage: 'نشانی وارد‌شده در مسیرهای فاز صفر MAPINTEL IR وجود ندارد.',
  },
  footer: {
    note: 'MAPINTEL IR · زیرساخت، ورود داده، نقشه برداری و موتورهای تحلیل · بدون داده ساختگی',
  },
};

const EN_DICTIONARY: TranslationDictionary = {
  brand: {
    wordmark: 'MAPINTEL',
    subtitle: 'Iran · Phase 0',
    phaseNote: 'Foundation & Iran Configuration',
  },
  nav: {
    dashboard: 'Dashboard',
    explore: 'Explore Map',
    businesses: 'Businesses',
    marketAnalysis: 'Market Analysis',
    reports: 'Reports',
    dataSources: 'Data Sources',
    settings: 'Settings',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    primaryNavigation: 'Primary navigation',
  },
  controls: {
    switchToEnglish: 'English',
    switchToPersian: 'فارسی',
    switchToDark: 'Switch to dark theme',
    switchToLight: 'Switch to light theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    languageLabel: 'Interface language',
    themeLabel: 'Display theme',
    inspectNormalization: 'Test Persian normalizer',
    reset: 'Reset',
    goToDashboard: 'Back to Dashboard',
    viewDataSources: 'View Data Sources',
    openSettings: 'Open Settings',
    trySample: 'Load sample',
    clearInput: 'Clear input',
  },
  dashboard: {
    title: 'Dashboard',
    description: 'Overview of the foundation architecture, Iran configuration, and honest Phase 0 module status.',
    countrySummaryTitle: 'Active Country Configuration',
    countryLabel: 'Country',
    countryCodeLabel: 'ISO Code',
    localeLabel: 'Default Locale',
    directionLabel: 'Direction',
    timeZoneLabel: 'Time Zone',
    displayCalendarLabel: 'Display Calendar',
    internalDateLabel: 'Internal Date Format',
    currentReferenceDate: 'Reference display date',
    internalIsoLabel: 'Internal value (ISO 8601)',
    adminHierarchyLabel: 'Administrative Hierarchy',
    categoriesTitle: 'Business Category Groups',
    categoriesSubtitle: 'Bilingual taxonomy definitions only (zero business records or fabricated metrics)',
    dataIntegrityTitle: 'Data Integrity Principles',
    dataIntegritySubtitle: 'Absence of a record in loaded data never proves a real-world business does not exist.',
    readinessTitle: 'Module Implementation Status',
    readinessSubtitle: 'Transparent tracking of Phase 0 foundations versus capabilities deferred to later phases.',
    datasetStatusHeading: 'Live Dataset Status',
    noDatasetLoaded: 'No dataset loaded',
    noDatasetDetail: 'External providers and local business datasets are intentionally disabled in Phase 0. Analytical metrics remain empty until verified data is connected.',
    loadedBusinessRecords: 'Business Records',
    geographicCoverage: 'Geographic Coverage',
    competitorInsights: 'Competitor Insights',
    datasetFreshness: 'Dataset Freshness',
    statusFoundation: 'Foundation ready',
    statusPlanned: 'Deferred to later phase',
    statusNotConnected: 'Not connected',
    columnModule: 'Module',
    columnScope: 'Scope',
    columnStage: 'Status',
  },
  explore: {
    title: 'Explore Map',
    description: 'Future workspace for geographic exploration, administrative boundaries, and spatial layers in Iran.',
    emptyTitle: 'Map layers are not active in Phase 0',
    emptyBody: 'No external map tiles, Overpass queries, or administrative boundary polygons are connected yet, avoiding fabricated or unverified geographic output.',
    boundsHeading: 'Configured Iran Coordinates',
    centerLabel: 'Default map center',
    boundsLabel: 'Bounding box',
    boundaryLayerStatus: 'Administrative boundary layer',
    tileLayerStatus: 'Map tile layer',
    notLoaded: 'Not loaded',
    plannedCapabilitiesTitle: 'Planned capabilities for later phases',
  },
  businesses: {
    title: 'Businesses',
    description: 'Business record schema, display vs search text separation, and bilingual category definitions.',
    emptyTitle: 'No business records loaded',
    emptyBody: 'Phase 0 ships only data contracts and taxonomy definitions — never fabricated business datasets.',
    schemaHeading: 'Core Business Record Schema',
    schemaSubtitle: 'Validation contract prepared for future ingestion',
    fieldDisplayText: 'Original display text (displayText) — never mutated',
    fieldSearchText: 'Normalized search text (searchText) — indexed safely for Persian queries',
    fieldProvenance: 'Source provenance & retrieval timestamp (provenance & retrievedAtIso)',
    fieldConfidence: 'Data confidence assessment (confidence)',
    fieldIntegrity: 'Data integrity status (integrityStatus)',
    categoryDefinitionsHeading: 'Browse Bilingual Category Definitions',
    categoriesCountLabel: 'active group definitions',
    searchLabel: 'Filter category definitions (Persian-normalized matching)',
    searchPlaceholder: 'Try: restaurant, healthcare, خدمات مالي, ۲...',
    noMatchingCategories: 'No category definitions matched your search query.',
  },
  marketAnalysis: {
    title: 'Market Analysis',
    description: 'Architectural shell for coverage analysis, competitor intelligence, market gaps, and scenario modeling.',
    emptyTitle: 'Analysis engines are not implemented in Phase 0',
    emptyBody: 'Without verified datasets, no opportunity scores, competitor counts, or coverage percentages are computed or displayed.',
    modulesHeading: 'Planned analysis capabilities',
  },
  reports: {
    title: 'Reports',
    description: 'Future workspace for auditable analytical reports and standardized exports.',
    emptyTitle: 'No reports generated yet',
    emptyBody: 'Report generation requires connected data sources and verified analytical outputs from later phases.',
    principlesHeading: 'Future reporting principles',
  },
  dataSources: {
    title: 'Data Sources',
    description: 'Documented candidate data sources for Iran, licensing notes, limitations, and connection status.',
    noticeTitle: 'All external integrations remain disabled in Phase 0',
    noticeBody: 'The Iran PBF extract has not been downloaded, and no connections are made to Overpass, Google APIs, or other external providers.',
    statusDisabledPhase0: 'Disabled in Phase 0',
    statusPlannedOnly: 'Planned only',
    statusEnabled: 'Enabled',
    licenseLabel: 'License',
    attributionLabel: 'Attribution Required',
    attributionYes: 'Yes, required',
    attributionNo: 'Depends on user ownership',
    intendedUseLabel: 'Intended Use',
    limitationsLabel: 'Known Limitations',
    refreshLabel: 'Refresh Strategy',
    availabilityLabel: 'Data Availability',
    docReferenceNote: 'Full documentation is maintained in docs/data/IRAN_DATA_SOURCES.md.',
  },
  settings: {
    title: 'Settings',
    description: 'Manage language, layout direction, visual theme, Iran country configuration, and Persian text normalization.',
    localizationSection: 'Language & Direction',
    localizationHint: 'Switching language immediately updates RTL/LTR direction, labels, digit formatting, and display calendar.',
    appearanceSection: 'Appearance',
    appearanceHint: 'Choose between light mode, dark mode, or system preference.',
    countrySection: 'Country Configuration',
    countryHint: 'Country settings are data-driven and extensible for future expansion.',
    countryLockedNote: 'Only Iran (IR) is configured during Phase 0.',
    normalizerSection: 'Persian Text Normalization Inspector',
    normalizerHint: 'Executes @packages/data-normalizer directly so you can verify original display text remains intact alongside normalized search text.',
    inputLabel: 'Persian or mixed input text',
    inputPlaceholder: 'Enter text with Arabic Yeh/Kaf, Persian/Arabic digits, or half-spaces...',
    halfSpaceModeLabel: 'Half-space (ZWNJ) handling',
    halfSpaceSpace: 'Replace with space (recommended for search)',
    halfSpacePreserve: 'Preserve half-space',
    halfSpaceRemove: 'Remove half-space',
    outputDisplayLabel: 'Original display text (unchanged)',
    outputSearchLabel: 'Normalized search text',
    outputNote: 'Side-by-side verification of display preservation vs search indexing.',
    samplesLabel: 'Quick test samples',
  },
  errors: {
    boundaryTitle: 'Unexpected rendering error',
    boundaryMessage: 'An error occurred while rendering this view. Try again or return to the dashboard.',
    retry: 'Try again',
    notFoundTitle: 'Page not found',
    notFoundMessage: 'The requested path does not exist in MAPINTEL IR Phase 0.',
  },
  footer: {
    note: 'MAPINTEL IR · Foundation, Ingestion, Vector Map & Analytics Engines · Zero fabricated data',
  },
};

const DICTIONARIES: Readonly<Record<LocaleCode, TranslationDictionary>> = {
  'fa-IR': FA_DICTIONARY,
  en: EN_DICTIONARY,
};

export function getDictionary(locale: LocaleCode): TranslationDictionary {
  return DICTIONARIES[locale];
}
