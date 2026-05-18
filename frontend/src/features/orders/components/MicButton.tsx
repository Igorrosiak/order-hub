import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MicButtonProps {
  isSupported: boolean;
  isListening: boolean;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
}

export function MicButton({
  isSupported,
  isListening,
  disabled,
  onStart,
  onStop,
}: MicButtonProps) {
  if (!isSupported) {
    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled
        title="Reconhecimento de voz não suportado neste navegador"
      >
        <MicOff className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <div className="relative shrink-0">
      {/* Ring pulsante atrás do botão quando gravando */}
      {isListening ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-md bg-destructive/50 animate-ping"
        />
      ) : null}
      <Button
        type="button"
        variant={isListening ? "destructive" : "outline"}
        size="icon"
        disabled={disabled}
        onClick={isListening ? onStop : onStart}
        title={isListening ? "Parar gravação" : "Falar pedido"}
        className={cn("relative")}
      >
        {isListening ? <Waveform /> : <Mic className="h-4 w-4" />}
      </Button>
    </div>
  );
}

/** 3 barras animadas estilo waveform/Siri durante a gravação. */
function Waveform() {
  return (
    <span
      className="flex items-end gap-[2px]"
      aria-label="Gravando"
      role="img"
    >
      <span className="h-3 w-0.5 rounded-full bg-current animate-waveform-bar" />
      <span className="h-3 w-0.5 rounded-full bg-current animate-waveform-bar [animation-delay:0.15s]" />
      <span className="h-3 w-0.5 rounded-full bg-current animate-waveform-bar [animation-delay:0.3s]" />
    </span>
  );
}
