import IDataBaseService from "../../../Interface/ClassInterface/IDataBaseService";
import { IItineraryReadOptService } from "../../../Interface/ClassInterface/IItineraryService";
import { IItineraryDetails, IItineraryChat } from "../../../Interface/DataInterface/IItineraryServiceData";
import APIResponseInterface from "../../../Interface/ResponseInterface/APIResponseInterface";
import DataBaseService from "../../Database/Database";
import PlaceService from "../../Places/PlaceService";

export default class ItineraryReadOptService implements IItineraryReadOptService {
    dbInstance: IDataBaseService;

    constructor() {
        this.dbInstance = new DataBaseService();
    }
   
    fetchItineraryForUser = async (userId: number): Promise<APIResponseInterface<IItineraryDetails[]>> => {
        const res = await this.dbInstance.fetchData<any>("Itinerary" , undefined , undefined , {
            createdBy: userId
        });
        return {
            success : res.dataSuccess,
            data: (res.dataSuccess &&  res.data && res.data.length) > 0 ? res.data : []
        };
    }

    fetchItineraryChat = async (itineraryId: number): Promise<APIResponseInterface<IItineraryChat[]>> => {
        const res = await this.dbInstance.fetchData<any>("ItineraryChat", undefined, undefined, {
            itineraryId: itineraryId
        });
        return {
            success: res.dataSuccess,
            data: (res.dataSuccess && res.data && res.data.length) > 0 ? res.data : []
        };
    }

    fetchItineraryHistory = async (itineraryId: number): Promise<{id:number , userMessage : string , agentResponse: string}[]> => {
        const res = await this.dbInstance.fetchData<any>("ItineraryChat", undefined, undefined, {
            itineraryId: itineraryId
        });
        return (res.dataSuccess && res.data && res.data.length) > 0 ? res.data.map((chat: any) => ({
            id: chat.id,
            userMessage: chat.userMessage,
            agentResponse: chat.aiResponse
        })) : [];
    }

    isValidInvitationLink = async (invitationLink: string): Promise<APIResponseInterface<number>> => {
        const res = await this.dbInstance.fetchData<any>("ItineraryInvitation", undefined, undefined, {
            inviteUrl: "http://localhost:5173/#/invite/" + invitationLink
        });
        console.log("Res",res)
        return {
            success: res.dataSuccess,
            data: (res.dataSuccess && res.data && res.data.length > 0 ) ? res.data[0].itineraryId : 0
        };
    }

    fetchPlacePhotos = async (placeName: string): Promise<APIResponseInterface<string[]>> => {
        const thingsToDoPhoto = await PlaceService.getPlaces(placeName , "things-to-do" , 1 , 10);
        const activitiesPhoto = await PlaceService.getPlaces(placeName , "activities" , 1 , 10);
        const photos : string[] = [];
        if(thingsToDoPhoto){
            thingsToDoPhoto.data.forEach((photo) => {
                if(photo.image)
                photos.push(photo.image);
            });
        }
        if(activitiesPhoto){
            activitiesPhoto.data.forEach((photo) => {
                if(photo.image)
                photos.push(photo.image);
            });
        }
        return {
            success: true,
            data: photos
        };

    }
}