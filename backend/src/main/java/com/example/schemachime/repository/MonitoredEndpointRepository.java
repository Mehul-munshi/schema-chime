package com.example.schemachime.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.example.schemachime.model.MonitoredEndpoint;
import com.example.schemachime.model.User;

public interface MonitoredEndpointRepository extends JpaRepository<MonitoredEndpoint, Long> {

    interface EndpointPollTarget {
        Long getId();
        LocalDateTime getLastCheckedAt();
        Integer getPollingIntervalSeconds();
    }

    List<MonitoredEndpoint> findAllByOrderByCreatedAtDesc();

    List<MonitoredEndpoint> findByUserOrderByCreatedAtDesc(User user);

    List<MonitoredEndpoint> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT e.id AS id, e.lastCheckedAt AS lastCheckedAt, e.pollingIntervalSeconds AS pollingIntervalSeconds FROM MonitoredEndpoint e WHERE e.user.id = ?1")
    List<EndpointPollTarget> findAllPollTargetsByUserId(Long userId);

    @Query("SELECT e.id AS id, e.lastCheckedAt AS lastCheckedAt, e.pollingIntervalSeconds AS pollingIntervalSeconds FROM MonitoredEndpoint e")
    List<EndpointPollTarget> findAllPollTargetsAllUsers();
}
