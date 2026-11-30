package com.ruralbanking.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ruralbanking.backend.dto.TransactionRequest;
import com.ruralbanking.backend.model.Transaction;
import com.ruralbanking.backend.service.TransactionService;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "*") // Allows your PWA frontend to communicate with this backend
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // The endpoint your PWA Service Worker will hit via Background Sync
    @PostMapping("/sync")
    public ResponseEntity<?> syncOfflineTransaction(@RequestBody TransactionRequest request) {
        try {
            // Pass the incoming API data directly into our idempotency engine
            Transaction completedTx = transactionService.processOfflineTransaction(
                    request.idempotencyKey(),
                    request.senderAccount(),
                    request.receiverAccount(),
                    request.amount(),
                    request.digitalSignature()
            );
            return ResponseEntity.ok(completedTx);
            
        } catch (IllegalStateException | IllegalArgumentException e) {
            // If the idempotency key exists or funds are insufficient, return a 400 error
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("An unexpected error occurred.");
        }
    }
}