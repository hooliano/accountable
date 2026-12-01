export function summarizeTasks(tasks, now = new Date()) {
  const taskCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "DONE").length;
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length;
  const overdueCount = tasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now,
  ).length;

  return {
    taskCount,
    completedCount,
    inProgressCount,
    overdueCount,
    progress: taskCount ? Math.round((completedCount / taskCount) * 100) : 0,
  };
}