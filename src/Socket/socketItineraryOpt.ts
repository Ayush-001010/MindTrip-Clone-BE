import ItineraryService from "../Service/Itinerary/ItineraryService";
import { DefaultEventsMap, Namespace, Socket } from "socket.io";
import UserService from "../Service/User/UserService";

const socketItineraryOpt = (io: Namespace<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>) => {
    const itineraryServiceInstance = new ItineraryService();


    io.on("connection", (socket: Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>) => {
        console.log("User connected to itinerary namespace");
        
        socket.on("room:itineraryInteraction", async (data: { userMessage: string; itineraryId?: string , userId: number }) => {
            const agentResponse = await itineraryServiceInstance.itineraryAgent(data.userMessage, data.userId, data.itineraryId ? parseInt(data.itineraryId) : undefined);
            console.log(`Agent response: ${JSON.stringify(agentResponse)}`);
            if(!data.itineraryId && agentResponse.data?.itineraryId){
                data.itineraryId = agentResponse.data.itineraryId.toString();
            }
            let res = JSON.parse(agentResponse.data?.data);
            if(("data" in res)){
                res.data = await Promise.all(res.data.map(async (item: any) => {
                    const userService = new UserService();
                    item.userId = await Promise.all(item.userId.map(async (uid: string) => {
                        const userDetails = await userService.fetchUserDetails(uid);
                        return {userId : uid, userName : userDetails?.name || ""};
                    }));
                    return item;
                }));
            }
            await socket.join(data.itineraryId ? `itinerary:${data.itineraryId}` : "room:join");
            io.to(data.itineraryId ? `itinerary:${data.itineraryId}` : "room:join").emit("room:joined", { userId: (await new UserService().fetchUserDetails(data.userId.toString())) || data.userId });
            await itineraryServiceInstance.saveAgentResponse(data.itineraryId ? parseInt(data.itineraryId) : 0, data.userMessage, JSON.stringify(res), data.userId);
            

            socket.emit("agent:response", { data: res, itineraryId: data.itineraryId });
        });

        socket.on("room:join", async (data: { itineraryId?: string | number; userId: number | string }) => {
            const room = data.itineraryId ? `itinerary:${data.itineraryId}` : "room:join";
            await socket.join(room);
            io.to(room).emit("room:joined", {
                userId: (await new UserService().fetchUserDetails(data.userId.toString())) || data.userId
            });
        });

        socket.on("room:leave", (data: { itineraryId?: string }) => {
            console.log(`User leaving itinerary room: ${data.itineraryId}`);
            if (data.itineraryId) {
                socket.leave(`itinerary:${data.itineraryId}`);
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected from itinerary namespace");
        });
    });

}

export default socketItineraryOpt;