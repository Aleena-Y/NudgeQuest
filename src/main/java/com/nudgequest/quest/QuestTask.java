package com.nudgequest.quest;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quest_tasks")
public class QuestTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, length = 280)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QuestCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private QuestFrequency frequency;

    @Column(nullable = false)
    private int xp;

    @Column(nullable = false)
    private int unlockLevel;

    @Column(nullable = false, length = 12)
    private String icon;

    protected QuestTask() {
    }

    public QuestTask(String title, String description, QuestCategory category,
                     QuestFrequency frequency, int xp, int unlockLevel, String icon) {
        this.title = title;
        this.description = description;
        this.category = category;
        this.frequency = frequency;
        this.xp = xp;
        this.unlockLevel = unlockLevel;
        this.icon = icon;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public QuestCategory getCategory() {
        return category;
    }

    public QuestFrequency getFrequency() {
        return frequency;
    }

    public int getXp() {
        return xp;
    }

    public int getUnlockLevel() {
        return unlockLevel;
    }

    public String getIcon() {
        return icon;
    }
}
