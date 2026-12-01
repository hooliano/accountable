import { Router } from "express";
import prisma from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();

router.use(requireAuth);

function notificationAccess(user) {
  const where = { userId: user.id };

  if (user.role !== "ADMIN") {
    where.task = {
      project: {
        OR: [
          { ownerId: user.id },
          { collaborators: { some: { userId: user.id } } },
        ],
      },
    };
  }

  return where;
}

router.get("/", async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: notificationAccess(req.user),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 50,
      select: {
        id: true,
        type: true,
        message: true,
        createdAt: true,
        readAt: true,
        task: {
          select: {
            id: true,
            title: true,
            projectId: true,
          },
        },
      },
    });

    return res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

router.patch("/:notificationId/read", async (req, res, next) => {
  try {
    const notificationId = Number(req.params.notificationId);

    if (!Number.isSafeInteger(notificationId) || notificationId < 1) {
      return res.status(400).json({
        error: "Invalid notification ID.",
      });
    }

    const where = {
      ...notificationAccess(req.user),
      id: notificationId,
    };

    const notification = await prisma.notification.findFirst({
      where,
      select: { id: true },
    });

    if (!notification) {
      return res.status(404).json({
        error: "Notification not found.",
      });
    }

    await prisma.notification.updateMany({
      where: { ...where, readAt: null },
      data: { readAt: new Date() },
    });

    return res.json({
      message: "Notification marked as read.",
    });
  } catch (err) {
    next(err);
  }
});

router.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  console.error("Notification API error:", err);

  return res.status(500).json({
    error: "Could not process notifications.",
  });
});

export default router;