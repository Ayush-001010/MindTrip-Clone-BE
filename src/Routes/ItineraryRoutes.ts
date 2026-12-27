import { Router } from "express";
import { fetchItineraryForUser, fetchItineraryChat, fetchItineraryInvitationLink, isValidInvitationLink, addMemberToItinerary, fetchPlacePhotos, questionAnswerItinerary } from "../Controller/ItineraryController";

const router = Router();

router.get("/user", fetchItineraryForUser);
router.get("/chat", fetchItineraryChat); 
router.get("/fetchItineraryInvitationLink", fetchItineraryInvitationLink);
router.get("/isValidInvitationLink", isValidInvitationLink);
router.get("/addMemberToItinerary", addMemberToItinerary);
router.get("/fetchPlacePhotos", fetchPlacePhotos);
router.get("/questionAnswerItinerary", questionAnswerItinerary);


export default router;