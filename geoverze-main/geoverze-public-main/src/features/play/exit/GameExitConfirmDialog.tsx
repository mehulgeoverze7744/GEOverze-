import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const stayClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[#E5E7EB] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717] transition-colors hover:bg-[#F5F6F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/30 sm:w-auto";

const quitClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#DC2626] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/35 sm:w-auto";

/** Universal quit confirmation — GVRZE light theme. */
export function GameExitConfirmDialog({
  open,
  onStay,
  onQuit,
  quitting,
}: {
  open: boolean;
  onStay: () => void;
  onQuit: () => void;
  quitting?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !quitting) onStay();
      }}
    >
      <DialogContent
        className={cn(
          "w-[calc(100%-2rem)] max-w-lg gap-0 rounded-[1.125rem] border border-[#E5E7EB] bg-white p-6 text-[#171717] shadow-[0_24px_60px_-18px_rgb(15_23_42_/_0.18)] sm:rounded-2xl",
          "[&>button.absolute]:text-[#667085] [&>button.absolute]:opacity-100 [&>button.absolute]:hover:bg-[#F5F6F7] [&>button.absolute]:hover:text-[#171717]",
        )}
        onInteractOutside={(event) => {
          event.preventDefault();
          if (!quitting) onStay();
        }}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          if (!quitting) onStay();
        }}
      >
        <DialogHeader className="space-y-3 text-left">
          <DialogTitle className="text-[1.2rem] font-bold tracking-tight text-[#171717]">
            Are you sure you want to quit?
          </DialogTitle>
          <DialogDescription className="text-[0.9rem] leading-relaxed text-[#667085]">
            Your current game session is in progress. If you leave now, your progress may be lost.
            Are you sure you want to quit?
          </DialogDescription>
        </DialogHeader>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className={stayClass} onClick={onStay} disabled={quitting}>
            Stay in game
          </button>
          <button type="button" className={quitClass} onClick={onQuit} disabled={quitting}>
            {quitting ? "Leaving…" : "Quit game"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}