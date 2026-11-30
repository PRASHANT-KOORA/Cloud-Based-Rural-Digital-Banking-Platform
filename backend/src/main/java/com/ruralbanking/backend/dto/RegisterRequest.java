package com.ruralbanking.backend.dto;

import java.math.BigDecimal;

public record RegisterRequest(
        String fullName,
        String accountNumber,
        String password,
        BigDecimal balance,
        String aadhaarNumber,
        String panNumber
) {}