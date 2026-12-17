import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../lib/auth";
import { currentMonth } from "../lib/month";

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

const createSchema = z.object({
  title: z.string().min(1).max(100),
  points: z.number().int().min(1).max(100),
});
const claimSchema = z.object({ memberId: z.number().int() });
const statusSchema = z.enum(["OPEN", "CLAIMED", "DONE", "APPROVED"]).optional();

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Alle Aufgaben, optional gefiltert: /tasks?status=DONE
tasksRouter.get("/", async (req, res) => {
  const status = statusSchema.safeParse(req.query.status);
  const tasks = await prisma.task.findMany({
    where: {
      householdId: req.auth!.householdId,
      ...(status.success && status.data ? { status: status.data } : {}),
    },
    include: { assignedMember: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(tasks);
});

// Aufgabe anlegen
tasksRouter.post("/", async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ungültige Eingaben", details: parsed.error.issues });
    return;
  }
  const task = await prisma.task.create({
    data: { ...parsed.data, householdId: req.auth!.householdId },
  });
  res.status(201).json(task);
});

// Offen -> Übernommen (für ein Kind)
tasksRouter.post("/:id/claim", async (req, res) => {
  const id = parseId(req.params.id);
  const parsed = claimSchema.safeParse(req.body);
  if (!id || !parsed.success) {
    res.status(400).json({ error: "Ungültige Eingaben" });
    return;
  }
  const householdId = req.auth!.householdId;

  const child = await prisma.member.findFirst({
    where: { id: parsed.data.memberId, householdId, role: "CHILD" },
  });
  if (!child) {
    res.status(400).json({ error: "Kind nicht gefunden" });
    return;
  }

  const result = await prisma.task.updateMany({
    where: { id, householdId, status: "OPEN" },
    data: { status: "CLAIMED", assignedMemberId: child.id },
  });
  if (result.count === 0) {
    res.status(409).json({ error: "Aufgabe ist nicht mehr offen" });
    return;
  }
  res.json(await prisma.task.findUnique({ where: { id } }));
});

// Übernommen -> Erledigt gemeldet
tasksRouter.post("/:id/done", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Ungültige ID" });
    return;
  }
  const result = await prisma.task.updateMany({
    where: { id, householdId: req.auth!.householdId, status: "CLAIMED" },
    data: { status: "DONE", doneAt: new Date() },
  });
  if (result.count === 0) {
    res.status(409).json({ error: "Aufgabe ist nicht übernommen" });
    return;
  }
  res.json(await prisma.task.findUnique({ where: { id } }));
});

// Erledigt -> Abgelehnt (zurück auf Übernommen)
tasksRouter.post("/:id/reject", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Ungültige ID" });
    return;
  }
  const result = await prisma.task.updateMany({
    where: { id, householdId: req.auth!.householdId, status: "DONE" },
    data: { status: "CLAIMED", doneAt: null },
  });
  if (result.count === 0) {
    res.status(409).json({ error: "Aufgabe wartet nicht auf Bestätigung" });
    return;
  }
  res.json(await prisma.task.findUnique({ where: { id } }));
});

// Erledigt -> Bestätigt + Punkte-Buchung
tasksRouter.post("/:id/approve", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Ungültige ID" });
    return;
  }
  const householdId = req.auth!.householdId;

  const task = await prisma.task.findFirst({ where: { id, householdId, status: "DONE" } });
  if (!task || !task.assignedMemberId) {
    res.status(409).json({ error: "Aufgabe wartet nicht auf Bestätigung" });
    return;
  }

  try {
    await prisma.$transaction(async (tx) => {
      const result = await tx.task.updateMany({
        where: { id, status: "DONE" },
        data: { status: "APPROVED", approvedById: req.auth!.memberId, approvedAt: new Date() },
      });
      if (result.count === 0) throw new Error("bereits bestätigt");

      await tx.pointEntry.create({
        data: {
          householdId,
          memberId: task.assignedMemberId!,
          taskId: id,
          points: task.points,
          month: currentMonth(),
        },
      });
    });
  } catch {
    res.status(409).json({ error: "Aufgabe wurde bereits bestätigt" });
    return;
  }
  res.json(await prisma.task.findUnique({ where: { id } }));
});

// Löschen (nur solange nicht bestätigt)
tasksRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Ungültige ID" });
    return;
  }
  const result = await prisma.task.deleteMany({
    where: { id, householdId: req.auth!.householdId, status: { not: "APPROVED" } },
  });
  if (result.count === 0) {
    res.status(404).json({ error: "Aufgabe nicht gefunden oder bereits bestätigt" });
    return;
  }
  res.status(204).end();
});