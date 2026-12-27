package com.nudgequest.quest;

import java.time.Instant;

import com.nudgequest.user.AppUser;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "quest_completions", uniqueConstraints = @UniqueConstraint(
        name = "uk_completion_user_task_period",
        columnNames = {"user_id", "task_id", "period_key"}))
public class QuestCompletion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private QuestTask task;

    @Column(name = "period_key", nullable = false, length = 32)
    private String periodKey;

    @Column(nullable = false, updatable = false)
    private Instant completedAt;

    protected QuestCompletion() {
    }

    public QuestCompletion(AppUser user, QuestTask task, String periodKey) {
        this.user = user;
        this.task = task;
        this.periodKey = periodKey;
        this.completedAt = Instant.now();
    }

    public QuestTask getTask() {
        return task;
    }

    public String getPeriodKey() {
        return periodKey;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}
