import "dotenv/config";
import express from "express";
import { prisma } from "./lib/prisma";
import { authRouter } from "./routes/auth";

const app = express();
app.use(express.json());

app.use("/auth", authRouter);

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(500).json({ status: "error", db: "nicht erreichbar" });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, "0.0.0.0", () => {
  console.log(`HausHelden API läuft auf http://localhost:${port}`);
});