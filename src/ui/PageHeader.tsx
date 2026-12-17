import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// The shell draws each page's header; a page puts its own buttons (such as
// "Add participant" or "Export") in the header's action area with
// <PageActions>, from wherever it is in the page.
const ActionSlot = createContext<HTMLElement | null>(null);

export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <ActionSlot.Provider value={slot}>
      <header className="page-header">
        <div className="page-header-copy">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {description && <p className="page-description">{description}</p>}
        </div>
        <div className="page-actions" ref={setSlot} />
      </header>
      {children}
    </ActionSlot.Provider>
  );
}

export function PageActions({ children }: { children: ReactNode }) {
  const slot = useContext(ActionSlot);
  return slot ? createPortal(children, slot) : null;
}
