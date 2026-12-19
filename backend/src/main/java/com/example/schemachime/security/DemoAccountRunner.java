package com.example.schemachime.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.example.schemachime.model.User;
import com.example.schemachime.repository.UserRepository;
import com.example.schemachime.service.UserDetailsServiceImpl;

@Component
public class DemoAccountRunner implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserDetailsServiceImpl userDetailsService;

    @Override
    public void run(String... args) throws Exception {
        if (!userRepository.existsByEmail("demo@schemachime.dev")) {
            User user = new User();
            user.setEmail("demo@schemachime.dev");
            user.setPasswordHash(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder()
                    .encode("DemoUser123!"));
            user.setFullName("Demo User");
            userRepository.save(user);
            System.out.println("Demo account created: demo@schemachime.dev / DemoUser123!");
        }
    }
}