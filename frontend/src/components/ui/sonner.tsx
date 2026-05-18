import { Toaster as SonnerToaster } from "sonner";
import { useTheme } from "@/hooks/useTheme";

export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <SonnerToaster
      richColors
      closeButton
      position="top-right"
      theme={resolvedTheme}
      toastOptions={{
        classNames: {
          toast: "border border-border bg-background text-foreground",
        },
      }}
    />
  );
}
