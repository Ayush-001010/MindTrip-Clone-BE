import { IItineraryCreateOptService } from "../../../Interface/ClassInterface/IItineraryService";
import IDataBaseService from "../../../Interface/ClassInterface/IDataBaseService";
import DataBaseService from "../../Database/Database";
import APIResponseInterface from "../../../Interface/ResponseInterface/APIResponseInterface";
import { v4 as uuidv4 } from "uuid";

export default class ItineraryWriteOptService implements IItineraryCreateOptService {
    dbInstance: IDataBaseService;

    constructor() {
        this.dbInstance = new DataBaseService();
    }

    createItinerary = async (userId: number): Promise<APIResponseInterface<number>> => {
        const res = await this.dbInstance.createData<any>("Itinerary", {
           createdBy: userId
        });
        return { success: res.dataSuccess, data: res.dataSuccess && res.data && res.data.id ? res.data.id : 0};
    }

    saveAgentResponse = async (itineraryId: number, userMessage: string, agentResponse: string , userId: number): Promise<APIResponseInterface<boolean>> => {
        const res = await this.dbInstance.createData<any>("ItineraryChat", {
            userMessage,
            aiResponse: agentResponse,
            userId,
            itineraryId,
            status: "completed"
        });
        return { success: res.dataSuccess, data: res.dataSuccess };
    }

    fetchItineraryInvitationLink = async (itineraryId: number, userName: string): Promise<APIResponseInterface<string>> => {
        const invitationLink = `http://localhost:5173/#/invite/${uuidv4()}`;
        const res = await this.dbInstance.createData<any>("ItineraryInvitation", {
            itineraryId,
            inviteBy : userName,
            inviteUrl : invitationLink
        });
        return { success: res.dataSuccess, data: invitationLink };
    }

    addMemberToItinerary = async (itineraryId: number, userId: number): Promise<APIResponseInterface<boolean>> => {
        const res = await this.dbInstance.createData<any>("ItineraryMembers", {
            itineraryId,
            userId
        });
        return { success: res.dataSuccess, data: res.dataSuccess };
    }
}