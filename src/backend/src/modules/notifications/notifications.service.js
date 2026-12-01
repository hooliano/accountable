import { randomUUID } from "node:crypto";

const statusLabels = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export async function createTaskStatusNotifications(
  tx,
  { project, task, actorId }
) {
  const recipients = new Set([
    project.ownerId,
    ...project.collaborators.map((collaborator) => collaborator.userId),
  ]);

  recipients.delete(actorId);

  if (recipients.size === 0) {
    return;
  }

  const eventId = randomUUID();
  const message =
    `"${task.title}" in "${project.name}" moved to ` +
    `${statusLabels[task.status]}.`;

  await tx.notification.createMany({
    data: [...recipients].map((userId) => ({
      userId,
      taskId: task.id,
      type: "TASK_STATUS_CHANGED",
      message,
      dedupeKey: `status:${eventId}:${userId}`,
    })),
  });
}