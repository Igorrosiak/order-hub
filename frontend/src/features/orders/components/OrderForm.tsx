import { useEffect, useRef, useState } from "react";
import type { OrderResponse } from "@order-hub/schemas";
import { Loader2, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { humanizeError } from "@/lib/error-messages";
import { useOrderForm } from "../hooks/useOrderForm";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { MicButton } from "./MicButton";

interface OrderFormProps {
  onCreated?: (order: OrderResponse) => void;
}

const PLACEHOLDER_EXAMPLES = [
  "Quero 10 caixas de leite integral para entrega amanhã",
  "Padaria Carlos: 5 fardos de água + 3 dúzias de ovos sexta",
  "Manda 20 unidades de pão pra entrega hoje",
  "Mercado X: 15 pacotes de bolacha de chocolate",
];
const PLACEHOLDER_INTERVAL_MS = 3500;

export function OrderForm({ onCreated }: OrderFormProps) {
  const { form, onSubmit, isSubmitting, error } = useOrderForm({ onCreated });
  const { register, formState, setValue, getValues } = form;

  // Cicla os placeholders enquanto o textarea está visualmente vazio.
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  useEffect(() => {
    const t = window.setInterval(
      () =>
        setPlaceholderIdx((i) => (i + 1) % PLACEHOLDER_EXAMPLES.length),
      PLACEHOLDER_INTERVAL_MS,
    );
    return () => window.clearInterval(t);
  }, []);

  // Captura o conteúdo do textarea no momento em que o mic é ligado.
  // Durante a gravação, o display é sempre `baseline + transcript`, evitando
  // a duplicação que acontecia ao usar `watch("text")` (que já refletia o
  // interim anterior — bug de acumulação).
  const baselineRef = useRef("");

  const speech = useSpeechRecognition({
    onFinal: (final) => {
      const base = baselineRef.current;
      const merged = base ? `${base} ${final}`.trim() : final;
      setValue("text", merged, { shouldValidate: true });
    },
  });

  const handleMicStart = () => {
    baselineRef.current = getValues("text").trim();
    speech.start();
  };

  // Espelha o interim transcript no textarea, sempre substituindo a parte
  // de voz (baseline + transcript), não acumulando.
  useEffect(() => {
    if (!speech.isListening) return;
    const base = baselineRef.current;
    const display = base
      ? `${base} ${speech.transcript}`.trim()
      : speech.transcript;
    setValue("text", display, { shouldValidate: false });
  }, [speech.transcript, speech.isListening, setValue]);

  const isBusy = isSubmitting || speech.isListening;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-2">
        <label htmlFor="order-text" className="text-sm font-medium">
          Descreva o pedido
        </label>
        <div className="flex gap-2">
          <Textarea
            id="order-text"
            {...register("text")}
            rows={4}
            placeholder={`Ex.: ${PLACEHOLDER_EXAMPLES[placeholderIdx]}`}
            disabled={isBusy}
            className="flex-1"
          />
          <MicButton
            isSupported={speech.isSupported}
            isListening={speech.isListening}
            disabled={isSubmitting}
            onStart={handleMicStart}
            onStop={speech.stop}
          />
        </div>
      </div>

      {speech.error ? (
        <p className="text-xs text-destructive">Mic: {speech.error}</p>
      ) : null}

      {formState.errors.text ? (
        <p className="text-sm text-destructive">{formState.errors.text.message}</p>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{humanizeError(error)}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" disabled={isBusy} className="w-full">
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Processando…
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" />
            Criar pedido
          </>
        )}
      </Button>
    </form>
  );
}
