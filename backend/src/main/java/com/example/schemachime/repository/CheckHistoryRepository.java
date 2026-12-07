package com.example.schemachime.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import com.example.schemachime.model.CheckHistory;

public interface CheckHistoryRepository extends JpaRepository<CheckHistory, Long> {

    List<CheckHistory> findTop20ByEndpointIdOrderByCheckedAtDesc(Long endpointId);

    @Transactional
    @Modifying
    @Query("DELETE FROM CheckHistory h WHERE h.endpoint.id = ?1")
    void deleteByEndpointId(Long endpointId);
}
