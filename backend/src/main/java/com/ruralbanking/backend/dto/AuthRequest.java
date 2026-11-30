package com.ruralbanking.backend.dto;

public record AuthRequest(
        String accountNumber,
        String password
) {}