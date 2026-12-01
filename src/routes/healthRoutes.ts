import { Router, Request, Response } from "express";
import prisma from "../config/database";
import { logError } from "../utils/logger";

const router = Router();

router.get("/live", (_req: Request, res: Response) => {
    return res.status(200).json({
        success: true,
        status: "alive",
    });
});

router.get("/ready", async (_req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        return res.status(200).json({
            success: true,
            status: "ready",
            database: "connected",
        });
    } catch (error) {
        logError("Falha na verificação de prontidão do banco de dados", error);

        return res.status(503).json({
            success: false,
            status: "not_ready",
            database: "unavailable",
        });
    }
});

export default router;
