# E2E Verification Notes

Interactive browser verification for Phase 0 is executed against the running development server (`http://localhost:3000`) using headless Chromium (`playwright-cli`) covering:

- Initial Persian RTL dashboard load (`fa-IR`, `dir="rtl"`, zero fake metrics)
- Navigation across all 7 primary routes
- Language switch (`fa-IR` ↔ `en`) and RTL/LTR direction flip
- Light/dark theme toggle contrast check
- Live Persian text normalization inspector on `/settings`
- Responsive mobile reflow (`390x844`) and drawer navigation
