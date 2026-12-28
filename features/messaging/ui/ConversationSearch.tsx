import { useI18n } from "../../../shared/i18n/I18nProvider";
import { T } from "../../../shared/i18n/I18nProvider";
import type { MessagingUser } from "../model/types";
import type { ChangeEvent } from "react";

export default function ConversationSearch({
  query,
  users,
  searching,
  error,
  starting,
  active,
  onQueryChange,
  onStart,
}: {
  query: string;
  users: MessagingUser[];
  searching: boolean;
  error: string;
  starting: boolean;
  active: boolean;
  onQueryChange: (query: string) => void;
  onStart: (recipient: MessagingUser) => void;
}) {
  const { t } = useI18n();
  const onQueryChangeInput = (event: ChangeEvent<HTMLInputElement>) => {
    onQueryChange(event.target.value);
  };
  const onStartConversation = (recipient: MessagingUser) => () => {
    onStart(recipient);
  };

  return (
    <>
      <label className="messaging-search">
        <T id={"Start a conversation"} />
        <input
          type="search"
          placeholder={t("Search users by name")}
          maxLength={100}
          value={query}
          onChange={onQueryChangeInput}
          autoFocus={active}
        />
      </label>
      {query.trim().length >= 2 && (
        <div className="messaging-search-results">
          {searching ? (
            <p role="status"><T id={"Searching…"} /></p>
          ) : users.length === 0 && !error ? (
            <p><T id={"No users found."} /></p>
          ) : null}
          {error && <p role="alert"><T id={error} /></p>}
          {users.map((recipient) => (
            <button
              type="button"
              key={recipient.id}
              disabled={starting}
              onClick={onStartConversation(recipient)}
            >
              {recipient.name}
              <span><T id={"Start chat"} /></span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
