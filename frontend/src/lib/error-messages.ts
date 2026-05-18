import { ApiError } from "./api-client";

/**
 * Mapeia códigos de erro do backend para mensagens humanas em PT-BR.
 * Quando o erro não é um ApiError ou o código é desconhecido,
 * cai num fallback genérico (não vazamos err.message cru pro usuário).
 */
export function humanizeError(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "validation":
        return "O texto está fora do formato esperado. Tente descrever o pedido com pelo menos uma frase.";
      case "not_found":
        return "Pedido não encontrado.";
      case "llm_refusal":
        return `O modelo recusou processar este pedido${
          err.message ? `: ${err.message}` : ""
        }.`;
      case "extraction_failed":
        return "Não conseguimos estruturar este pedido automaticamente. Tente reformular com mais detalhes.";
      case "llm_timeout":
        return "O modelo demorou demais para responder. Tente novamente.";
      case "llm_auth":
        return `Chave da OpenAI inválida. ${err.message}`;
      case "llm_quota":
        return `Sem créditos na OpenAI. ${err.message}`;
      case "llm_rate_limit":
        return "Muitas requisições à OpenAI. Aguarde alguns segundos e tente de novo.";
      case "response_validation":
        return "Resposta do servidor inesperada. Recarregue a página.";
      case "internal":
        return "Erro interno no servidor. Tente novamente em alguns instantes.";
      default:
        return `Erro: ${err.code}`;
    }
  }
  if (err instanceof Error) {
    return err.message || "Erro inesperado.";
  }
  return "Erro inesperado.";
}
