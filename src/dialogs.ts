import { useId, useLayoutEffect, useSyncExternalStore } from "react";
import { Keyboard } from "react-native";

type Dialog = {
  message: string;
  accept?: () => void;
  label: string;
  danger?: boolean;
};

// Present inside the top sheet when one is open. A second native modal can
// appear behind the first on iOS, and closing the sheet would lose edits.
const sheets: string[] = [];
const queue: Dialog[] = [];
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function notify() {
  listeners.forEach((listener) => listener());
}
function enqueue(dialog: Dialog) {
  Keyboard.dismiss();
  queue.push(dialog);
  notify();
}
export function confirmAction(
  message: string,
  accept: () => void,
  label = "Continue",
  danger = false,
) {
  enqueue({ message, accept, label, danger });
}
export function notice(message: string) {
  enqueue({ message, label: "Got it" });
}
export function resolveDialog(dialog: Dialog, accepted = false) {
  if (dialog !== queue[0]) return;
  queue.shift();
  notify();
  if (accepted) dialog.accept?.();
}
export function useDialog(inSheet = false) {
  const id = useId();
  useLayoutEffect(() => {
    if (!inSheet) return;
    sheets.push(id);
    notify();
    return () => {
      sheets.splice(sheets.indexOf(id), 1);
      notify();
    };
  }, [id, inSheet]);
  return useSyncExternalStore(
    subscribe,
    () => (sheets.at(-1) === (inSheet ? id : undefined) ? queue[0] : undefined),
    () => undefined,
  );
}
export function useDialogOpen() {
  return useSyncExternalStore(
    subscribe,
    () => queue.length > 0,
    () => false,
  );
}
