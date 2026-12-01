import { v4 as uuidv4 } from "uuid";
import IBlogGlobeFeedService, { IBlogPlace, IUserProfileDataAccordingToCoordinates } from "../../Interface/ClassInterface/IBlogGlobeFeed";
import APIResponseInterface from "../../Interface/ResponseInterface/APIResponseInterface";
import DataBaseService from "../Database/Database";
import UserService from "../User/UserService";


export interface ISquareCoordinates {
    northWest: { latitude: number, longitude: number };
    northEast: { latitude: number, longitude: number };
    southEast: { latitude: number, longitude: number };
    southWest: { latitude: number, longitude: number };
}

export default class BlogGlobeFeedService implements IBlogGlobeFeedService {
    dbInstance : DataBaseService;

    constructor() {
        this.dbInstance = new DataBaseService();
    }

    private getSquareCoordinates = (latitude: number,longitude: number,sizeInMeters: number) : ISquareCoordinates => {
        const halfSize = sizeInMeters / 2;
        const latOffset = halfSize / 111320;
        const lonOffset = halfSize / (111320 * Math.cos(latitude * Math.PI / 180));
        return {
            northWest: {
                latitude: latitude + latOffset,
                longitude: longitude - lonOffset
            },
            northEast: {
                latitude: latitude + latOffset,
                longitude: longitude + lonOffset
            },
            southEast: {
                latitude: latitude - latOffset,
                longitude: longitude + lonOffset
            },
            southWest: {
                latitude: latitude - latOffset,
                longitude: longitude - lonOffset
            }
        };
    };

    fetchBlogUniquePlaces = async () : Promise<IBlogPlace[]> => {
        try {
            const response = await this.dbInstance.groupBy<IBlogPlace[]>("BlogActivity", ["longitude", "latitude"], true);
            console.log("Response from DB: ", response.data?.map(item => ({ placeName: item.placeName, longitude: item.longitude, latitude: item.latitude })));
            const uniqueLongitudeLatitude = response.data?.map(item => ({longitude: item.longitude, latitude: item.latitude, count: item.count }));
            console.log("Unique Longitude and Latitude: ", uniqueLongitudeLatitude);
            const uniquePlaces : { placeName: string, longitude: number, latitude: number, count: number }[] = [];
            await Promise.all((uniqueLongitudeLatitude ?? []).map(async (item) => {
                const res1 = await this.dbInstance.fetchData<any>("BlogActivity",1,0,{
                    longitude: item.longitude,
                    latitude: item.latitude
                })
                console.log("Response for unique longitude and latitude: ", res1);
                if(res1.dataSuccess && res1.data && res1.data.length > 0){
                    uniquePlaces.push({
                        placeName: res1.data[0].placeName,
                        longitude: res1.data[0].longitude,
                        latitude: res1.data[0].latitude,
                        count: item.count
                    });
                }
                return null;
            }));

            console.log("Unique Places: ", uniquePlaces);
            if(response.dataSuccess && response.data){
                return uniquePlaces;
            }
            return [];
        } catch (error) {
            console.log("Error  ",error);
            return [];
        }
    }

    fetchUserProfileAccordingToCoordinates = async (coordinates: {longitude: number, latitude: number}[], userId: string) : Promise<APIResponseInterface<IUserProfileDataAccordingToCoordinates[]>> => {
        const squareCoordinates : ISquareCoordinates[] = [];
        for (const coord of coordinates) {
            squareCoordinates.push(this.getSquareCoordinates(coord.latitude, coord.longitude, 20000)); // Assuming 20 km as the size
        }

        console.log("Square Coordinates: ", squareCoordinates);

        const uniqueBlogIds: Set<number> = new Set();
        const uniqueReelUserIds: Map<number, number[]> = new Map();

        await Promise.all(squareCoordinates.map(async (coord) => {
            const response = await this.dbInstance.specialQuery<any>("fetchBlogIdAccordingToCoordinates", undefined, coord);
            const blogIds = response.data ?? [];
            console.log("Response for blogIds for square coordinates: ", blogIds);
            blogIds.forEach((id : number) => uniqueBlogIds.add(id));
            const reels = await this.dbInstance.specialQuery<any>("fetchReelIdAccordingToCoordinates", undefined, coord);
            console.log("Response for reels for square coordinates: ", reels);
            const reelIds = reels.data ?? [];
            reelIds.forEach((data : {userId : string , reelId : number}) => {
                console.log("Processing reel data: ", data);
                if(data.userId.split("|").length === 1){
                    const userId = parseInt(data.userId.split("|")[0]);
                    if(!uniqueReelUserIds.has(userId)){
                        uniqueReelUserIds.set(userId, []);
                    }
                    uniqueReelUserIds.get(userId)?.push(data.reelId);
                } else {
                    data.userId.split("|").forEach((part) => {
                        const userId = parseInt(part);
                        if(!uniqueReelUserIds.has(userId)){
                            uniqueReelUserIds.set(userId, []);
                        }
                        uniqueReelUserIds.get(userId)?.push(data.reelId);
                    });
                }
            });
            return null;
        }));

        console.log("Unique User Reel IDs: ", uniqueReelUserIds);
        const blogUserIds: Map<number, number[]> = new Map();

        await Promise.all(Array.from(uniqueBlogIds).map(async (blogId) => {
            const response = await this.dbInstance.fetchData<any>("Blog",undefined,undefined,{ id : blogId } , ["userID"]);

            const userIds = response.data ?? [];
            userIds.forEach((user: any) => {
                const userId = parseInt(user.userID);
                if(!blogUserIds.has(userId)){
                    blogUserIds.set(userId, [
                        blogId
                    ]);
                }
                blogUserIds.get(userId)?.push(blogId);
            });
        }));

        
        console.log("Unique Blog User IDs: ", blogUserIds);
        const userService = new UserService();

        const friendDetails = await userService.fetchUserFriendsDetails(userId);
        const friendIds = friendDetails.data?.friendDetails.map((friend: any) => friend.id) || [];
        // console.log("Friend Details: ", friendIds);

        const userLikedBlogs = await userService.userLikedBlogs(userId);

        const likedBlogIds = userLikedBlogs.data?.map((blog: any) => blog.id) || [];
        // console.log("User Liked Blogs: ", likedBlogIds);

        const score : Map<number, {
            type : "blog" | "reel" | "both",
            score: number,
            reelIds: number[],
            blogIds: number[]
        }> = new Map();


        blogUserIds.forEach(( blogIds , userId : number) => {
            if(friendIds.includes(userId)) {
                score.set(userId, {
                    type: "blog",
                    score: 110,
                    reelIds: [],
                    blogIds: blogIds
                });
            } else {
                score.set(userId, {
                    type: "blog",
                    score: 10,
                    reelIds: [],
                    blogIds: blogIds
                });
            }

            if(likedBlogIds.includes(userId)) {
                const existingScore = score.get(userId);
                if(existingScore) {
                    score.set(userId, {
                        type: existingScore.type === "blog" ? "both" : existingScore.type,
                        score: existingScore.score + 30,
                        reelIds: existingScore.reelIds,
                        blogIds: existingScore.blogIds
                    });
                }
            }
        });

        console.log("User Scores After Blog : ", score);

        
        uniqueReelUserIds.forEach((reelIds, userId) => {
            if(friendIds.includes(userId)) {
                const existingScore = score.get(userId);
                if(existingScore) {
                    score.set(userId, {
                        type: existingScore.type === "reel" ? "both" : existingScore.type,
                        score: existingScore.score + 115,
                        reelIds: reelIds,
                        blogIds: existingScore.blogIds,
                    });
                } else {
                    score.set(userId, {
                        type: "reel",
                        score: 115,
                        reelIds: reelIds,
                        blogIds: []
                    });
                }
            } else {
                const existingScore = score.get(userId);
                if(existingScore) {
                    score.set(userId, {
                        type: existingScore.type === "reel" ? "both" : existingScore.type,
                        score: existingScore.score + 15,
                        reelIds: reelIds,
                        blogIds: existingScore.blogIds,
                    });
                } else {
                    score.set(userId, {
                        type: "reel",
                        score: 15,
                        reelIds: reelIds,
                        blogIds: []
                    });
                }
            }
        })
        console.log("User Scores After Reel : ", score);
        const res : IUserProfileDataAccordingToCoordinates[] = [];
        score.forEach((value, key) => {
            console.log("Processing userId: ", key, " with value: ", value);
            res.push({
                userId: key,
                type: value.type,
                userImage: "", // Add appropriate value
                userName: "", // Add appropriate value
                isFriendOrNot: false, // Add appropriate value
                userAbout: "",
                reelIds: value.reelIds.filter((v, i, a) => a.indexOf(v) === i), // Add appropriate value & unique IDs
                blogIds: value.blogIds.filter((v, i, a) => a.indexOf(v) === i) // Add appropriate value & unique IDs
            });
        });

        await Promise.all(res.map(async (userProfile) => {
            const userId = userProfile.userId;
            const res1 = await this.dbInstance.fetchData<any>("User" , undefined , undefined, { id : userId });
            if(res1 && res1.data && res1.data.length > 0) {
                const userData = res1.data[0];
                userProfile.userImage = userData.userImage ? "https://" + process.env.AWS_CloudFront_Domain + "/" + userData.userImage : "";
                userProfile.userName = userData.name || "";
                userProfile.isFriendOrNot = friendIds.includes(userId);
                userProfile.userAbout = userData.about || "";
            }
        }))
        return {success : true , data : res};
    }

    saveGlobePersonalization = async (userId: string, config: string) => {
        try {
            const linkId = uuidv4();
            await this.dbInstance.createData("GlobePersonalization", {
                userId: parseInt(userId),
                linkId: linkId,
                config: config
            });
            return { success: true, data: linkId };
        } catch (error) {
            console.log("Error saving globe personalization: ", error);
            return { success: false, data: "" };
        }
    }

    fetchGlobePersonalization = async (linkId: string) => {
        try {
            const res = await this.dbInstance.fetchData<any>("GlobePersonalization", undefined, undefined, { linkId: linkId });
            if(res && res.data && res.data.length > 0) {
                const personalizationData = res.data[0];
                return { success: true, data: personalizationData.config || "" };
            }
            return { success: true, data: "" };
        } catch (error) {
            console.log("Error fetching globe personalization: ", error);
            return { success: false, data: "" };
        }
    }
}