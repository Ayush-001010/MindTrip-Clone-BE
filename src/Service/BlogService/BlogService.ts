import { Op } from "sequelize";
import IBlogService, { IFetchBlogFilter, IFetchBlogResult } from "../../Interface/ClassInterface/IBlogService";
import APIResponseInterface from "../../Interface/ResponseInterface/APIResponseInterface";
import IBlogData, { IBlogActivite, IBlogHotel, IBlogTravel } from "../../Interface/DataInterface/IBlogData";
import DataBaseService from "../Database/Database";
import BlogFeed from "../BlogFeed/BlogFeed";
import { IBlogWorkData } from "../../Interface/ClassInterface/IBlogService";

export default class BlogService implements IBlogService { 
    private dbInstance: DataBaseService;

    constructor() {
        this.dbInstance = new DataBaseService();
    }

    getMetaDataForBlog = async (): Promise<APIResponseInterface<string[]>> => {
        try {
            const dbInstance = new DataBaseService();
            const dbResponse = await dbInstance.fetchData<any>("MetaDataForBlog");
            if(dbResponse.dataSuccess){
                const metaData = dbResponse.data.map((item: any) => {
                    return item.dataValues.value
                });
                console.log("Meta Data: ", metaData);
                return { success: true, data: metaData };
            } else {
                return { success: false, data: [] };
            }
        } catch (error) {
            console.log("Error  ", error);
            return { success: false, data: [] };
        }
    }

    createNewBlog = async (blogData: IBlogData , userID: string , isSaveAsDraft?: boolean): Promise<APIResponseInterface<string>> => {
        try {
            if(isSaveAsDraft){
                console.log("Saving as draft: ", blogData.id);
                const dbResponseDraft = await this.dbInstance.updateData<any>("Blog",{
                    tripTitle : blogData?.tripTitle,
                    tripOverview : blogData?.tripOverview,
                    totalSpent : blogData?.totalSpent,
                    tripDuration : blogData?.tripDuration,
                    noOfPlaces : blogData?.noOfPlaces,
                    noOfActivities : blogData?.noOfActivities,
                    bookingURL : blogData?.bookingURL,
                    metaData: blogData?.metaData?.join(","),
                    profileImages: (blogData?.profileImages as string[]).join(","),
                    profileTitle: blogData?.profileTitle,
                    profileIcon: blogData?.profileIcon,
                    numberOfLikes: blogData?.numberOfLikes || 0,
                    userID: userID,
                },{
                    id : blogData?.id || 0
                });
                console.log("DB Response Draft: ", dbResponseDraft);
                if(!dbResponseDraft.dataSuccess){
                    return { success: false, data: "" };
                }
                const blogId = blogData?.id;
                console.log("DB Response Draft: ", blogId);
                console.log("Blog ID: ", blogId);
                blogData.activities.sort((a, b) => (a.index || 0) - (b.index || 0));
                console.log("Sorted Activities: ", blogData.activities);
                // Delete existing activities for the draft blog
                await this.dbInstance.deleteData("BlogActivity", { blogId: blogId });
                // Add new activities for the draft blog
                await Promise.all(blogData.activities.map(async (activity) => {
                console.log("Adding activity: ", activity);
                const dbResponseActivity = await this.dbInstance.createData<any>("BlogActivity",{
                    day: activity.day,
                    placeName: activity.placeName,
                    activityType: activity.activityType,
                    blogId: blogId,
                    time: activity.time,
                    description: activity.description,
                    tips: activity.tips?.join(","),
                    coordinates: JSON.stringify(activity.coordinates),
                    images: activity.images?.join(","),
                    sideActivities: JSON.stringify(activity.sideActivities),
                    amountSpent: activity.amountSpent,
                    longitude: activity.coordinates?.longitude,
                    latitude: activity.coordinates?.latitude,
                    });
                    return dbResponseActivity;
                }));
                // Delete blog hotel entries for the draft blog
                await this.dbInstance.deleteData("BlogHotel", { blogId: blogId });
                // Add new hotel entries for the draft blog
                await Promise.all(blogData.hotel.map(async (hotel) => {
                    const dbResponseHotel = await this.dbInstance.createData<any>("BlogHotel",{
                        name: hotel.name,
                        address: hotel.address,
                        checkInDate: hotel.checkInDate,
                        checkOutDate: hotel.checkOutDate,
                        amountSpent: hotel.amountSpent,
                        description: hotel.description,
                        images: hotel.images,
                        blogId: blogId,
                    });
                    return dbResponseHotel;
                }));
                // Delete existing travel entries for the draft blog
                await this.dbInstance.deleteData("BlogTravel", { blogId: blogId });
                // Add new travel entries for the draft blog
                await Promise.all(blogData.travel.map(async (travel) => {
                    const dbResponseTravel = await this.dbInstance.createData<any>("BlogTravel",{
                        time: travel.time,
                        activityNumber: travel.activityNumber,
                        day: travel.day,
                        travelType: travel.travelType,
                        amountSpent: travel.amountSpent,
                        description: travel.description,
                        blogId: blogId,
                    });
                    return dbResponseTravel;
                }));
                return { success: true, data: "" };
            }
            
            // Adding Blog
            const dbResponseBlog = await this.dbInstance.createData<any>("Blog",{
                tripTitle : blogData?.tripTitle,
                tripOverview : blogData?.tripOverview,
                totalSpent : blogData?.totalSpent,
                tripDuration : blogData?.tripDuration,
                noOfPlaces : blogData?.noOfPlaces,
                noOfActivities : blogData?.noOfActivities,
                bookingURL : blogData?.bookingURL,
                metaData: blogData?.metaData?.join(","),
                profileImages: (blogData?.profileImages as string[]).join(","),
                profileTitle: blogData?.profileTitle,
                profileIcon: blogData?.profileIcon,
                numberOfLikes: blogData?.numberOfLikes || 0,
                userID: userID,
            });

            const blogId = dbResponseBlog.data.id;

            // Destroy Blog Work
            await this.dbInstance.deleteData("BlogWork", { blogId: blogId });

            if(!dbResponseBlog.dataSuccess){
                return { success: false, data: "" };
            }
            console.log("DB Response: ", dbResponseBlog);

            console.log("Blog ID: ", blogId);

            blogData.activities.sort((a, b) => (a.index || 0) - (b.index || 0));

            console.log("Sorted Activities: ", blogData.activities);

            // Adding Activity for Blog
            await Promise.all(blogData.activities.map(async (activity) => {
                console.log("Adding activity: ", activity);
                const dbResponseActivity = await this.dbInstance.createData<any>("BlogActivity",{
                    day: activity.day,
                    placeName: activity.placeName,
                    activityType: activity.activityType,
                    blogId: blogId,
                    time: activity.time,
                    description: activity.description,
                    tips: activity.tips?.join(","),
                    coordinates: JSON.stringify(activity.coordinates),
                    images: activity.images?.join(","),
                    sideActivities: JSON.stringify(activity.sideActivities),
                    amountSpent: activity.amountSpent,
                    longitude: activity.coordinates?.longitude,
                    latitude: activity.coordinates?.latitude,
                });
                return dbResponseActivity;
            }));

            await Promise.all(blogData?.hotel.map(async (hotel) => {
                return await this.dbInstance.createData<any>("BlogHotel",{
                    name: hotel.name,
                    address: hotel.address,
                    checkInDate: hotel.checkInDate,
                    checkOutDate: hotel.checkOutDate,
                    amountSpent: hotel.amountSpent,
                    blogId: blogId,
                });
            }));

            await Promise.all(blogData?.travel.map(async (travel) => {
                return await this.dbInstance.createData<any>("BlogTravel",{
                    time: travel.time,
                    activityNumber: travel.activityNumber,
                    description: travel.description,
                    amountSpent: travel.amountSpent,
                    day: travel.day,
                    travelType: travel.travelType,
                    blogId: blogId,
                });
            }));

            const blogFeedService = new BlogFeed();
            await blogFeedService.addBlogToFriendAndFollowers(blogId, userID);

            return { success: true, data: blogId };
        } catch (error) {
            console.log("Error creating new blog: ", error);
        }
        return { success: false, data: "" };
    }

    fetchTopFiveBlogs = async (): Promise<{ success: boolean; data: IBlogData[] }> => {
        try {
            const dbResponse = await this.dbInstance.fetchData<IBlogData[]>("Blog",5,0,undefined,[["numberOfLikes", "DESC"]]);
            if(dbResponse.dataSuccess && dbResponse.data && dbResponse.data?.length > 0){
                dbResponse.data.forEach(blog => {
                    blog.numberOfLikes = blog.numberOfLikes || 0;
                    blog.profileImages = (blog.profileImages as string)?.split(",") || [];
                });
                return { success: true, data: dbResponse.data };
            }
            return { success: false, data: [] };
        } catch (error) {
            console.log("Error fetching top five blogs: ", error);
            return { success: false, data: [] };
        }
    }

    fetchBlog = async (filter: IFetchBlogFilter): Promise<APIResponseInterface<IFetchBlogResult>> => {
        const limit = 10;
        const page = Math.max(1, Math.floor(filter.page) || 1);
        const emptyResult: IFetchBlogResult = { blogs: [], page, limit, totalCount: 0, totalPages: 0 };
        try {
            const conditions: any[] = [];

            const placeName = filter.placeName?.trim();
            if (placeName) {
                const activityResponse = await this.dbInstance.fetchData<any[]>("BlogActivity", undefined, undefined, {
                    placeName: { [Op.like]: `%${placeName}%` }
                });
                if (!activityResponse.dataSuccess) {
                    return { success: false, data: emptyResult };
                }
                const blogIds = [...new Set((activityResponse.data || []).map((activity: any) => activity.blogId))];
                if (blogIds.length === 0) {
                    return { success: true, data: emptyResult };
                }
                conditions.push({ id: { [Op.in]: blogIds } });
            }

            if (filter.budget && filter.budget > 0) {
                conditions.push({ totalSpent: { [Op.lte]: filter.budget } });
            }

            if (filter.noOfPlaces && filter.noOfPlaces > 0) {
                conditions.push({ noOfPlaces: { [Op.lte]: filter.noOfPlaces } });
            }

            const profileOrTitle = filter.profileOrTitle?.trim();
            if (profileOrTitle) {
                conditions.push({
                    [Op.or]: [
                        { profileTitle: { [Op.like]: `%${profileOrTitle}%` } },
                        { tripTitle: { [Op.like]: `%${profileOrTitle}%` } },
                    ]
                });
            }

            const metaData = (filter.metaData || []).map(item => item.trim()).filter(Boolean);
            if (metaData.length > 0) {
                conditions.push({
                    [Op.or]: metaData.map(item => ({ metaData: { [Op.like]: `%${item}%` } }))
                });
            }

            const where = conditions.length > 0 ? { [Op.and]: conditions } : undefined;

            const countResponse = await this.dbInstance.countData<any>("Blog", where);
            if (!countResponse.dataSuccess) {
                return { success: false, data: emptyResult };
            }
            const totalCount = countResponse.data || 0;

            const dbResponse = await this.dbInstance.fetchData<any[]>("Blog", limit, (page - 1) * limit, where, [["createdAt", "DESC"], ["id", "DESC"]]);
            if (!dbResponse.dataSuccess) {
                return { success: false, data: emptyResult };
            }

            const blogs: IBlogData[] = await Promise.all((dbResponse.data || []).map(async (blog: any) => {
                const plainBlog = blog.get ? blog.get({ plain: true }) : blog;
                const like = await this.dbInstance.countData("BlogLikeByUser", { blogId: plainBlog.id });
                return {
                    ...plainBlog,
                    numberOfLikes: like.data || 0,
                    profileImages: (plainBlog.profileImages as string)?.split(",") || [],
                    metaData: (plainBlog.metaData as string)?.split(",").filter(Boolean) || [],
                };
            }));

            return {
                success: true,
                data: { blogs, page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) }
            };
        } catch (error) {
            console.log("Error fetching blogs: ", error);
            return { success: false, data: emptyResult };
        }
    }

    fetchBlogByID = async (id: number): Promise<APIResponseInterface<IBlogData>> => {
        const emptyBlogData: IBlogData = {
            tripTitle: "",
            tripOverview: "",
            totalSpent: 0,
            tripDuration: 0,
            noOfPlaces: 0,
            noOfActivities: 0,
            activities: [],
            hotel: [],
            bookingURL: "",
            travel: [],
            metaData: [],
            profileImages: [],
            profileTitle: "",
            profileIcon: "",
            numberOfLikes: 0,
        };
        try {
            const blogResponse = await this.dbInstance.fetchData<any[]>("Blog", 1, 0, { id });
            if (!blogResponse.dataSuccess || !blogResponse.data || blogResponse.data.length === 0) {
                return { success: false, data: emptyBlogData };
            }
            const blog = blogResponse.data[0];
            const plainBlog = blog.get ? blog.get({ plain: true }) : blog;

            const [activityResponse, hotelResponse, travelResponse] = await Promise.all([
                this.dbInstance.fetchData<any[]>("BlogActivity", undefined, undefined, { blogId: id }, [["day", "ASC"], ["id", "ASC"]]),
                this.dbInstance.fetchData<any[]>("BlogHotel", undefined, undefined, { blogId: id }, [["id", "ASC"]]),
                this.dbInstance.fetchData<any[]>("BlogTravel", undefined, undefined, { blogId: id }, [["day", "ASC"], ["id", "ASC"]]),
            ]);

            const activities: IBlogActivite[] = (activityResponse.dataSuccess ? activityResponse.data || [] : []).map((activity: any) => {
                const plainActivity = activity.get ? activity.get({ plain: true }) : activity;
                return {
                    type: "activity",
                    day: plainActivity.day,
                    placeName: plainActivity.placeName,
                    activityType: plainActivity.activityType,
                    time: plainActivity.time,
                    description: plainActivity.description,
                    tips: (plainActivity.tips as string)?.split(",").filter(Boolean) || [],
                    coordinates: plainActivity.coordinates ? JSON.parse(plainActivity.coordinates) : { latitude: 0, longitude: 0 },
                    images: (plainActivity.images as string)?.split(",").map((img: string) => `https://${process.env.AWS_CloudFront_Domain}/` + img.trim()).filter(Boolean) || [],
                    sideActivities: plainActivity.sideActivities ? JSON.parse(plainActivity.sideActivities) : [],
                    amountSpent: plainActivity.amountSpent,
                };
            });

            const hotel: IBlogHotel[] = (hotelResponse.dataSuccess ? hotelResponse.data || [] : []).map((hotelItem: any) => {
                const plainHotel = hotelItem.get ? hotelItem.get({ plain: true }) : hotelItem;
                return {
                    name: plainHotel.hotelName || "",
                    address: plainHotel.address || "",
                    checkInDate: plainHotel.checkInDate,
                    checkOutDate: plainHotel.checkOutDate,
                    amountSpent: plainHotel.amountSpent,
                    description: plainHotel.description,
                    images: plainHotel.images || "",
                };
            });

            const travel: IBlogTravel[] = (travelResponse.dataSuccess ? travelResponse.data || [] : []).map((travelItem: any) => {
                const plainTravel = travelItem.get ? travelItem.get({ plain: true }) : travelItem;
                return {
                    type: "travel",
                    time: plainTravel.time,
                    activityNumber: plainTravel.activityNumber,
                    day: plainTravel.day,
                    travelType: plainTravel.travelType,
                    amountSpent: plainTravel.amountSpent,
                    description: plainTravel.description,
                };
            });

            const blogData: IBlogData = {
                tripTitle: plainBlog.tripTitle,
                tripOverview: plainBlog.tripOverview,
                totalSpent: plainBlog.totalSpent,
                tripDuration: plainBlog.tripDuration,
                noOfPlaces: plainBlog.noOfPlaces,
                noOfActivities: plainBlog.noOfActivities,
                activities,
                hotel,
                bookingURL: plainBlog.bookingURL,
                travel,
                metaData: (plainBlog.metaData as string)?.split(",").filter(Boolean) || [],
                profileImages: (plainBlog.profileImages as string)?.split(",").map((img: string) => `https://${process.env.AWS_CloudFront_Domain}/` + img.trim()) || [],
                profileTitle: plainBlog.profileTitle,
                profileIcon: plainBlog.profileIcon,
                numberOfLikes: plainBlog.numberOfLikes || 0,
            };

            return { success: true, data: blogData };
        } catch (error) {
            console.log("Error fetching blog by id: ", error);
            return { success: false, data: emptyBlogData };
        }
    }

    fetchProfileAndTitle = async () : Promise<{ profile: string; title: string; }[]> => {
        try {
            const dbResponse = await this.dbInstance.fetchData<any[]>("Blog",1,0,undefined,[["createdAt", "DESC"]]);
            const result : {profile : string; title:string}[] = []; 
            if(dbResponse.dataSuccess && dbResponse.data){
                dbResponse.data.forEach(blog => {
                    result.push({
                        profile: blog.profileTitle || "",
                        title: blog.tripTitle || ""
                    });
                });
            }
            return result;
        } catch (error) {
            console.log("Error fetching profile and title: ", error);
            return [];
        }

    }

    fetchLastSevenDaysMostLikedBlogs = async () : Promise<IBlogData[]> => {
        return [];
    }

    fetchBlogActivityName = async (blogId: number) : Promise<APIResponseInterface<string[]>> => {
        try {
            const dbResponse = await this.dbInstance.fetchData<any[]>("BlogActivity",undefined,undefined,{
                blogId
            },[["createdAt", "DESC"]]);
            if(dbResponse.dataSuccess && dbResponse.data){
                const activityNames = dbResponse.data.map(activity => activity.placeName || "");
                return { success: true, data: activityNames };
            }
            return { success: false, data: [] };
        } catch (error) {
            console.log("Error fetching blog activity names: ", error);
            return { success: false, data: [] };
        }
    }

    fetchBlogWorkByUserId = async (userId: string) : Promise<APIResponseInterface<IBlogWorkData[]>> => {
        try {
            const dbResponse = await this.dbInstance.fetchData<any[]>("BlogWork",undefined,undefined,{
                userId
            },[["createdAt", "DESC"]]);
            if(dbResponse.dataSuccess && dbResponse.data){
                const blogWorkData = dbResponse.data.map(work => ({
                    id: work.id,
                    userId: work.userId,
                    blogId: work.blogId,
                    title: work.title || ""
                }));
                return { success: true, data: blogWorkData };
            }
            return { success: false, data: [] };
        } catch (error) {
            console.log("Error fetching blog work by user id: ", error);
            return { success: false, data: [] };
        }
    }

    createInProgressBlog = async (userId: string) : Promise<APIResponseInterface<number>> => {
        const dbResponse = await this.dbInstance.createData<any>("Blog", {
            "userID" : userId
        });
        if(dbResponse.dataSuccess && dbResponse.data){
            const blogId = dbResponse.data.id;
            const workResponse = await this.dbInstance.createData<any>("BlogWork", {
                userId,
                blogId,
                title: ""
            });
            if(workResponse.dataSuccess && workResponse.data){
                return { success: true, data: blogId };
            }
        }
        return { success: false, data: 0 };
    }

    fetchBlogsMetadata = async () : Promise<APIResponseInterface<{placeName: string , blogId: number , userId: string }[]>> => {
        try {
            const dbResponse = await this.dbInstance.fetchData<any[]>("BlogActivity",undefined,undefined,{},[["createdAt", "DESC"]]);
            if(dbResponse.dataSuccess && dbResponse.data){
                const metadata = dbResponse.data.map(blog => ({
                    placeName: blog.placeName || "",
                    blogId: blog.blogId,
                    userId: blog.userId || ""
                }));
                return { success: true, data: metadata };
            }
            return { success: false, data: [] };
        } catch (error) {
            console.log("Error fetching blogs metadata: ", error);
            return { success: false, data: [] };
        }
    }
}