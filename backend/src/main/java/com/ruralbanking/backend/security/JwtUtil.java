package com.ruralbanking.backend.security;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Component
public class JwtUtil {

    // A secure secret key for signing tokens (Must be at least 256 bits)
    private final String SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250655368566B5970";
    private final SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes());

    // Generate token for a user (expires in 10 hours)
    public String generateToken(String accountNumber) {
        return Jwts.builder()
                .subject(accountNumber)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 1000 * 60 * 60 * 10))
                .signWith(key)
                .compact();
    }

    // Extract account number from token
    public String extractAccountNumber(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return claims.getSubject();
    }

    // Validate token
    public boolean validateToken(String token, String accountNumber) {
        String extractedUser = extractAccountNumber(token);
        return (extractedUser.equals(accountNumber) && !isTokenExpired(token));
    }

    private boolean isTokenExpired(String token) {
        Date expiration = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getExpiration();
        return expiration.before(new Date());
    }
}