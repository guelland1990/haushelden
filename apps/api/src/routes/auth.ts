import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { signToken, requireAuth } from "../lib/auth";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(50),
  householdName: z.string().min(1).max(50),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ungültige Eingaben", details: parsed.error.issues });
    return;
  }
  const { email, password, displayName, householdName } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: "E-Mail ist bereits registriert" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const { user, household, member } = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { email, passwordHash, displayName } });
    const household = await tx.household.create({
      data: {
        name: householdName,
        inviteCode: crypto.randomBytes(4).toString("hex").toUpperCase(),
      },
    });
    const member = await tx.member.create({
      data: { householdId: household.id, userId: user.id, name: displayName, role: "PARENT" },
    });
    return { user, household, member };
  });

  const token = signToken({
    userId: user.id,
    householdId: household.id,
    memberId: member.id,
    role: "PARENT",
  });

  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, displayName: user.displayName },
    household: { id: household.id, name: household.name, inviteCode: household.inviteCode },
  });
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ungültige Eingaben" });
    return;
  }
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { email },
    include: { members: { include: { household: true } } },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: "E-Mail oder Passwort falsch" });
    return;
  }

  const member = user.members[0];
  if (!member) {
    res.status(403).json({ error: "Kein Haushalt gefunden" });
    return;
  }

  const token = signToken({
    userId: user.id,
    householdId: member.householdId,
    memberId: member.id,
    role: "PARENT",
  });

  res.json({
    token,
    user: { id: user.id, email: user.email, displayName: user.displayName },
    household: { id: member.household.id, name: member.household.name },
  });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const member = await prisma.member.findUnique({
    where: { id: req.auth!.memberId },
    include: { household: { include: { members: true } } },
  });
  res.json(member);
});