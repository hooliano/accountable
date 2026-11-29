import prisma from "../../lib/prisma.js";

export async function createDueDateReminders(now = new Date()) {
  const soon = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const tasks = await prisma.task.findMany({
    where: {
      status: { not: "DONE" },
      dueDate: { lte: soon },
    },
    select: {
      id: true,
      title: true,
      dueDate: true,
      project: {
        select: {
          name: true,
          ownerId: true,
          collaborators: {
            select: { userId: true },
          },
        },
      },
    },
  });

  let created = 0;

  for (const task of tasks) {
    const overdue = task.dueDate.getTime() < now.getTime();
    const type = overdue ? "TASK_OVERDUE" : "TASK_DUE_SOON";

    const recipients = new Set([
      task.project.ownerId,
      ...task.project.collaborators.map((person) => person.userId),
    ]);

    const message = overdue
      ? `"${task.title}" in "${task.project.name}" is overdue.`
      : `"${task.title}" in "${task.project.name}" is due within 24 hours.`;

    const result = await prisma.notification.createMany({
      data: [...recipients].map((userId) => ({
        userId,
        taskId: task.id,
        type,
        message,
        dedupeKey:
          `${type}:${task.id}:${task.dueDate.toISOString()}:${userId}`,
      })),
      skipDuplicates: true,
    });

    created += result.count;
  }

  return created;
}

export function startReminderScheduler() {
  let running = false;

  async function run() {
    if (running) {
      return;
    }

    running = true;

    try {
      await createDueDateReminders();
    } catch (err) {
      console.error("Reminder generation failed:", err);
    } finally {
      running = false;
    }
  }

  void run();

  const timer = setInterval(() => {
    void run();
  }, 60 * 1000);

  timer.unref();

  return timer;
}