import { IItineraryChat, IItineraryDestinationDetails, IItineraryDetails, IItineraryPlans } from "../DataInterface/IItineraryServiceData";
import APIResponseInterface from "../ResponseInterface/APIResponseInterface";

export interface IItineraryReadOptService {
    fetchItineraryForUser: (userId: number) => Promise<APIResponseInterface<IItineraryDetails[]>>;
    fetchItineraryHistory: (itineraryId : number) => Promise<{id:number , userMessage : string , agentResponse: string}[]>;
    fetchItineraryChat: (itineraryId : number) => Promise<APIResponseInterface<IItineraryChat[]>>;
    isValidInvitationLink: (invitationLink: string) => Promise<APIResponseInterface<number>>;
    fetchPlacePhotos: (placeName:string) => Promise<APIResponseInterface<string[]>>;
}

export interface IItineraryCreateOptService {
    createItinerary: (userId: number) => Promise<APIResponseInterface<number>>;
    saveAgentResponse: (itineraryId: number, userMessage: string, agentResponse: string , userId: number) => Promise<APIResponseInterface<boolean>>;
    fetchItineraryInvitationLink: (itineraryId: number, userName: string) => Promise<APIResponseInterface<string>>;
    addMemberToItinerary: (itineraryId: number, userId: number) => Promise<APIResponseInterface<boolean>>;
}

export interface IItineraryAgentOptService {
    itineraryAgent : (userMessage : string , history: {id:number , userMessage : string , agentResponse: string}[]) => Promise<APIResponseInterface<string>>;
    questionAnswerItinerary: (placeName: string, userMessage: string) => Promise<APIResponseInterface<string>>;
}


export default interface IItineraryService {
    fetchItineraryForUser: (userId: number) => Promise<APIResponseInterface<IItineraryDetails[]>>;
    itineraryAgent: (userMessage:string,  userId: number, itineraryId?: number) => Promise<APIResponseInterface<{
        data : IItineraryPlans | IItineraryDestinationDetails,
        itineraryId: number
    }>>;
    saveAgentResponse: (itineraryId: number, userMessage: string, agentResponse: string , userId: number) => Promise<APIResponseInterface<boolean>>;
    fetchItineraryChat: (itineraryId: number) => Promise<APIResponseInterface<IItineraryChat[]>>;
    fetchItineraryInvitationLink: (itineraryId: number, userName: string) => Promise<APIResponseInterface<string>>;
    isValidInvitationLink: (invitationLink: string) => Promise<APIResponseInterface<number>>;
    addMemberToItinerary: (itineraryId: number, userId: number) => Promise<APIResponseInterface<boolean>>;
    fetchPlacePhotos: (placeName:string) => Promise<APIResponseInterface<string[]>>;
    questionAnswerItinerary: (placeName: string, userMessage: string) => Promise<APIResponseInterface<string>>;
}