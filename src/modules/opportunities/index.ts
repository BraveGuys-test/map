export const MARKET_ANALYSIS_MODULES = [
  {
    id: 'coverage',
    title: {fa: 'تحلیل کیفیت و پوشش داده', en: 'Data Quality & Coverage Analysis'},
    description: {
      fa: 'سنجش پراکندگی و کامل‌بودن داده‌ها پیش از هرگونه نتیجه‌گیری بازاری.',
      en: 'Measure dataset completeness and spatial distribution before drawing market conclusions.',
    },
  },
  {
    id: 'competitors',
    title: {fa: 'هوش رقابت', en: 'Competitor Intelligence'},
    description: {
      fa: 'بررسی حضور و تراکم بازیگران شناخته‌شده بر اساس داده‌های دارای منشأ مشخص.',
      en: 'Assess presence and density of recorded competitors backed by verifiable provenance.',
    },
  },
  {
    id: 'market-gaps',
    title: {fa: 'کشف شکاف بازار', en: 'Market Gap Discovery'},
    description: {
      fa: 'شناسایی مناطق کم‌برخوردار تنها پس از کنترل کمبود پوشش داده.',
      en: 'Identify underserved areas strictly after accounting for source coverage limitations.',
    },
  },
  {
    id: 'opportunities',
    title: {fa: 'امتیازدهی فرصت', en: 'Opportunity Scoring'},
    description: {
      fa: 'رتبه‌بندی شفاف و قابل توضیح مناطق بر اساس شاخص‌های قابل راستی‌آزمایی.',
      en: 'Transparent, explainable scoring backed by verifiable indicators in future phases.',
    },
  },
  {
    id: 'scenarios',
    title: {fa: 'تحلیل سناریوی جغرافیایی', en: 'Geographic Scenario Analysis'},
    description: {
      fa: 'مقایسه گزینه‌های مکانی مختلف برای راه‌اندازی یا توسعه کسب‌وکار.',
      en: 'Compare candidate locations for launching or expanding business operations.',
    },
  },
  {
    id: 'comparison',
    title: {fa: 'مقایسه مناطق و دسته‌ها', en: 'Region & Category Comparison'},
    description: {
      fa: 'مقایسه هم‌زمان چند منطقه یا رسته شغلی بر اساس داده‌های هم‌تراز.',
      en: 'Side-by-side comparison of regions or business categories on aligned datasets.',
    },
  },
] as const;
