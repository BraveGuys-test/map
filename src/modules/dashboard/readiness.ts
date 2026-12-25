import type {ModuleReadinessItem} from '@/types/app';

export const PHASE_ZERO_READINESS: readonly ModuleReadinessItem[] = [
  {
    id: 'country-config',
    routePath: '/settings',
    title: {fa: 'پیکربندی کشور ایران (IR)', en: 'Iran Country Configuration (IR)'},
    scopeNote: {
      fa: 'زبان فارسی، RTL، منطقه زمانی Asia/Tehran، تقویم شمسی و قالب ISO 8601',
      en: 'fa-IR locale, RTL direction, Asia/Tehran, Jalali display, ISO 8601 internal dates',
    },
    phaseLabel: {fa: 'فاز صفر', en: 'Phase 0'},
    isFoundationReady: true,
  },
  {
    id: 'persian-normalizer',
    routePath: '/settings',
    title: {fa: 'نرمال‌سازی متن فارسی', en: 'Persian Text Normalization'},
    scopeNote: {
      fa: 'تبدیل ي/ك عربی، ارقام فارسی و عربی، مدیریت نیم‌فاصله و حفظ متن اصلی',
      en: 'Arabic Yeh/Kaf, Persian/Arabic digits, half-space handling, unaltered display text',
    },
    phaseLabel: {fa: 'فاز صفر', en: 'Phase 0'},
    isFoundationReady: true,
  },
  {
    id: 'dataset-ingestion',
    routePath: '/data-sources',
    title: {fa: 'ورود داده CSV، JSON و GeoJSON', en: 'CSV, JSON & GeoJSON Ingestion'},
    scopeNote: {
      fa: 'اعتبارسنجی Zod، تطبیق خودکار ستون‌ها، ذخیره محلی IndexedDB و تشخیص تکرار',
      en: 'Zod validation, smart column mapping, local IndexedDB storage, duplicate check',
    },
    phaseLabel: {fa: 'فاز ۱', en: 'Phase 1'},
    isFoundationReady: true,
  },
  {
    id: 'map-exploration',
    routePath: '/explore',
    title: {fa: 'کاوش نقشه برداری ایران', en: 'Iran Vector Map Explorer'},
    scopeNote: {
      fa: 'مرز Natural Earth 50m، مراکز ۳۱ استان، زوم/پن، خوشه‌بندی و فیلتر فارسی',
      en: 'Natural Earth 50m outline, 31 province capitals, zoom/pan, grid clustering',
    },
    phaseLabel: {fa: 'فاز ۲', en: 'Phase 2'},
    isFoundationReady: true,
  },
  {
    id: 'business-discovery',
    routePath: '/businesses',
    title: {fa: 'کشف کسب‌وکارها و دسته‌بندی‌ها', en: 'Business Discovery & Categories'},
    scopeNote: {
      fa: 'جستجوی نرمال‌شده فارسی، نمایش وضعیت صادقانه داده و ۱۰ گروه دسته‌بندی دوزبانه',
      en: 'Persian-normalized search, honest absence states, 10 bilingual category groups',
    },
    phaseLabel: {fa: 'فاز ۲', en: 'Phase 2'},
    isFoundationReady: true,
  },
  {
    id: 'coverage-competitors',
    routePath: '/market-analysis',
    title: {fa: 'تحلیل پوشش، رقابت، شکاف، فرصت و سناریو', en: 'Coverage, Competitor & Opportunity Engines'},
    scopeNote: {
      fa: 'محاسبه واقعی Haversine، حلقه‌های رقابت، هشدار پوشش، امتیازدهی شفاف و ماتریس مقایسه',
      en: 'Real Haversine rings, coverage caveats, explainable scoring & comparison matrices',
    },
    phaseLabel: {fa: 'فاز ۳', en: 'Phase 3'},
    isFoundationReady: true,
  },
  {
    id: 'reports-exports',
    routePath: '/reports',
    title: {fa: 'گزارش‌های مستند و خروجی استاندارد', en: 'Provenance Reports & Exports'},
    scopeNote: {
      fa: 'تولید گزارش با درج منشأ و زمان بازیابی، خروجی CSV/JSON/GeoJSON و چاپ PDF',
      en: 'Provenance snapshots, UTF-8 BOM CSV, GeoJSON, JSON, and print-ready PDF',
    },
    phaseLabel: {fa: 'فاز ۳', en: 'Phase 3'},
    isFoundationReady: true,
  },
  {
    id: 'external-providers',
    routePath: '/data-sources',
    title: {fa: 'اتصال زنده به ارائه‌دهندگان خارجی', en: 'External Live Provider Connectors'},
    scopeNote: {
      fa: 'Overpass، Geofabrik PBF و OCHA/HDX نیازمند بررسی زیرساخت سرور و مجوز پیش از اتصال',
      en: 'Overpass, Geofabrik PBF & OCHA/HDX remain disabled pending backend review',
    },
    phaseLabel: {fa: 'اختیاری / آینده', en: 'External / Deferred'},
    isFoundationReady: false,
  },
];
