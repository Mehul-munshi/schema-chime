package com.example.schemachime.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.User;

public interface DriftAlertRepository extends JpaRepository<DriftAlert, Long> {

    @Query("SELECT a FROM DriftAlert a JOIN FETCH a.endpoint ORDER BY a.detectedAt DESC")
    List<DriftAlert> findAllWithEndpointOrderByDetectedAtDesc();

    @Query("SELECT a FROM DriftAlert a JOIN FETCH a.endpoint WHERE a.id = ?1")
    Optional<DriftAlert> findByIdWithEndpoint(Long id);

    List<DriftAlert> findByEndpointIdOrderByDetectedAtDesc(Long endpointId);

    List<DriftAlert> findByUserOrderByDetectedAtDesc(User user);

    List<DriftAlert> findByUserIdOrderByDetectedAtDesc(Long userId);

    boolean existsByEndpointIdAndStatus(Long endpointId, String status);

    @Transactional
    @Modifying
    @Query("DELETE FROM DriftAlert a WHERE a.endpoint.id = ?1")
    void deleteByEndpointId(Long endpointId);
}
