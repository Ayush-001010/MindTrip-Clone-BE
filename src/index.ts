import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import sequelize from "./DB/dbConfig";
import { initSocket } from "./Socket/socketOpt";
import homeRoutes from "./Routes/Home";
import commonRoutes from "./Routes/Common";
import authRoutes from "./Routes/authRoutes";
import hotelRoutes from "./Routes/hotelRoutes";
import placeRoutes from "./Routes/placeRoutes";
import tripRoutes from "./Routes/tripRoutes";
import userRoutes from "./Routes/userRoutes";
import blogRoutes from "./Routes/blogRoutes";
import blogVideoGenrationRoutes from "./Routes/blogVideoGenration";
import faviouritesRoutes from "./Routes/FaviouritesRoutes";
import blogGlobeFeedRoutes from "./Routes/blogGlobeFeed";
import memoriesRoutes from "./Routes/MemoriesRoutes";
import reelRoutes from "./Routes/ReelRoutes";
import itineraryRoutes from "./Routes/ItineraryRoutes";

import passport from "./config/passport";
import inviteRoutes from "./Routes/InviteRoutes";
import BlogFeed from "./Service/BlogFeed/BlogFeed";
import flightRoutes from "./Routes/flightRoutes";
import socketMemoriesOpt, { MAX_SOCKET_IMAGE_BYTES } from "./Socket/socketMemoriesOpt";
import socketItineraryOpt from "./Socket/socketItineraryOpt";


const app = express();
const port = process.env.PORT || 3000;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(passport.initialize());
app.use("/", inviteRoutes);

const server = http.createServer(app);

export const io = new Server(server, {
  maxHttpBufferSize: MAX_SOCKET_IMAGE_BYTES + 64 * 1024,
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});

initSocket(io);
socketMemoriesOpt(io.of("/memories"));
socketItineraryOpt(io.of("/itinerary"));

app.use("/api/auth", authRoutes);
app.use("/api/explore", hotelRoutes);
app.use("/api/explore", placeRoutes);
app.use("/home", homeRoutes);
app.use("/common", commonRoutes);
app.use("/trip", tripRoutes);
app.use("/blog", blogRoutes);
app.use("/blogVideoGenration", blogVideoGenrationRoutes);
app.use("/faviourites", faviouritesRoutes);
app.use("/user", userRoutes);
app.use("/blog-globe-feed", blogGlobeFeedRoutes);
app.use("/api/flights", flightRoutes);
app.use("/memories", memoriesRoutes);
app.use("/reel", reelRoutes);
app.use("/itinerary", itineraryRoutes);
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});


setInterval(() => {
  const blogFeedInstance = new BlogFeed();
  blogFeedInstance.tredingBlog();
  // blogFeedInstance.fetchTrendingBlog();
}, 60000 * 5); // Log every 5 minutes



sequelize.sync().then(() => {
  server.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
});