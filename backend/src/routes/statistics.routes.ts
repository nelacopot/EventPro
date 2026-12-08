import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { countByDay, occupancyPercent, rankTalksByPopularity, resolveRange } from "../lib/analytics.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/conferences", requireAuth, async (req: AuthRequest, res) => {
  if (!req.userId) { res.status(401).json({ message: "Authentication required." }); return; }
  try {
    const organizer = await prisma.user.findFirst({
      where: { id: req.userId, role: "ORGANIZER" }, select: { id: true },
    });
    if (!organizer) { res.status(403).json({ message: "Organizer access required." }); return; }
    const conferences = await prisma.conference.findMany({
      where: { organizerId: organizer.id },
      select: { id: true, title: true, status: true, startsAt: true },
      orderBy: { startsAt: "desc" },
    });
    res.json(conferences);
  } catch (error) {
    console.error("Statistics conferences error:", error);
    res.status(500).json({ message: "Failed to load conferences." });
  }
});

router.get("/conferences/:id", requireAuth, async (req: AuthRequest, res) => {
  const parsed = z.string().uuid().safeParse(req.params.id);
  if (!parsed.success) { res.status(400).json({ message: "Invalid conference ID." }); return; }
  if (!req.userId) { res.status(401).json({ message: "Authentication required." }); return; }

  try {
    const organizer = await prisma.user.findFirst({
      where: { id: req.userId, role: "ORGANIZER" }, select: { id: true },
    });
    if (!organizer) { res.status(403).json({ message: "Organizer access required." }); return; }

    const conference = await prisma.conference.findFirst({
      where: { id: parsed.data, organizerId: organizer.id },
      select: {
        id: true, title: true, status: true, capacity: true, startsAt: true,
        _count: { select: { registrations: true } },
        talks: {
          where: { status: "ACCEPTED" },
          select: {
            id: true, title: true, startsAt: true,
            room: { select: { name: true, capacity: true } },
            _count: { select: { reservations: true, waitlistEntries: true } },
          },
          orderBy: { startsAt: "asc" },
        },
      },
    });
    if (!conference) { res.status(404).json({ message: "Conference not found." }); return; }

    const registered = conference._count.registrations;
    const sessions = conference.talks.map(talk => {
      const capacity = talk.room?.capacity ?? 0;
      const reserved = talk._count.reservations;
      return {
        id: talk.id, title: talk.title, startsAt: talk.startsAt,
        roomName: talk.room?.name ?? null,
        capacity, reserved, available: Math.max(0, capacity - reserved),
        occupancyPercent: capacity > 0 ? Math.round(reserved / capacity * 100) : 0,
        waitlisted: talk._count.waitlistEntries,
        scheduled: Boolean(talk.room && talk.startsAt),
      };
    });

    res.json({
      id: conference.id, title: conference.title, status: conference.status,
      capacity: conference.capacity, registered,
      available: Math.max(0, conference.capacity - registered),
      occupancyPercent: conference.capacity > 0 ? Math.round(registered / conference.capacity * 100) : 0,
      totalReserved: sessions.reduce((sum, session) => sum + session.reserved, 0),
      totalWaitlisted: sessions.reduce((sum, session) => sum + session.waitlisted, 0),
      sessions,
    });
  } catch (error) {
    console.error("Conference statistics error:", error);
    res.status(500).json({ message: "Failed to load conference statistics." });
  }
});

/* GET /api/statistics/conferences/:id/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Organizer: registrations/reservations per day, talk occupancy and popularity (aggregates only). */
const analyticsQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
});

router.get("/conferences/:id/analytics", requireAuth, async (req: AuthRequest, res) => {
  const id = z.string().uuid().safeParse(req.params.id);
  if (!id.success) { res.status(400).json({ message: "Invalid conference ID." }); return; }
  const query = analyticsQuerySchema.safeParse(req.query);
  if (!query.success) { res.status(400).json({ message: "Invalid query parameters." }); return; }
  const range = resolveRange(query.data.from, query.data.to, new Date());
  if (!range.ok) { res.status(400).json({ message: range.message }); return; }
  if (!req.userId) { res.status(401).json({ message: "Authentication required." }); return; }

  try {
    const organizer = await prisma.user.findFirst({
      where: { id: req.userId, role: "ORGANIZER" }, select: { id: true },
    });
    if (!organizer) { res.status(403).json({ message: "Organizer access required." }); return; }

    const conference = await prisma.conference.findFirst({
      where: { id: id.data, organizerId: organizer.id },
      select: { id: true, title: true },
    });
    if (!conference) { res.status(404).json({ message: "Conference not found." }); return; }

    const createdAt = {
      gte: new Date(`${range.from}T00:00:00.000Z`),
      lt: new Date(new Date(`${range.to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000),
    };
    const [registrations, reservations, talks] = await Promise.all([
      prisma.conferenceRegistration.findMany({
        where: { conferenceId: conference.id, createdAt }, select: { createdAt: true },
      }),
      prisma.talkReservation.findMany({
        where: { talk: { conferenceId: conference.id, status: "ACCEPTED" }, createdAt },
        select: { createdAt: true },
      }),
      prisma.talk.findMany({
        where: { conferenceId: conference.id, status: "ACCEPTED" },
        select: {
          id: true, title: true,
          room: { select: { capacity: true } },
          _count: { select: { reservations: true } },
        },
      }),
    ]);

    const occupancy = talks.map(talk => {
      const capacity = talk.room?.capacity ?? 0;
      const reserved = talk._count.reservations;
      return { id: talk.id, title: talk.title, capacity, reserved, occupancyPercent: occupancyPercent(reserved, capacity) };
    });

    res.json({
      conferenceId: conference.id,
      from: range.from,
      to: range.to,
      registrationsByDay: countByDay(registrations.map(r => r.createdAt), range.from, range.to),
      reservationsByDay: countByDay(reservations.map(r => r.createdAt), range.from, range.to),
      occupancy,
      popularTalks: rankTalksByPopularity(occupancy),
    });
  } catch (error) {
    console.error("Conference analytics error:", error);
    res.status(500).json({ message: "Failed to load conference analytics." });
  }
});

export default router;
