package com.ruralbanking.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.ruralbanking.backend.model.User;


public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByAccountNumber(String accountNumber);
    
    @Transactional
    void deleteByAccountNumber(String accountNumber);
}