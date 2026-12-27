package com.nudgequest.quest;

import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class QuestSeeder implements CommandLineRunner {

    private final QuestTaskRepository tasks;

    public QuestSeeder(QuestTaskRepository tasks) {
        this.tasks = tasks;
    }

    @Override
    public void run(String... args) {
        if (tasks.count() > 0) {
            return;
        }

        List<QuestTask> starterQuests = List.of(
                task("Sketch for ten minutes", "Make something just for you, with no pressure to finish.",
                        QuestCategory.CREATIVE, QuestFrequency.DAILY, 25, 1, "✏️"),
                task("Save one little idea", "Jot down an idea you might want to come back to.",
                        QuestCategory.CREATIVE, QuestFrequency.WEEKLY, 45, 2, "💡"),
                task("Make something by hand", "Create a small thing using whatever you already have.",
                        QuestCategory.CREATIVE, QuestFrequency.WEEKLY, 65, 4, "🧶"),
                task("Finish a creative project", "Bring one personal project across the finish line.",
                        QuestCategory.CREATIVE, QuestFrequency.YEARLY, 180, 8, "🎨"),
                task("Share your work with someone", "Let somebody you trust see what you've been making.",
                        QuestCategory.CREATIVE, QuestFrequency.LIFETIME, 250, 12, "🖼️"),

                task("Make your bed", "Give your room a fresh-start feeling in under two minutes.",
                        QuestCategory.HOUSEHOLD, QuestFrequency.DAILY, 15, 1, "🛏️"),
                task("Clear one surface", "Tidy a desk, counter, or corner. One small space is enough.",
                        QuestCategory.HOUSEHOLD, QuestFrequency.DAILY, 20, 1, "🧺"),
                task("Cook a meal at home", "Make yourself something nourishing with what you have.",
                        QuestCategory.HOUSEHOLD, QuestFrequency.WEEKLY, 50, 2, "🍳"),
                task("Do a twenty-minute reset", "Put on a favorite song and reset one room.",
                        QuestCategory.HOUSEHOLD, QuestFrequency.WEEKLY, 70, 4, "🧹"),
                task("Create a home for your things", "Organize one drawer or shelf so it's easier to use.",
                        QuestCategory.HOUSEHOLD, QuestFrequency.YEARLY, 120, 7, "🏠"),

                task("Take three slow breaths", "Pause for a moment and take three easy, steady breaths.",
                        QuestCategory.MENTAL, QuestFrequency.DAILY, 15, 1, "🌬️"),
                task("Write down one good thing", "Notice something from today you want to remember.",
                        QuestCategory.MENTAL, QuestFrequency.DAILY, 20, 1, "🌱"),
                task("Take a screen-free hour", "Give yourself an hour away from scrolling and notifications.",
                        QuestCategory.MENTAL, QuestFrequency.WEEKLY, 60, 3, "📵"),
                task("Try a guided meditation", "Set aside ten quiet minutes for a guided meditation.",
                        QuestCategory.MENTAL, QuestFrequency.WEEKLY, 55, 4, "🧘"),
                task("Celebrate a brave moment", "Write about a time you did something even though it felt hard.",
                        QuestCategory.MENTAL, QuestFrequency.YEARLY, 150, 8, "💛"),

                task("Read five pages", "Pick up a book and read just five pages.",
                        QuestCategory.READING, QuestFrequency.DAILY, 20, 1, "📖"),
                task("Listen to an audiobook", "Let a story keep you company for a little while.",
                        QuestCategory.READING, QuestFrequency.WEEKLY, 35, 1, "🎧"),
                task("Finish a book", "Reach the last page of any book you're enjoying.",
                        QuestCategory.READING, QuestFrequency.WEEKLY, 100, 3, "📚"),
                task("Read something outside your usual", "Try a new author, subject, or kind of story.",
                        QuestCategory.READING, QuestFrequency.YEARLY, 125, 6, "🗺️"),
                task("Share a book recommendation", "Pass along a story you think someone else might love.",
                        QuestCategory.READING, QuestFrequency.LIFETIME, 90, 9, "💌"),

                task("Drink six glasses of water", "Keep a glass nearby and sip throughout your day.",
                        QuestCategory.HEALTH, QuestFrequency.DAILY, 20, 1, "💧"),
                task("Step outside for ten minutes", "Get a little fresh air at a pace that feels good.",
                        QuestCategory.HEALTH, QuestFrequency.DAILY, 25, 1, "☀️"),
                task("Eat a colorful meal", "Add a fruit or vegetable in a color you enjoy.",
                        QuestCategory.HEALTH, QuestFrequency.DAILY, 25, 2, "🥑"),
                task("Stretch for five minutes", "Give your body a gentle stretch, without pushing.",
                        QuestCategory.HEALTH, QuestFrequency.WEEKLY, 35, 3, "🧘"),
                task("Book a check-up", "Take one small step toward looking after future you.",
                        QuestCategory.HEALTH, QuestFrequency.YEARLY, 100, 6, "🩺"),
                task("Try a new movement", "Explore a class, trail, or activity you've been curious about.",
                        QuestCategory.HEALTH, QuestFrequency.LIFETIME, 170, 10, "🏸"),

                task("Notice something on a walk", "Take a short walk and spot one detail you hadn't noticed.",
                        QuestCategory.OUTDOORS, QuestFrequency.DAILY, 25, 1, "🍃"),
                task("Watch the sunrise or sunset", "Take a quiet minute to enjoy the changing sky.",
                        QuestCategory.OUTDOORS, QuestFrequency.WEEKLY, 45, 2, "🌅"),
                task("Explore a new neighborhood", "Wander somewhere nearby you don't usually visit.",
                        QuestCategory.OUTDOORS, QuestFrequency.WEEKLY, 90, 4, "🚲"),
                task("Spend an afternoon in nature", "Find a park or green space and stay a little longer.",
                        QuestCategory.OUTDOORS, QuestFrequency.YEARLY, 140, 7, "🌳"),
                task("Watch a meteor shower", "Find a dark-sky spot and look up on a clear night.",
                        QuestCategory.OUTDOORS, QuestFrequency.LIFETIME, 220, 11, "🌌"),

                task("Play your favorite song", "Put on a song you love and let yourself enjoy it.",
                        QuestCategory.FUN, QuestFrequency.DAILY, 15, 1, "🎵"),
                task("Send someone a kind message", "Let someone know you were thinking of them.",
                        QuestCategory.FUN, QuestFrequency.WEEKLY, 35, 1, "💌"),
                task("Try a new recipe", "Make something you've never cooked before.",
                        QuestCategory.FUN, QuestFrequency.WEEKLY, 80, 3, "🍓"),
                task("Plan a tiny adventure", "Choose a small, fun thing to look forward to this week.",
                        QuestCategory.FUN, QuestFrequency.WEEKLY, 55, 4, "🎟️"),
                task("Celebrate your birthday your way", "Make space for a celebration that feels like you.",
                        QuestCategory.FUN, QuestFrequency.YEARLY, 160, 6, "🎂"),
                task("Learn a new game", "Ask someone to teach you a game you've never played.",
                        QuestCategory.FUN, QuestFrequency.LIFETIME, 110, 8, "🎲")
        );
        tasks.saveAll(starterQuests);
    }

    private static QuestTask task(String title, String description, QuestCategory category,
                                  QuestFrequency frequency, int xp, int level, String icon) {
        return new QuestTask(title, description, category, frequency, xp, level, icon);
    }
}
