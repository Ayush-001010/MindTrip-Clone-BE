import { Router } from "express";
import { fetchBlogUniquePlaces, fetchUserProfileAccordingToCoordinates, saveGlobePersonalization, fetchGlobePersonalization } from "../Controller/BlogGlobeFeed";

const router = Router();

router.get("/unique-places", fetchBlogUniquePlaces);
router.post("/user-profile", fetchUserProfileAccordingToCoordinates);
router.post("/save-globe-personalization", saveGlobePersonalization);
router.post("/fetch-globe-personalization", fetchGlobePersonalization);

export default router;