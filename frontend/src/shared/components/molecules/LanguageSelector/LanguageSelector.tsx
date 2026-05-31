import { useTranslation } from 'react-i18next';
import { env } from '../../../../config/env';

export function LanguageSelector() {
  const { i18n, t } = useTranslation();

  return (
    <label className="flex items-center gap-2 text-sm text-casino-muted">
      <span>{t('language.label')}</span>
      <select
        value={i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        className="rounded-md border border-casino-green/40 bg-casino-surface px-2 py-1 text-casino-text"
      >
        {env.supportedLocales.map((locale) => (
          <option key={locale} value={locale}>
            {locale}
          </option>
        ))}
      </select>
    </label>
  );
}
