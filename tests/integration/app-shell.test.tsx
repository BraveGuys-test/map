import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it} from 'vitest';
import {AppRoot} from '@/app/AppRoot';
import {useAppStore} from '@/store/useAppStore';

describe('MAPINTEL IR application shell integration', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    useAppStore.setState({
      countryCode: 'IR',
      locale: 'fa-IR',
      theme: 'light',
      sidebarOpen: false,
    });
  });

  it('renders Persian RTL dashboard with all 7 required navigation items', () => {
    render(<AppRoot />);

    expect(document.documentElement.lang).toBe('fa-IR');
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('link', {name: 'داشبورد'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'کاوش نقشه'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'کسب‌وکارها'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'تحلیل بازار'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'گزارش‌ها'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'منابع داده'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'تنظیمات'})).toBeInTheDocument();
    expect(screen.getByText(/هیچ مجموعه‌داده‌ای بارگذاری نشده است/)).toBeInTheDocument();
  });

  it('switches language to English LTR and toggles dark mode', () => {
    render(<AppRoot />);

    fireEvent.click(screen.getByRole('button', {name: 'English'}));
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('link', {name: 'Dashboard'})).toBeInTheDocument();
    expect(screen.getByRole('link', {name: 'Data Sources'})).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', {name: 'Switch to dark theme'}));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('navigates to Explore and renders the Natural Earth vector map', () => {
    render(<AppRoot />);
    fireEvent.click(screen.getByRole('link', {name: 'کاوش نقشه'}));
    expect(screen.getByRole('img', {name: /نقشه برداری تعاملی ایران/})).toBeInTheDocument();
  });

  it('navigates to Settings and executes the live Persian normalizer', () => {
    render(<AppRoot />);

    fireEvent.click(screen.getByRole('link', {name: 'تنظیمات'}));
    const input = screen.getByLabelText(/متن ورودی فارسی یا ترکیبی/);
    fireEvent.change(input, {target: {value: '  شركت فناوري پلاک ۱۲  '}});

    expect(screen.getByTestId('normalizer-display-output').textContent).toBe(
      '  شركت فناوري پلاک ۱۲  ',
    );
    expect(screen.getByTestId('normalizer-search-output').textContent).toBe(
      'شرکت فناوری پلاک 12',
    );
  });

  it('navigates to Data Sources and displays importer plus disabled external sources', () => {
    render(<AppRoot />);

    fireEvent.click(screen.getByRole('link', {name: 'منابع داده'}));
    expect(screen.getByRole('button', {name: 'انتخاب فایل'})).toBeInTheDocument();
    expect(screen.getByText(/اوپن‌استریت‌مپ/)).toBeInTheDocument();
    expect(screen.getByText(/Geofabrik/)).toBeInTheDocument();
    expect(screen.getByText(/OCHA \/ HDX/)).toBeInTheDocument();
  });
});
