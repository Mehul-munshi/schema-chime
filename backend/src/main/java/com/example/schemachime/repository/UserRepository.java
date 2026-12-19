package com.example.schemachime.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.schemachime.model.User;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    com.example.schemachime.model.User findByEmail(String email);
}