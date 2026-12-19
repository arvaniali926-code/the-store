export type SimulatorOutcome = 'SUCCESS' | 'FAILURE' | 'CANCEL';

export interface PaymentIntentRequest {
  paymentId: string;
  amountMinor: bigint;
  currencyCode: string;
  idempotencyKey: string;
}

export interface VerifiedGatewayResult {
  outcome: 'SUCCESS' | 'FAILURE' | 'CANCEL';
  providerReference: string;
  safeErrorCode?: string;
}

/** Future server-to-server provider contract; no implementation or credentials are configured. */
export interface PaymentGateway {
  readonly providerName: string;
  createIntent(request: PaymentIntentRequest): Promise<{ redirectUrl: string; providerReference: string }>;
  verifyCallback(payload: unknown, signature: string): Promise<VerifiedGatewayResult>;
  refund(providerReference: string, amountMinor: bigint, idempotencyKey: string): Promise<{ accepted: boolean; providerReference?: string }>;
}

/** Explicitly synthetic, local-only simulator. It does not implement the real gateway contract. */
export class LocalPaymentSimulator {
  readonly providerName = 'LOCAL_SIMULATOR';
  async process(request: PaymentIntentRequest, outcome: SimulatorOutcome): Promise<VerifiedGatewayResult> {
    return {
      outcome,
      providerReference: `SIM-${request.paymentId}`,
      ...(outcome === 'FAILURE' ? { safeErrorCode: 'SIMULATED_DECLINE' } : {}),
    };
  }
}
