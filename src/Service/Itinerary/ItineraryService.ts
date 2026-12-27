import IItineraryService, { IItineraryReadOptService, IItineraryCreateOptService, IItineraryAgentOptService } from "../../Interface/ClassInterface/IItineraryService";
import { IItineraryDetails } from "../../Interface/DataInterface/IItineraryServiceData";
import APIResponseInterface from "../../Interface/ResponseInterface/APIResponseInterface";
import ItineraryAgentOptService from "./Agent/ItineraryAgentOptService";
import ItineraryReadOptService from "./Read/ItineraryReadOptService";
import ItineraryWriteOptService from "./Write/ItineraryWriteOptService";

export default class ItineraryService implements IItineraryService {
    readOtp : IItineraryReadOptService;
    writeOtp : IItineraryCreateOptService;
    agentOtp : IItineraryAgentOptService;
    
    constructor() {
        this.readOtp = new ItineraryReadOptService();
        this.writeOtp = new ItineraryWriteOptService();
        this.agentOtp = new ItineraryAgentOptService();
    }

    fetchItineraryForUser = (userId: number): Promise<APIResponseInterface<IItineraryDetails[]>   > => {
        return this.readOtp.fetchItineraryForUser(userId);
    }

    itineraryAgent = async (userMessage: string,  userId: number, itineraryId?: number): Promise<APIResponseInterface<any>> => {
        if(!itineraryId){
            const newItineraryId = await this.writeOtp.createItinerary(userId);
            if(!newItineraryId.success || !newItineraryId.data){
                return { success: false, data: null };
            }
            itineraryId = newItineraryId.data;
        }
        const history = await this.readOtp.fetchItineraryHistory(itineraryId);
        

        const agentResponse = await this.agentOtp.itineraryAgent(userMessage, history);
        return {
            success: agentResponse.success,
            data: agentResponse.success ? { data: agentResponse.data, itineraryId } : null
        };
    }

    saveAgentResponse = (itineraryId: number, userMessage: string, agentResponse: string, userId: number): Promise<APIResponseInterface<boolean>> => {
        return this.writeOtp.saveAgentResponse(itineraryId, userMessage, agentResponse, userId);
    }

    fetchItineraryChat = (itineraryId: number): Promise<APIResponseInterface<any>> => {
        return this.readOtp.fetchItineraryChat(itineraryId);
    }

    fetchItineraryInvitationLink = (itineraryId: number, userName: string): Promise<APIResponseInterface<string>> => {
        return this.writeOtp.fetchItineraryInvitationLink(itineraryId, userName);
    }
    
    isValidInvitationLink = (invitationLink: string): Promise<APIResponseInterface<number>> => {
        return this.readOtp.isValidInvitationLink(invitationLink);
    }
    
    addMemberToItinerary = (itineraryId: number, userId: number): Promise<APIResponseInterface<boolean>> => {
        return this.writeOtp.addMemberToItinerary(itineraryId, userId);
    }

    fetchPlacePhotos = (placeName: string): Promise<APIResponseInterface<string[]>> => {
        return this.readOtp.fetchPlacePhotos(placeName);
    }

    questionAnswerItinerary = (placeName: string, userMessage: string): Promise<APIResponseInterface<string>> => {
        return this.agentOtp.questionAnswerItinerary(placeName, userMessage);
    }
}