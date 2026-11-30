package com.ruralbanking.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ruralbanking.backend.dto.AuthRequest;
import com.ruralbanking.backend.dto.RegisterRequest;
import com.ruralbanking.backend.model.User;
import com.ruralbanking.backend.repository.UserRepository;
import com.ruralbanking.backend.security.JwtUtil;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;

    public AuthController(UserRepository userRepository, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
    }

    // Register a new rural banking user with KYC details
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        if (userRepository.findByAccountNumber(request.accountNumber()).isPresent()) {
            return ResponseEntity.badRequest().body("Error: Account number already exists!");
        }

        User user = new User();
        user.setFullName(request.fullName());
        user.setAccountNumber(request.accountNumber());
        user.setPassword(request.password()); // In production, hash this with BCrypt!
        user.setBalance(request.balance());
        user.setAadhaarNumber(request.aadhaarNumber());
        user.setPanNumber(request.panNumber());
        user.setKycStatus("VERIFIED"); // Auto-verify for our academic simulation

        userRepository.save(user);
        return ResponseEntity.ok("User registered successfully with verified KYC!");
    }

    // Log in and receive a secure JWT token
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest request) {
        User user = userRepository.findByAccountNumber(request.accountNumber())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.getPassword().equals(request.password())) {
            return ResponseEntity.status(401).body("Invalid password!");
        }

        // Generate JWT token
        String token = jwtUtil.generateToken(user.getAccountNumber());
        return ResponseEntity.ok(token);
    }
}