import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, PickerModal } from '@/components';
import { LANGUAGES } from '@/lib/i18n';
import type { Language } from '@/types/api';

type LanguageSelectProps = {
  value: Language;
  onChange: (language: Language) => void;
  loading?: boolean;
};

/** A dropdown for the language a pro-forma is written in. */
export function LanguageSelect({ value, onChange, loading = false }: LanguageSelectProps): JSX.Element {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        title={`${t('invoices.pdfLanguage')}: ${t(`languages.${value}`)}`}
        icon="language"
        variant="outline"
        loading={loading}
        disabled={loading}
        onPress={() => setOpen(true)}
      />
      <PickerModal visible={open} onClose={() => setOpen(false)}>
        {LANGUAGES.map((language) => (
          <Button
            key={language}
            title={t(`languages.${language}`)}
            icon={language === value ? 'check' : undefined}
            variant={language === value ? 'secondary' : 'ghost'}
            onPress={() => {
              setOpen(false);
              if (language !== value) onChange(language);
            }}
          />
        ))}
      </PickerModal>
    </>
  );
}
