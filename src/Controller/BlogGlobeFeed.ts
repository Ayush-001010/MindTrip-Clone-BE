import { Request, Response } from "express";
import BlogGlobeFeedService from "../Service/BlogGlobeFeedService/BlogGlobeFeedService";

export const fetchBlogUniquePlaces = async (req : Request , res : Response) => {
    try {
        const blogGlobeFeedService = new BlogGlobeFeedService();
        const uniquePlaces = await blogGlobeFeedService.fetchBlogUniquePlaces();
        res.send({ success: true, data: uniquePlaces });
    } catch (error) {
        console.log("Error fetching blog unique places: ", error);
        res.send({ success: false, data: [] });
    }
}

export const fetchUserProfileAccordingToCoordinates = async (req: Request, res: Response) => {
    try {
        const { coordinates, userId } = req.body;
        const blogGlobeFeedService = new BlogGlobeFeedService();
        const userProfileData = await blogGlobeFeedService.fetchUserProfileAccordingToCoordinates(coordinates, userId);
        res.send(userProfileData);
    } catch (error) {
        console.log("Error fetching user profile according to coordinates: ", error);
        res.send({ success: false, data: [] });
    }
}

export const saveGlobePersonalization = async (req: Request, res: Response) => {
    try {
        const { userId, config } = req.body;
        const blogGlobeFeedService = new BlogGlobeFeedService();
        const result = await blogGlobeFeedService.saveGlobePersonalization(userId, config);
        return res.send(result);
    } catch(error){
        console.log("Error  ",error);
        return res.send({ success: false, data: null });
    }
}

export const fetchGlobePersonalization = async (req: Request, res: Response) => {
    try {
        const { linkId } = req.body;
        const blogGlobeFeedService = new BlogGlobeFeedService();
        const result = await blogGlobeFeedService.fetchGlobePersonalization(linkId);
        return res.send(result);
    } catch(error){
        console.log("Error  ",error);
        return res.send({ success: false, data: null });
    }
}