package com.nudgequest.quest;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestTaskRepository extends JpaRepository<QuestTask, Long> {

    List<QuestTask> findAllByOrderByCategoryAscUnlockLevelAscIdAsc();
}
