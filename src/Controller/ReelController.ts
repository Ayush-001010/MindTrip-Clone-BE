import { Request , Response } from "express";
import ReelService from "../Service/ReelService/ReelService";

export const fetchReel = async (req: Request, res: Response) => {
    const { placeName , reelId } = req.query;
    if (!placeName || typeof placeName !== "string") {
        return res.status(400).json({ error: "placeName query parameter is required" });
    }
    try {
        const reelServiceInstance = new ReelService();
        const reels = await reelServiceInstance.fetchReel(placeName, reelId ? Number(reelId) : undefined);
        return res.status(200).json(reels);
    } catch (error) {
        console.error("Error fetching reels:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
}