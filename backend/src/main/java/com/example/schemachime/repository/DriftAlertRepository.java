package com.example.schemachime.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.schemachime.model.DriftAlert;

public interface DriftAlertRepository extends JpaRepository<DriftAlert, Long> {

    List<DriftAlert> findAllByOrderByDetectedAtDesc();
}
