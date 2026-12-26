import IReel, { IReelData } from "../../Interface/ClassInterface/IReel";
import DataBaseService from "../Database/Database";
import APIResponseInterface from "../../Interface/ResponseInterface/APIResponseInterface";

export default class ReelService implements IReel {
    private dbInstance : DataBaseService;

    constructor() {
        this.dbInstance = new DataBaseService();
    }

    fetchReel = async (placeName: string, reelId?: number): Promise<APIResponseInterface<IReelData[]>> => {
        if(reelId !== undefined) {
            // Implement the logic to fetch a specific reel by its ID
            const response = await this.dbInstance.fetchData<IReelData[]>("Reel", undefined, undefined, { id: reelId });
            console.log("Fetch reel by ID response:", response);
            return { success : true , data : response.data ? response.data : [] }
        }
        // Implement the logic to fetch reels based on the placeName
        const response = await this.dbInstance.specialQuery<IReelData[]>("fetchReelsByPlaceName", placeName);
        console.log("Fetch reels response:", response);
        return { success : true , data : response.data ? response.data : [] }
    }
    
    fetchReelMetadata = async (): Promise<APIResponseInterface<{placeName: string[] , reelId: number , userId: string }[]>> => {
        const response = await this.dbInstance.fetchData<any>("Reel", undefined, undefined, {});
        console.log("Fetch reel metadata response:", response);
        return { success : true , data : response.data ? response.data.map((item:any) => ({
            placeName: item.placeNames.split("|"),
            reelId: item.id,
            userId: item.userId
        })) : [] }
    }
}