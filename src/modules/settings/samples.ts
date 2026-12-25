export const PERSIAN_NORMALIZER_SAMPLES = [
  {
    id: 'arabic-letters',
    label: {fa: 'ي و ك عربی', en: 'Arabic Yeh & Kaf'},
    text: 'شركت فناوري اطلاعات پارس',
  },
  {
    id: 'digits-and-address',
    label: {fa: 'ارقام فارسی/عربی و فاصله اضافه', en: 'Digits & extra whitespace'},
    text: '  خیابان ولیعصر،   پلاک ۱۲۴  واحد ٣  ',
  },
  {
    id: 'half-space',
    label: {fa: 'نیم‌فاصله (ZWNJ)', en: 'Half-space (ZWNJ)'},
    text: 'کسب\u200cوکارهای خدمات مالی و فروشگاه\u200cهای زنجیره\u200cای',
  },
  {
    id: 'diacritics',
    label: {fa: 'اعراب و کشیده', en: 'Diacritics & tatweel'},
    text: 'رِستورانِ سُنّـــتی تِهران',
  },
] as const;
