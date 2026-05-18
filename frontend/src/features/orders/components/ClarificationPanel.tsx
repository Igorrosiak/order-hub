import { useState } from "react";
import { addMonths, format } from "date-fns";
import { Loader2, MessageCircleQuestion } from "lucide-react";
import type { ClarificationQuestion } from "@order-hub/schemas";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { humanizeError } from "@/lib/error-messages";
import { useRefineOrder } from "../hooks/useRefineOrder";

interface ClarificationPanelProps {
  orderId: number;
  questions: ClarificationQuestion[];
}

/**
 * Detecta perguntas sobre data — render input type=date em vez de texto livre,
 * pra evitar respostas como "amanhã" que o LLM precisa normalizar.
 */
function isDateField(field: string): boolean {
  return /data[_\s-]*entrega/i.test(field) || /^data$/i.test(field);
}

export function ClarificationPanel({
  orderId,
  questions,
}: ClarificationPanelProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const refine = useRefineOrder(orderId);
  // Janela de entrega: hoje ≤ data ≤ hoje + 1 mês (espelha a regra do prompt)
  const today = format(new Date(), "yyyy-MM-dd");
  const oneMonthFromToday = format(addMonths(new Date(), 1), "yyyy-MM-dd");

  const submit = async () => {
    const payload = questions
      .filter((q) => answers[q.id]?.trim())
      .map((q) => ({ question_id: q.id, answer: answers[q.id]!.trim() }));
    if (payload.length === 0) return;
    await refine.mutateAsync({ answers: payload });
    setAnswers({});
  };

  const isBusy = refine.isPending;
  const error = refine.error;
  const hasAnyAnswer = Object.values(answers).some((v) => v?.trim());

  return (
    <div className="rounded-lg border border-warning/50 bg-warning/5 p-4 space-y-3">
      <div className="flex items-start gap-2 text-sm font-medium">
        <MessageCircleQuestion className="h-4 w-4 mt-0.5 shrink-0" />
        <span>Algumas informações ficaram ambíguas — pode esclarecer?</span>
      </div>

      <div className="space-y-3">
        {questions.map((q) => {
          const isDate = isDateField(q.field);
          return (
            <div key={q.id} className="space-y-1">
              <label
                htmlFor={`q-${q.id}`}
                className="block text-sm text-foreground"
              >
                {q.prompt}
              </label>
              <Input
                id={`q-${q.id}`}
                type={isDate ? "date" : "text"}
                min={isDate ? today : undefined}
                max={isDate ? oneMonthFromToday : undefined}
                value={answers[q.id] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder={
                  isDate
                    ? undefined
                    : q.suggestions?.length
                      ? `Ex.: ${q.suggestions.join(", ")}`
                      : "Sua resposta"
                }
                disabled={isBusy}
                className={isDate ? "w-fit" : undefined}
              />
            </div>
          );
        })}
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{humanizeError(error)}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        onClick={submit}
        disabled={isBusy || !hasAnyAnswer}
        className="w-full"
      >
        {refine.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Refinando…
          </>
        ) : (
          "Refinar pedido"
        )}
      </Button>
    </div>
  );
}
