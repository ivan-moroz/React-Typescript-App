import NavigationRealtime from "./NavigationRealtime";
import RegisterButton from "./RegisterButton";
import AIChatTrigger from "../../ai/ui/AIChatTrigger";
import { formatUnreadCount } from "../../messaging/model/utils";
import { T } from "../../../shared/i18n/I18nProvider";
import LocaleSwitch from "../../../shared/i18n/LocaleSwitch";

type ServerNavigationProps = {
  pathname: string;
  from: string;
  user: { id: number; name: string } | null;
  unreadCount: number;
  canViewPeople?: boolean;
  liveUpdates?: boolean;
};

const links = [
  ["/", "Home"],
  ["/assets", "Library"],
  ["/users", "People"],
  ["/messaging", "Messages"],
  ["/todo", "ToDo"],
  ["/calculator", "Calculator"],
  ["/puzzle", "Puzzle"],
  ["/wrigglits", "Wrigglits"],
] as const;

export default function ServerNavigation({
  pathname,
  from,
  user,
  unreadCount,
  canViewPeople = false,
  liveUpdates = false,
}: ServerNavigationProps) {
  const visibleLinks = links.filter(
    ([href]) => href !== "/users" || canViewPeople,
  );
  return (
    <nav className="app-navigation">
      <div className="navigation-inner">
        <a href="/" className="brand-mark" aria-label="Studio home">
          <img className="brand-icon" src="/favicon.svg" alt="" />
          <span>STUDIO</span>
        </a>
        <div className="navigation-links">
          {visibleLinks.map(([href, label]) => (
            <a key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              <T id={label} />
            </a>
          ))}
        </div>
        <div className="header-account">
          <LocaleSwitch />
          {user ? (
            <div className="authenticated-user">
              <b>{user.name}</b>
              <form action="/api/auth/logout" method="post">
                <input type="hidden" name="from" value={from} />
                <button type="submit"><T id="Log out" /></button>
              </form>
            </div>
          ) : (
            <>
              <a href={`/login?from=${encodeURIComponent(from)}`}><T id="Login" /></a>
              <RegisterButton />
            </>
          )}
          {user && liveUpdates ? (
            <NavigationRealtime userId={user.id} unreadCount={unreadCount} />
          ) : (
            <>
              <a
                href="/messaging"
                className="messages-link"
                aria-label={`Messages${unreadCount ? `, ${unreadCount} unread` : ""}`}
                data-open-messaging-panel
              >
                <span className="material-icons" aria-hidden="true">chat_bubble_outline</span>
                {unreadCount > 0 && (
                  <span className="messages-link-badge">
                    {formatUnreadCount(unreadCount)}
                  </span>
                )}
              </a>
              <AIChatTrigger />
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
