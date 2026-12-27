import { CopilotClient } from "@github/copilot-sdk";
import { HEAVY_MODEL } from "../../../config/models";
import CopilotClientFactory from "../../../Factory/CopilotClientFactory";
import { IItineraryAgentOptService } from "../../../Interface/ClassInterface/IItineraryService";
import APIResponseInterface from "../../../Interface/ResponseInterface/APIResponseInterface";
import BlogService from "../../BlogService/BlogService";
import ReelService from "../../ReelService/ReelService";
import ItineraryCoordinatorPrompt from "../Prompt/ItineraryCoordinatorPrompt";
import ItineraryDestinationPrompt from "../Prompt/ItineraryDestinationPrompt";
import ItineraryPlannerPrompt from "../Prompt/ItineraryPlannerPrompt";
import ItineraryQuestionAnswerPrompt from "../Prompt/ItineraryQuestionAnswerPrompt";

export default class ItineraryAgentOptService implements IItineraryAgentOptService {
    copilotClientInstance : CopilotClient;
    constructor() {
        this.copilotClientInstance = CopilotClientFactory.getInstance();
    }

    private itineraryCoordinatorAgent = async (userMessage : string) : Promise<{
        agent:"DestinationAgent" | "ItineraryPlannerAgent" | "ItineraryQuestionAnswerAgent",
        reason: string
    } | {}> => {

        const session = await this.copilotClientInstance.createSession({
            sessionId: `itinerary-coordinator-session_${(new Date()).getTime()}`,
            model:HEAVY_MODEL,
            availableTools:[],
            systemMessage:{
                content:ItineraryCoordinatorPrompt
            }
        });
        const response = await session.sendAndWait({ prompt : userMessage });
        try{
            return JSON.parse(response?.data?.content || "{}");
        }catch(error){
            console.error("Error parsing response from itinerary coordinator agent:", error);
            return {};
        }
    }

    private destinationAgent = async (userMessage : string, history: {id:number , userMessage : string , agentResponse: string}[]) => {
        const blogMetadataResponse = (await (new BlogService()).fetchBlogsMetadata()).data;
        const reelMetadataResponse = (await (new ReelService()).fetchReelMetadata()).data;
        console.log("Blog metadata response:", blogMetadataResponse);
        console.log("Reel metadata response:", reelMetadataResponse);

        const session = await this.copilotClientInstance.createSession({
            sessionId: `destination-agent-session_${(new Date()).getTime()}`,
            model: HEAVY_MODEL,
            availableTools: [],
            systemMessage: {
                content: ItineraryDestinationPrompt
            }
        });
        const response = await session.sendAndWait({ prompt: JSON.stringify({
            userMessage,
            blogMetadata: blogMetadataResponse,
            reelMetadata: reelMetadataResponse,
            history
        } ) });
        return response?.data?.content || "";
    }

    private itineraryPlannerAgent = async (userMessage : string , history: {id:number , userMessage : string , agentResponse: string}[]) => {
        const blogMetadataResponse = (await (new BlogService()).fetchBlogsMetadata()).data;
        const reelMetadataResponse = (await (new ReelService()).fetchReelMetadata()).data;
        console.log("Blog metadata response:", blogMetadataResponse);
        console.log("Reel metadata response:", reelMetadataResponse);

        const session = await this.copilotClientInstance.createSession({
            sessionId: `itinerary-planner-agent-session_${(new Date()).getTime()}`,
            model: HEAVY_MODEL,
            availableTools: [],
            systemMessage: {
                content: ItineraryPlannerPrompt
            }
        });
        const response = await session.sendAndWait({ prompt: JSON.stringify({
            userMessage,
            blogMetadata: blogMetadataResponse,
            reelMetadata: reelMetadataResponse,
            history
        }) });
        return response?.data?.content || "";
    }

    private itineraryQuestionAnswerAgent = async (userMessage : string) => {
        const session = await this.copilotClientInstance.createSession({
            sessionId: `itinerary-question-answer-agent-session_${(new Date()).getTime()}`,
            model: HEAVY_MODEL,
            availableTools: [],
            systemMessage: {
                content: ItineraryQuestionAnswerPrompt
            }
        });
        const response = await session.sendAndWait({ prompt: JSON.stringify({
            userMessage
        }) });
        return response?.data?.content || "";
    }

    itineraryAgent = async (userMessage: string, history: {id:number , userMessage : string , agentResponse: string}[]): Promise<APIResponseInterface<string>> => {
        const coordinatorResponse = await this.itineraryCoordinatorAgent(userMessage);
        if(!coordinatorResponse || !("agent" in coordinatorResponse)){
            return { success: false, data: "Failed to get response from itinerary coordinator agent" };
        }
        switch(coordinatorResponse.agent){
            case "DestinationAgent":
                const destinationResponse = await this.destinationAgent(userMessage, history);
                return { success: true, data: destinationResponse };
            case "ItineraryPlannerAgent":
                const itineraryPlannerResponse = await this.itineraryPlannerAgent(userMessage, history);
                return { success: true, data: itineraryPlannerResponse };
            case "ItineraryQuestionAnswerAgent":
                const itineraryQuestionAnswerResponse = await this.itineraryQuestionAnswerAgent(userMessage);
                return { success: true, data: itineraryQuestionAnswerResponse };
            default:
                return { success: false, data: "Unknown agent response" };
        }
    }

    questionAnswerItinerary = async (placeName: string, userMessage: string): Promise<APIResponseInterface<string>> => {
        const response = await this.itineraryQuestionAnswerAgent(JSON.stringify({ placeName, userMessage }));
        return { success: true, data: JSON.parse(response).answer };
    }
}