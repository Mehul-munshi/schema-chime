package com.example.schemachime.security;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import com.example.schemachime.model.User;
import com.example.schemachime.repository.UserRepository;

@Component
@Profile("dev")
public class DemoAccountRunner implements CommandLineRunner {

    private final UserRepository userRepository;

    public DemoAccountRunner(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (!userRepository.existsByEmail("demo@schemachime.dev")) {
            User user = new User();
            user.setEmail("demo@schemachime.dev");
            user.setPasswordHash(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(12)
                    .encode(java.util.UUID.randomUUID().toString()));
            user.setFullName("Demo User");
            userRepository.save(user);
            System.out.println("[DemoAccountRunner] Demo account created (dev profile only).");
        }
    }
}