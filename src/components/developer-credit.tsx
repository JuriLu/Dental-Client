import Constants from "expo-constants";
import type { JSX } from "react";
import { useTranslation } from "react-i18next";

import type { TextTone } from "@/theme";

import { AppText } from "./app-text";

const DEVELOPER = { name: "JL", year: "2026" } as const;

/** The small "who built this" line, with the app version under it. */
export function DeveloperCredit({
  tone = "muted",
}: {
  tone?: TextTone;
}): JSX.Element {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version;
  return (
    <>
      <AppText variant="fine" tone={tone} align="center">
        {t("common.developedBy", DEVELOPER)}
      </AppText>
      {version ? (
        <AppText variant="fine" tone={tone} align="center">
          {t("common.version", { version })}
        </AppText>
      ) : null}
    </>
  );
}
