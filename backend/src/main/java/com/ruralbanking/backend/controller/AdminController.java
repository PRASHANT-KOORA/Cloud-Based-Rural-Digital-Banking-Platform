package com.ruralbanking.backend.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ruralbanking.backend.model.User;
import com.ruralbanking.backend.repository.UserRepository;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    private final UserRepository userRepository;

    public AdminController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        List<User> users = userRepository.findAll();
        users.forEach(u -> u.setPassword(null)); 
        return ResponseEntity.ok(users);
    }

    @DeleteMapping("/delete/{accountNumber}")
    public ResponseEntity<?> deleteUser(@PathVariable String accountNumber) {
        userRepository.deleteByAccountNumber(accountNumber);
        return ResponseEntity.ok("User deleted successfully.");
    }
}