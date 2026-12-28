import { useI18n } from "../../../shared/i18n/I18nProvider";
import ConfirmationModal from "../../../shared/ui/modal/ConfirmationModal";
import type { ConversationSummary } from "../model/types";

export default function ConversationDeleteDialog({
  conversation,
  onClose,
  onConfirm,
}: {
  conversation: ConversationSummary;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <ConfirmationModal
      title={t("Delete conversation")}
      message={t("Delete the conversation with {name} for both participants? All messages will be permanently removed.", {
        name: conversation.user?.name ?? t("this user"),
      })}
      confirmLabel="Delete"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
