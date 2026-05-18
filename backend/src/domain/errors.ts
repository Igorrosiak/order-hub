export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class OrderNotFound extends DomainError {
  constructor(public readonly id: number) {
    super(`pedido ${id} não encontrado`);
  }
}

export class LLMRefusalError extends DomainError {
  constructor(public readonly reason: string) {
    super(`modelo recusou a extração: ${reason}`);
  }
}

export class LLMExtractionError extends DomainError {
  constructor(message: string, override readonly cause?: unknown) {
    super(message);
  }
}

export class LLMTimeoutError extends DomainError {
  constructor() {
    super("tempo esgotado ao consultar o modelo");
  }
}

/** Chave da OpenAI inválida (401) ou sem permissão pro modelo (403). */
export class LLMAuthError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/** Conta sem créditos / billing problem (429 com code=insufficient_quota). */
export class LLMQuotaError extends DomainError {
  constructor() {
    super(
      "sua chave OpenAI não tem créditos disponíveis — adicione saldo em https://platform.openai.com/settings/organization/billing/overview",
    );
  }
}

/** Rate limit real da OpenAI (429 sem ser quota). */
export class LLMRateLimitError extends DomainError {
  constructor() {
    super("limite de requisições da OpenAI atingido — aguarde alguns segundos");
  }
}
