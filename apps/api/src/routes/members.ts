import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../lib/auth";

export const membersRouter = Router();
membersRouter.use(requireAuth);

const createChildSchema = z.object({
  name: z.string().min(1).max(30),
  avatar: z.string().max(50).optional(),
});

membersRouter.get("/", async (req, res) => {
  const members = await prisma.member.findMany({
    where: { householdId: req.auth!.householdId },
    orderBy: { createdAt: "asc" },
  });
  res.json(members);
});

membersRouter.post("/", async (req, res) => {
  const parsed = createChildSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ungültige Eingaben", details: parsed.error.issues });
    return;
  }
  const child = await prisma.member.create({
    data: {
      householdId: req.auth!.householdId,
      name: parsed.data.name,
      avatar: parsed.data.avatar,
      role: "CHILD",
    },
  });
  res.status(201).json(child);
});