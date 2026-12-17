import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type MouseEvent,
} from "react";
import { pathFor } from "../app/routes";

// The dashboard keeps its own browser-history entries (the sign-out guard
// sits behind the first page), so this router only names pages and builds
// their addresses; App decides how each move is written to history.
export type Navigation = {
  page: string;
  search: string;
  navigate: (page: string, search?: string) => void;
  replaceSearch: (search: string) => void;
};

export const NavigationContext = createContext<Navigation>({
  page: "overview",
  search: "",
  navigate: () => {},
  replaceSearch: () => {},
});

export function useNavigation() {
  return useContext(NavigationContext);
}

export function useSearchParams() {
  return new URLSearchParams(useNavigation().search);
}

// A real link, so the address shows on hover and Ctrl/⌘-click or a middle
// click opens the page in a new tab. A plain click stays in the dashboard.
export function Link({
  to,
  search,
  onNavigate,
  children,
  ...rest
}: {
  to: string;
  search?: string;
  onNavigate?: () => void;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const { navigate } = useNavigation();
  return (
    <a
      {...rest}
      href={pathFor(to, search)}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        rest.onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        navigate(to, search);
        onNavigate?.();
      }}
    >
      {children}
    </a>
  );
}
