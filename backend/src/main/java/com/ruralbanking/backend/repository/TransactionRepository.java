package com.ruralbanking.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ruralbanking.backend.model.Transaction;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    
    Optional<Transaction> findByIdempotencyKey(String idempotencyKey);
    
    @Query("SELECT t FROM Transaction t WHERE t.senderAccount = :accountNumber OR t.receiverAccount = :accountNumber ORDER BY t.id DESC")
    List<Transaction> findBySenderAccountOrReceiverAccount(@Param("accountNumber") String accountNumber);
}