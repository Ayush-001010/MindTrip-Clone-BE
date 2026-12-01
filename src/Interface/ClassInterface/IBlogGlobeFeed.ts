import APIResponseInterface from "../ResponseInterface/APIResponseInterface";

export interface IBlogPlace {
    placeName: string;
    longitude: number;
    latitude: number;
    count: number;
}

export interface IUserProfileDataAccordingToCoordinates {
    userId: number;
    userImage: string;
    userName: string;
    isFriendOrNot: boolean;
    type: "reel" | "blog" | "both";
    userAbout: string;
    reelIds: number[];
    blogIds: number[];
}


export default interface IBlogGlobeFeedService {
    fetchBlogUniquePlaces : () => Promise<IBlogPlace[]>;
    fetchUserProfileAccordingToCoordinates : (coordinates: {longitude: number, latitude: number}[] , userId : string) => Promise<APIResponseInterface<IUserProfileDataAccordingToCoordinates[]>>;
    saveGlobePersonalization : (userId: string, config: string) => Promise<APIResponseInterface<string>>;
    fetchGlobePersonalization : (userId: string) => Promise<APIResponseInterface<string>>;
}