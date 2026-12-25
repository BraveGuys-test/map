import {useMemo, useState} from 'react';
import {
  createNormalizedTextPair,
  type HalfSpaceMode,
} from '@packages/data-normalizer/src/index';
import {getLocalizedText, type LocaleCode} from '@packages/shared/src/index';
import {PageHeader} from '@/components/PageHeader';
import {useI18n} from '@/hooks/useI18n';
import {PERSIAN_NORMALIZER_SAMPLES} from '@/modules/settings/samples';
import {useAppStore} from '@/store/useAppStore';
import type {ThemeMode} from '@/types/app';

export function SettingsPage() {
  const {dict, locale} = useI18n();
  const country = useAppStore((state) => state.getActiveCountry());
  const theme = useAppStore((state) => state.theme);
  const setLocale = useAppStore((state) => state.setLocale);
  const setTheme = useAppStore((state) => state.setTheme);

  const [sampleInput, setSampleInput] = useState<string>(PERSIAN_NORMALIZER_SAMPLES[0].text);
  const [halfSpaceMode, setHalfSpaceMode] = useState<HalfSpaceMode>('space');

  const normalizedPair = useMemo(
    () =>
      createNormalizedTextPair(sampleInput, {
        halfSpaceMode,
        lowercase: true,
      }),
    [sampleInput, halfSpaceMode],
  );

  const localeOptions: readonly {value: LocaleCode; label: string; meta: string}[] = [
    {value: 'fa-IR', label: 'فارسی (پیش‌فرض)', meta: 'fa-IR · RTL · Jalali'},
    {value: 'en', label: 'English', meta: 'en · LTR · Gregorian'},
  ];

  const themeOptions: readonly {value: ThemeMode; label: string}[] = [
    {value: 'light', label: dict.controls.themeLight},
    {value: 'dark', label: dict.controls.themeDark},
    {value: 'system', label: dict.controls.themeSystem},
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={dict.settings.title} description={dict.settings.description} />

      {/* Localization & Theme */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {dict.settings.localizationSection}
          </h2>
          <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
            {dict.settings.localizationHint}
          </p>

          <fieldset className="mt-5 space-y-2.5">
            <legend className="sr-only">{dict.controls.languageLabel}</legend>
            {localeOptions.map((option) => {
              const active = locale === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setLocale(option.value)}
                  aria-pressed={active}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-lg border px-4 py-2.5 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 ${
                    active
                      ? 'border-cyan-700 bg-cyan-50 text-cyan-950 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-sm font-medium">{option.label}</span>
                  <span dir="ltr" className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {option.meta}
                  </span>
                </button>
              );
            })}
          </fieldset>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {dict.settings.appearanceSection}
          </h2>
          <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
            {dict.settings.appearanceHint}
          </p>

          <div
            role="group"
            aria-label={dict.controls.themeLabel}
            className="mt-5 grid grid-cols-3 gap-2"
          >
            {themeOptions.map((option) => {
              const active = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  aria-pressed={active}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 ${
                    active
                      ? 'border-cyan-700 bg-cyan-50 text-cyan-950 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {dict.settings.countrySection}
            </h3>
            <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
              {dict.settings.countryHint}
            </p>
            <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
              {getLocalizedText(country.name, locale)}
              <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span dir="ltr" className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {country.code} · {country.timeZone} · {country.currencyCode}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {dict.settings.countryLockedNote}
            </p>
          </div>
        </section>
      </div>

      {/* Live Persian Text Normalization Inspector */}
      <section
        id="normalizer"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {dict.settings.normalizerSection}
          </h2>
          <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
            {dict.settings.normalizerHint}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label
              htmlFor="persian-normalizer-input"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {dict.settings.inputLabel}
            </label>
            <input
              id="persian-normalizer-input"
              type="text"
              value={sampleInput}
              onChange={(event) => setSampleInput(event.target.value)}
              placeholder={dict.settings.inputPlaceholder}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:outline-2 focus:outline-offset-0 focus:outline-cyan-700/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
            />
          </div>

          <div>
            <label
              htmlFor="half-space-mode-select"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {dict.settings.halfSpaceModeLabel}
            </label>
            <select
              id="half-space-mode-select"
              value={halfSpaceMode}
              onChange={(event) => setHalfSpaceMode(event.target.value as HalfSpaceMode)}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-700 focus:outline-2 focus:outline-offset-0 focus:outline-cyan-700/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400"
            >
              <option value="space">{dict.settings.halfSpaceSpace}</option>
              <option value="preserve">{dict.settings.halfSpacePreserve}</option>
              <option value="remove">{dict.settings.halfSpaceRemove}</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {dict.settings.samplesLabel}:
          </span>
          {PERSIAN_NORMALIZER_SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => setSampleInput(sample.text)}
              className="min-h-[34px] rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {getLocalizedText(sample.label, locale)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSampleInput('')}
            className="min-h-[34px] rounded-md px-2.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-700 dark:text-slate-400 dark:hover:text-slate-100"
          >
            {dict.controls.clearInput}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-2 dark:border-slate-800">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {dict.settings.outputDisplayLabel}
            </p>
            <div
              data-testid="normalizer-display-output"
              className="min-h-[44px] rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"
            >
              {normalizedPair.displayText || '—'}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {dict.settings.outputSearchLabel}
            </p>
            <div
              data-testid="normalizer-search-output"
              className="min-h-[44px] rounded-lg bg-cyan-50/70 px-3.5 py-2.5 font-mono text-sm text-cyan-950 dark:bg-sky-500/10 dark:text-sky-100"
            >
              {normalizedPair.searchText || '—'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
