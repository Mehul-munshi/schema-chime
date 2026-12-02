package com.example.schemachime.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.schemachime.model.MonitoredEndpoint;

public interface MonitoredEndpointRepository extends JpaRepository<MonitoredEndpoint, Long> {
}
