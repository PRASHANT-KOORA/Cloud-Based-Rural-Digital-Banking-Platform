package com.ruralbanking.backend.dto;

import java.math.BigDecimal;

// A Java Record is a lightweight, immutable class perfect for catching API payloads
public record TransactionRequest(
        String idempotencyKey,
        String senderAccount,
        String receiverAccount,
        BigDecimal amount,
        String digitalSignature
) {}