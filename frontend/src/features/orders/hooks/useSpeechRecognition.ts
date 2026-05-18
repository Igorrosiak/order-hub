import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface UseSpeechRecognitionOptions {
  lang?: string;
  onFinal?: (fullTranscript: string) => void;
}

interface UseSpeechRecognitionResult {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * Wrapper React-friendly do Web Speech API.
 *
 * Pattern adotado (alinhado com Google Search/Gboard, padrão de mercado
 * para preencher um campo de form via voz):
 *  - `continuous: false` — uma utterance por sessão; o browser para sozinho
 *    depois de ~5s de silêncio. Pra dictar várias frases, o usuário clica
 *    no mic de novo (igual Voice Search do Google).
 *  - `interimResults: true` — feedback em tempo real (substituição, não acúmulo).
 *  - lang default "pt-BR".
 *  - degrada gracioso: `isSupported=false` em browsers sem API (Firefox).
 *
 * Cuidados:
 *  - SSR-safe: só toca em `window` dentro de useEffect / lazy.
 *  - Sempre `abort()` no unmount para liberar mic.
 *  - `latestTranscriptRef` reflete o texto completo a cada `onresult` para
 *    que `onend` consiga commitar mesmo se o último interim não virou final.
 *  - HTTPS obrigatório em produção (localhost funciona em HTTP).
 */
export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {},
): UseSpeechRecognitionResult {
  const { lang = "pt-BR", onFinal } = options;

  const SpeechRecognitionCtor = useMemo(() => {
    if (typeof window === "undefined") return null;
    return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
  }, []);

  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef("");
  const latestTranscriptRef = useRef("");
  const onFinalRef = useRef(onFinal);
  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  // Cleanup no unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const start = useCallback(() => {
    if (!SpeechRecognitionCtor) return;
    if (isListening) return;

    setError(null);
    finalTranscriptRef.current = "";
    latestTranscriptRef.current = "";
    setTranscript("");

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = lang;
    recognition.continuous = false; // single-utterance (padrão Google Search)
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]!;
        const text = result[0]!.transcript;
        if (result.isFinal) {
          finalTranscriptRef.current += text;
        } else {
          interim += text;
        }
      }
      const full = (finalTranscriptRef.current + interim).trim();
      latestTranscriptRef.current = full;
      setTranscript(full);
    };

    recognition.onerror = (event) => {
      setError(event.error || "erro no reconhecimento de voz");
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Usa o último transcript visto (não só os finais acumulados) — alguns
      // browsers não promovem o último interim a final ao parar por silêncio.
      const finalText = latestTranscriptRef.current.trim();
      if (finalText) {
        onFinalRef.current?.(finalText);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    try {
      recognition.start();
    } catch (err) {
      setError(err instanceof Error ? err.message : "falha ao iniciar mic");
      setIsListening(false);
    }
  }, [SpeechRecognitionCtor, isListening, lang]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  return {
    isSupported: SpeechRecognitionCtor !== null,
    isListening,
    transcript,
    error,
    start,
    stop,
  };
}
