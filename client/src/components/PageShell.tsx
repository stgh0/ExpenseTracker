import { AlertTriangle, Loader2 } from "lucide-react";

/**
 * Shared page shell: ledger header title with ruled underline, plus unified
 * loading / error / empty rendering so every data page is consistent.
 */
export function PageHeader({
  title,
  sub,
}: {
  title: string;
  sub?: string;
}) {
  return (
    <div className="mb-6">
      <h1 className="page-title text-2xl md:text-3xl">{title}</h1>
      {sub && <p className="mt-2 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function LoadingBlock() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="size-5 animate-spin text-muted-foreground" />
      <span className="ml-3 text-sm text-muted-foreground font-ledger uppercase tracking-widest">
        Balancing the books…
      </span>
    </div>
  );
}

export function ErrorBlock({
  message = "Could not load this page. Please try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <AlertTriangle className="size-5 text-brick" />
      <p className="text-sm text-muted-foreground max-w-xs text-center">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="ledger-btn mt-1 border border-foreground px-4 py-1.5 text-xs font-medium uppercase tracking-widest hover:bg-foreground hover:text-background"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyBlock({ text = "No entries in the ledger yet." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-16">
      <p className="text-sm text-muted-foreground font-ledger tracking-wide">{text}</p>
    </div>
  );
}
