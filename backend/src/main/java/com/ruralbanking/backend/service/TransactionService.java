package com.ruralbanking.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ruralbanking.backend.model.Transaction;
import com.ruralbanking.backend.model.User;
import com.ruralbanking.backend.repository.TransactionRepository;
import com.ruralbanking.backend.repository.UserRepository;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    // Spring Boot automatically injects the repositories here
    public TransactionService(TransactionRepository transactionRepository, UserRepository userRepository) {
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    // @Transactional ensures that if any part fails (like network drop during DB save), 
    // the entire process rolls back. Money is never lost in transit.
    @Transactional
    public Transaction processOfflineTransaction(String idempotencyKey, String senderAcc, String receiverAcc, BigDecimal amount, String signature) {
        
        // 1. THE RESEARCH CORE: Idempotency Check
        // If this key exists, the transaction was already synced. Reject the duplicate.
        Optional<Transaction> existingTx = transactionRepository.findByIdempotencyKey(idempotencyKey);
        if (existingTx.isPresent()) {
            throw new IllegalStateException("Transaction already processed. Idempotency Key: " + idempotencyKey);
        }

        // 2. Fetch Users
        User sender = userRepository.findByAccountNumber(senderAcc)
                .orElseThrow(() -> new IllegalArgumentException("Sender account not found"));
        User receiver = userRepository.findByAccountNumber(receiverAcc)
                .orElseThrow(() -> new IllegalArgumentException("Receiver account not found"));

        // 3. Verify Funds (Server-side check in case local shadow balance was manipulated)
        if (sender.getBalance().compareTo(amount) < 0) {
            throw new IllegalStateException("Insufficient funds on server");
        }

        // 4. Update Balances
        sender.setBalance(sender.getBalance().subtract(amount));
        receiver.setBalance(receiver.getBalance().add(amount));
        
        userRepository.save(sender);
        userRepository.save(receiver);

        // 5. Save and return the completed transaction
        Transaction tx = new Transaction();
        tx.setIdempotencyKey(idempotencyKey);
        tx.setSenderAccount(senderAcc);
        tx.setReceiverAccount(receiverAcc);
        tx.setAmount(amount);
        tx.setDigitalSignature(signature);
        tx.setStatus("COMPLETED");
        tx.setTimestamp(LocalDateTime.now());

        return transactionRepository.save(tx);
    }
}