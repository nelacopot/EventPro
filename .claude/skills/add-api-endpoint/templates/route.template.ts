// Predloga za novo datoteko rute: backend/src/routes/<domena>.routes.ts
// Zamenjaj <Domena>/<domena> in izbriši nepotrebne dele.
import { Router, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.middleware.js";

const router = Router();

const uuidSchema = z.string().uuid();

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

async function getUser(req: AuthRequest) {
  if (!req.userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: req.userId },
    select: { id: true, role: true },
  });
}

function handleError(res: Response, error: unknown) {
  console.error("<Domena> route error:", error);
  res.status(500).json({ message: "An unexpected server error occurred." });
}

/*
 * POST /api/<domena>/:conferenceId
 * Organizer: create a resource for their own conference.
 */
router.post("/:conferenceId", requireAuth, async (req: AuthRequest, res) => {
  const parsedId = uuidSchema.safeParse(req.params.conferenceId);
  const parsedBody = createSchema.safeParse(req.body);

  if (!parsedId.success || !parsedBody.success) {
    res.status(400).json({ message: "Invalid request data." });
    return;
  }

  try {
    const user = await getUser(req);

    if (!user || user.role !== "ORGANIZER") {
      res.status(403).json({ message: "Organizer access required." });
      return;
    }

    const conference = await prisma.conference.findUnique({
      where: { id: parsedId.data },
      select: { id: true, organizerId: true },
    });

    if (!conference) {
      res.status(404).json({ message: "Conference not found." });
      return;
    }

    if (conference.organizerId !== user.id) {
      res.status(403).json({ message: "You can only manage your own conferences." });
      return;
    }

    // TODO: ustvari vir s prisma (pri kapacitetah uporabi prisma.$transaction)
    res.status(201).json({ conferenceId: conference.id, ...parsedBody.data });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
