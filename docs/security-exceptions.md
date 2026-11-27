# Temporary Security Exceptions

## SEC-2026-08-NEXT-POSTCSS

- **Owner:** Platform Engineering
- **Dependency:** `next` → `postcss`
- **Severity:** High
- **Expires:** 30 September 2026
- **Reason:** npm requires the breaking Next.js 16 migration to replace the affected internal PostCSS version.
- **Exposure:** PostCSS runs at build time against trusted repository CSS. The application does not accept attacker-provided CSS or source maps for compilation.
- **Mitigation:** CI builds only reviewed repository code; production does not expose PostCSS as a request-time parser; critical public routes remain covered by build and bundle-budget checks.
- **Exit:** Complete the Next.js 16 and React compatibility migration, run the full production build and route smoke suite, then remove this exception.
