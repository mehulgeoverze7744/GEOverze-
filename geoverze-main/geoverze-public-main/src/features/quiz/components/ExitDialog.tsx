import { GameExitConfirmDialog } from "@/features/play/exit/GameExitConfirmDialog";

/** @deprecated Prefer `useGameExit` + `GameExitConfirmDialog` from `@/features/play/exit`. */
export function ExitDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <GameExitConfirmDialog
      open={open}
      onStay={() => onOpenChange(false)}
      onQuit={onConfirm}
    />
  );
}