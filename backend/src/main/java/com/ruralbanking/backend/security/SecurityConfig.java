package com.ruralbanking.backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .authorizeHttpRequests(auth -> auth
                // 1. ALLOW PUBLIC ACCESS to all web pages and scripts
                .requestMatchers(
            "/", 
            "/*.html", 
            "/*.js", 
            "/*.css", 
            "/manifest.json", 
            "/sw.js", 
            "/favicon.ico",
            "/error"
        ).permitAll()
                
                // 2. ALLOW PUBLIC ACCESS to Login and Registration APIs
                .requestMatchers("/api/auth/**").permitAll()
                
                // 3. SECURE EVERYTHING ELSE (Admin, Profile, Sync, etc.)
                .anyRequest().authenticated()
            )
            
            // 4. Set session management to STATELESS (Required for JWT)
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            
            // 5. Inject the JWT Filter BEFORE the default Spring Security filter
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}