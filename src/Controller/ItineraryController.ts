import { Request, Response } from "express";
import ItineraryService from "../Service/Itinerary/ItineraryService";


export const fetchItineraryForUser = async (req: Request, res: Response) => {
    const { userId } = req.query;
    if (!userId) {
        return res.status(400).send("User ID is required");
    }
    console.log(`Fetching itinerary for user ID: ${userId}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.fetchItineraryForUser(Number(userId));
    return res.send(response);
}

export const fetchItineraryChat = async (req: Request, res: Response) => {
    const { itineraryId } = req.query;
    if (!itineraryId) {
        return res.status(400).send("Itinerary ID is required");
    }
    console.log(`Fetching chat for itinerary ID: ${itineraryId}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.fetchItineraryChat(Number(itineraryId));
    return res.send(response);
}

export const fetchItineraryInvitationLink = async (req: Request, res: Response) => {
    const { itineraryId, userName } = req.query;
    if (!itineraryId || !userName) {
        return res.status(400).send("Itinerary ID and User Name are required");
    }
    console.log(`Fetching invitation link for itinerary ID: ${itineraryId} and user: ${userName}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.fetchItineraryInvitationLink(Number(itineraryId), String(userName));
    return res.send(response);
}

export const isValidInvitationLink = async (req: Request, res: Response) => {
    const { invitationLink } = req.query;
    if (!invitationLink) {
        return res.status(400).send("Invitation Link is required");
    }
    console.log(`Validating invitation link: ${invitationLink}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.isValidInvitationLink(String(invitationLink));
    return res.send(response);
}

export const addMemberToItinerary = async (req: Request, res: Response) => {
    const { itineraryId, userId } = req.query;
    if (!itineraryId || !userId) {
        return res.status(400).send("Itinerary ID and User ID are required");
    }
    console.log(`Adding member with user ID: ${userId} to itinerary ID: ${itineraryId}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.addMemberToItinerary(Number(itineraryId), Number(userId));
    return res.send(response);
}

export const fetchPlacePhotos = async (req: Request, res: Response) => {
    const { placeName } = req.query;
    if (!placeName) {
        return res.status(400).send("Place Name is required");
    }
    console.log(`Fetching photos for place: ${placeName}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.fetchPlacePhotos(String(placeName));
    return res.send(response);
}

export const questionAnswerItinerary = async (req: Request, res: Response) => {
    const { placeName, userMessage } = req.query;
    if (!placeName || !userMessage) {
        return res.status(400).send("Place Name and User Message are required");
    }
    console.log(`Answering question for place: ${placeName} with message: ${userMessage}`);
    const itineraryService = new ItineraryService();
    const response = await itineraryService.questionAnswerItinerary(String(placeName), String(userMessage));
    return res.send(response);
}