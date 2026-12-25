export const REPORT_PRINCIPLES = [
  {
    id: 'provenance',
    title: {fa: 'درج منشأ و زمان بازیابی', en: 'Source provenance & timestamps'},
    description: {
      fa: 'هر گزارش آینده باید دقیقاً مشخص کند که داده‌ها از کدام منبع و در چه زمانی دریافت شده‌اند.',
      en: 'Every future report must disclose which sources were consulted and when they were retrieved.',
    },
  },
  {
    id: 'integrity',
    title: {fa: 'جداسازی نبود داده از نبود کسب‌وکار', en: 'Honest absence labeling'},
    description: {
      fa: 'موارد ثبت‌نشده با برچسب NOT_FOUND_IN_AVAILABLE_DATA گزارش می‌شوند.',
      en: 'Missing records are explicitly reported as NOT_FOUND_IN_AVAILABLE_DATA.',
    },
  },
  {
    id: 'export-formats',
    title: {fa: 'خروجی‌های استاندارد', en: 'Standardized export formats'},
    description: {
      fa: 'پشتیبانی آتی از قالب‌های قابل استفاده در پژوهش، GIS و ابزارهای صفحه‌گسترده.',
      en: 'Future support for structured exports suited for research, GIS, and spreadsheets.',
    },
  },
] as const;
