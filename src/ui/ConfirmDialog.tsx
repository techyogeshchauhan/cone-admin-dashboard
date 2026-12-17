import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Dialog } from "./Dialog";

export type ConfirmOptions = {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(async (options) =>
  window.confirm(
    typeof options.message === "string" ? options.message : options.title,
  ),
);

// `await confirm({...})` resolves true when the person confirms, false when
// they cancel, press Escape or close the dialog.
export function useConfirm() {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const confirm = useCallback<Confirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setRequest(options);
      }),
    [],
  );
  function settle(value: boolean) {
    resolver.current?.(value);
    resolver.current = null;
    setRequest(null);
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <Dialog
          role="alertdialog"
          size="sm"
          className="confirm-dialog"
          title={request.title}
          describedBy="confirm-dialog-message"
          onClose={() => settle(false)}
          footer={
            <>
              <button
                type="button"
                className="secondary"
                onClick={() => settle(false)}
              >
                {request.cancelLabel || "Cancel"}
              </button>
              <button
                type="button"
                className={request.tone === "danger" ? "danger" : "primary"}
                autoFocus
                onClick={() => settle(true)}
              >
                {request.confirmLabel || "Confirm"}
              </button>
            </>
          }
        >
          <div id="confirm-dialog-message" className="confirm-message">
            {request.message}
          </div>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  );
}
