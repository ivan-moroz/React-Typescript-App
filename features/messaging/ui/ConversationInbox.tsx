import { T } from "../../../shared/i18n/I18nProvider";
import type { ConversationSummary } from "../model/types";
import ConversationList from "./ConversationList";

export default function ConversationInbox({
  loading,
  error,
  conversations,
  cursor,
  loadingMore,
  serverNavigation,
  onSelect,
  onDelete,
  onRetry,
  onLoadOlder,
}: {
  loading: boolean;
  error: string;
  conversations: ConversationSummary[];
  cursor: string | null;
  loadingMore: boolean;
  serverNavigation: boolean;
  onSelect: (conversation: ConversationSummary) => void;
  onDelete: (conversation: ConversationSummary) => void;
  onRetry: () => void;
  onLoadOlder: () => void;
}) {
  return (
    <>
      {loading && (
        <p role="status" className="messaging-empty">
          <T id={"Loading conversations…"} />
        </p>
      )}
      {error && (
        <div className="messaging-error">
          <p role="alert"><T id={error} /></p>
          <button type="button" onClick={onRetry}>
            <T id={"Retry"} />
          </button>
        </div>
      )}
      {!loading && !error && conversations.length === 0 && (
        <p className="messaging-empty">
          <T id={"No conversations yet. Search for a user to say hello."} />
        </p>
      )}
      <ConversationList
        conversations={conversations}
        onSelect={onSelect}
        serverNavigation={serverNavigation}
        onDelete={onDelete}
      />
      {cursor && (
        <button
          className="messaging-more"
          type="button"
          disabled={loadingMore}
          onClick={onLoadOlder}
        >
          {loadingMore ? "Loading…" : "Older conversations"}
        </button>
      )}
    </>
  );
}
