"use client";

import { useI18n } from "../../../shared/i18n/I18nProvider";
export default function AIChatTrigger() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="messages-link ai-chat-trigger"
      aria-label={t("Open AI chat")}
      aria-haspopup="dialog"
      data-open-ai-chat
    >
      <span className="material-icons" aria-hidden="true">
        smart_toy
      </span>
    </button>
  );
}
