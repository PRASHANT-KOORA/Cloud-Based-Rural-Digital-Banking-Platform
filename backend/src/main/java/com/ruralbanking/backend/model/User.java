package com.ruralbanking.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Entity
@Table(name = "users")
@Data 
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(unique = true, nullable = false)
    private String accountNumber;

    @Column(nullable = false)
    private String password; 

    @Column(nullable = false)
    private BigDecimal balance; 

    // --- NEW KYC & OFFICIAL DETAILS ---
    
    @Column(unique = true, length = 12)
    private String aadhaarNumber;

    @Column(unique = true, length = 10)
    private String panNumber;

    // e.g., "PENDING", "VERIFIED", "REJECTED"
    @Column(nullable = false)
    private String kycStatus = "PENDING"; 
}