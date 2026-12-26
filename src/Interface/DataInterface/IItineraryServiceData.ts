export interface IItineraryDetails {
    id: number;
    placeNames: string[];
    createdBy: number;
    createdAt: Date;
    budget: number;
    updatedAt: Date;
    tripStartDate: Date;
    tripEndDate: Date;
    status: "planned" | "ongoing" | "completed" | "cancelled";
}

export interface IItineraryDestinationDetails {
    message: string;
    followUpQuestion: string;
    data:{
        placeName: string;
        longitude: number;
        latitude: number;
        overview: string;
        placeHistory: string;
        reelIds: string[];
        blogIds: string[];
        userId: number[];
        youMightWantToAsk: string[];
        placeType:"quiet place" | "popular place"
    }[];
}

export interface IItineraryPlans {
    message: string;
    followUpQuestion: string;
    itineraryPlans: {
        day: number;
        location: string;
        description: string;
        timeRange: string;
        placeType: "quiet place" | "popular place";
        reelIds: string[];
        blogIds: string[];
        userId: number[];
        longitude: number;
        latitude: number;
        overview: string;
        placeHistory: string;
        youMightWantToAsk: string[];
        activityDifficultyLevel?: "easy" | "moderate" | "hard";
        activityType?: string;
    }[];
}

export interface IItineraryChat {
    id: number;
    itineraryId: number;
    userMessage: string;
    userId: number;
    createdAt: Date;
    status: "planned" | "ongoing" | "completed" | "cancelled";
    updatedAt: Date;
    aiResponse: string;
}