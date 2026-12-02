package com.example.schemachime.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.schemachime.model.CheckHistory;

public interface CheckHistoryRepository extends JpaRepository<CheckHistory, Long> {

    List<CheckHistory> findTop20ByEndpointIdOrderByCheckedAtDesc(Long endpointId);
}
