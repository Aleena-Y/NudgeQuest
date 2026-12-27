package com.nudgequest.quest;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestCompletionRepository extends JpaRepository<QuestCompletion, Long> {

    List<QuestCompletion> findAllByUserId(Long userId);

    boolean existsByUserIdAndTaskIdAndPeriodKey(Long userId, Long taskId, String periodKey);
}
