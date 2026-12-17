import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

// A modal on the browser's own <dialog>: the page behind becomes inert,
// focus stays inside, and Escape closes it.
export function Dialog({
  title,
  description,
  eyebrow,
  onClose,
  children,
  footer,
  variant = "modal",
  size = "md",
  role,
  className = "",
  describedBy,
  closeOnBackdrop = true,
  closeLabel = "Close",
}: {
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  variant?: "modal" | "drawer";
  size?: "sm" | "md" | "lg";
  role?: "dialog" | "alertdialog";
  className?: string;
  describedBy?: string;
  closeOnBackdrop?: boolean;
  closeLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const element = ref.current!;
    const opener = document.activeElement as HTMLElement | null;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      opener?.focus?.();
    };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      role={role === "alertdialog" ? "alertdialog" : undefined}
      className={`dialog dialog-${variant} dialog-${size} ${className}`.trim()}
      aria-labelledby={titleId}
      aria-describedby={
        describedBy || (description ? descriptionId : undefined)
      }
      onCancel={(event) => {
        event.preventDefault();
        closeRef.current();
      }}
      onMouseDown={(event) => {
        // A press on the backdrop (the dialog element itself) closes it.
        if (closeOnBackdrop && event.target === event.currentTarget)
          closeRef.current();
      }}
    >
      <div className="dialog-surface">
        <header className="dialog-header">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
            {description && <p id={descriptionId}>{description}</p>}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label={closeLabel}
            onClick={() => closeRef.current()}
          >
            <X size={18} />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-footer">{footer}</footer>}
      </div>
    </dialog>,
    document.body,
  );
}
