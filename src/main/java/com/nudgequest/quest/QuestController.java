package com.nudgequest.quest;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.nudgequest.user.AppUser;
import com.nudgequest.user.UserRepository;

@RestController
@RequestMapping("/api")
public class QuestController {

    private final UserRepository users;
    private final QuestTaskRepository tasks;
    private final QuestCompletionRepository completions;

    public QuestController(UserRepository users, QuestTaskRepository tasks,
                           QuestCompletionRepository completions) {
        this.users = users;
        this.tasks = tasks;
        this.completions = completions;
    }

    @GetMapping("/tasks")
    @Transactional(readOnly = true)
    public List<TaskView> tasks(Authentication authentication) {
        AppUser user = currentUser(authentication);
        int level = levelFor(user.getXp());
        Map<Long, QuestCompletion> completedThisPeriod = completions.findAllByUserId(user.getId()).stream()
                .filter(completion -> isCurrentPeriod(completion))
                .collect(Collectors.toMap(completion -> completion.getTask().getId(), completion -> completion));

        return tasks.findAllByOrderByCategoryAscUnlockLevelAscIdAsc().stream()
                .map(task -> {
                    QuestCompletion completion = completedThisPeriod.get(task.getId());
                    return new TaskView(
                            task.getId(), task.getTitle(), task.getDescription(), task.getCategory(),
                            task.getFrequency(), task.getXp(), task.getUnlockLevel(), task.getIcon(),
                            task.getUnlockLevel() <= level,
                            completion != null,
                            completion == null ? null : completion.getCompletedAt());
                })
                .toList();
    }

    @PostMapping("/tasks/{taskId}/complete")
    @Transactional
    public CompletionResult complete(@PathVariable Long taskId, Authentication authentication) {
        AppUser user = users.lockById(currentUser(authentication).getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
        QuestTask task = tasks.findById(taskId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quest not found."));

        if (task.getUnlockLevel() > levelFor(user.getXp())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Reach the required level to unlock this quest.");
        }

        String periodKey = currentPeriodKey(task.getFrequency());
        if (completions.existsByUserIdAndTaskIdAndPeriodKey(user.getId(), task.getId(), periodKey)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "You have already completed this quest for this period.");
        }

        completions.save(new QuestCompletion(user, task, periodKey));
        user.addXp(task.getXp());
        return new CompletionResult(task.getXp(), user.getXp(), levelFor(user.getXp()));
    }

    @GetMapping("/profile")
    @Transactional(readOnly = true)
    public ProfileView profile(Authentication authentication) {
        AppUser user = currentUser(authentication);
        List<QuestCompletion> completed = completions.findAllByUserId(user.getId());
        Set<String> earnedCategories = completed.stream()
                .map(completion -> completion.getTask().getCategory().name())
                .collect(Collectors.toSet());
        int level = levelFor(user.getXp());
        long currentLevelStart = xpForLevel(level);
        long nextLevelStart = xpForLevel(level + 1);
        return new ProfileView(
                user.getId(), user.getDisplayName(), user.getEmail(), user.getXp(), level,
                user.getXp() - currentLevelStart, nextLevelStart - currentLevelStart,
                completed.size(), earnedCategories.size(), user.getJoinedAt());
    }

    private AppUser currentUser(Authentication authentication) {
        return users.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
    }

    private boolean isCurrentPeriod(QuestCompletion completion) {
        return currentPeriodKey(completion.getTask().getFrequency()).equals(completion.getPeriodKey());
    }

    private static long xpForLevel(int level) {
        return 150L * (level - 1) * level;
    }

    private static int levelFor(long xp) {
        int level = 1;
        while (xp >= xpForLevel(level + 1)) {
            level++;
        }
        return level;
    }

    private static String currentPeriodKey(QuestFrequency frequency) {
        var today = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
        return switch (frequency) {
            case DAILY -> "D:" + today;
            case WEEKLY -> {
                var week = today.get(java.time.temporal.WeekFields.ISO.weekOfWeekBasedYear());
                var year = today.get(java.time.temporal.WeekFields.ISO.weekBasedYear());
                yield "W:" + year + "-" + week;
            }
            case YEARLY -> "Y:" + today.getYear();
            case LIFETIME -> "L:once";
        };
    }

    private record TaskView(Long id, String title, String description, QuestCategory category,
                            QuestFrequency frequency, int xp, int unlockLevel, String icon,
                            boolean unlocked, boolean completed, Instant completedAt) {
    }

    private record CompletionResult(int xpEarned, long totalXp, int level) {
    }

    private record ProfileView(Long id, String displayName, String email, long xp, int level,
                               long xpIntoLevel, long xpForNextLevel, int achievementsCompleted,
                               int categoriesExplored, Instant joinedAt) {
    }
}
