package com.example.schemachime;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SchemaChimeApplication {

	public static void main(String[] args) {
		SpringApplication.run(SchemaChimeApplication.class, args);
	}

}
