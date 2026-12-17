import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../lib/auth";
import { currentMonth } from "../lib/month";

export const leaderboardRouter = Router();
leaderboardRouter.use(requireAuth);

// /leaderboard oder /leaderboard?month=2026-11
leaderboardRouter.get("/", async (req, res) => {
  const raw = req.query.month;
  const month = typeof raw === "string" && /^\d{4}-\d{2}$/.test(raw) ? raw : currentMonth();
  const householdId = req.auth!.householdId;

  const [children, sums] = await Promise.all([
    prisma.member.findMany({
      where: { householdId, role: "CHILD" },
      select: { id: true, name: true, avatar: true },
    }),
    prisma.pointEntry.groupBy({
      by: ["memberId"],
      where: { householdId, month },
      _sum: { points: true },
    }),
  ]);

  const ranking = children
    .map((child) => ({
      ...child,
      points: sums.find((s) => s.memberId === child.id)?._sum.points ?? 0,
    }))
    .sort((a, b) => b.points - a.points);

  res.json({ month, ranking });
});