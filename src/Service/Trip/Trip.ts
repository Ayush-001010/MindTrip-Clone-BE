import ICloudService from "../../Interface/ClassInterface/ICloudService";
import ITripInterface from "../../Interface/ClassInterface/ITripInterface";
import IExploreTrip from "../../Interface/DataInterface/IExploreTrip";
import APIResponseInterface from "../../Interface/ResponseInterface/APIResponseInterface";
import CloudFactory from "../Cloud/CloudFactory";
import DataBaseService from "../Database/Database";
import CommonService from "../Common/CommonService";
import { v4 as uuidv4 } from 'uuid';
import ITripDetails from "../../Interface/DataInterface/ITripDetails";
import IImportantDateResponse from "../../Interface/DataInterface/IImportantDateResponse";
import UserService from "../User/UserService";
import ITripHotelData from "../../Interface/DataInterface/ITripHotelData";
import { IMessage } from "../../Interface/ClassInterface/IGroupHub";
import GroupHub from "../GroupHub/GroupHub";
import ITripFlightData from "../../Interface/ClassInterface/IFlightInterface";

export default class Trip implements ITripInterface {
    dataBaseServiceInstance : DataBaseService;
    cloudServiceInstance : ICloudService;

    constructor(){
        this.dataBaseServiceInstance = new DataBaseService();    
        this.cloudServiceInstance = CloudFactory.getCloudServiceInstance();
    };

    exploreTrip = async (pageNo : number) : Promise<APIResponseInterface<IExploreTrip[] | null>> => {
        const dbFetchExploreTripResponse = await this.dataBaseServiceInstance.fetchData<IExploreTrip[]>("ExploreTrip", 4, (pageNo - 1) * 4);

        if(dbFetchExploreTripResponse.dataSuccess){
            const { data : exploreTripData} = dbFetchExploreTripResponse;
            exploreTripData?.forEach(trip => {
                const cloudResponse = this.cloudServiceInstance.getImages(trip.image || "");
                if(cloudResponse.cloudServiceSuccess && cloudResponse.data){
                    trip.image = cloudResponse.data;
                }
            });
            return { success: true, data: exploreTripData };
        } else {
            return { success: false, error : "Failed to fetch data from database", data: null };
        }
    };

    createNewTrip = async (userID : string) : Promise<APIResponseInterface<{ "url" : string }>> => {
        try { 
            const commonServiceInstance = CommonService.getInstance();
            const tripID = uuidv4();
            // Use UUID path so we encode 16 raw bytes (short ~22 chars)
            const base62 = commonServiceInstance.convertBase62(tripID, { isUUID: true });
            const dbResponse = await this.dataBaseServiceInstance.createData<any>("TripID", {
                userID: userID,
                tripID: tripID,
                base62: base62,
                tripName:tripID
            });
            if(dbResponse.dataSuccess){
                const userMappingDbResponse = await this.dataBaseServiceInstance.createData("UserTripMappingTable", {
                    userId: userID,
                    tripDetailsId:dbResponse.data?.dataValues.id
                });
                const tripDetailsDbResponse = await this.dataBaseServiceInstance.createData("TripDetails", {
                    tripID: tripID
                });
                if(!userMappingDbResponse.dataSuccess || !tripDetailsDbResponse.dataSuccess){
                    return { success: false, error: "Failed to create user-trip mapping or trip details" };
                }

                return { success: true, data: { "url": base62 } };
            } else {
                return { success: false, error: "Failed to create new trip" };
            }
        } catch(error){
            console.log("Error  ",error);
            return { success: false, error: "Failed to create new trip"};
        }
    };

    fetchTripDetails = async (tripID : string , base62?:string) : Promise<APIResponseInterface<ITripDetails|null>> => {
        if(base62){
            const dbFetchTripIDResponse = await this.dataBaseServiceInstance.fetchData<any>("TripID", 1, 0, { base62 });
            if(!dbFetchTripIDResponse.dataSuccess){
                return { success: false, error : "Failed to fetch trip ID from database", data: null };
            }
            tripID = dbFetchTripIDResponse.data?.[0]?.dataValues.tripID || "";
        }
        const dbFetchTripDetailsResponse = await this.dataBaseServiceInstance.fetchData<ITripDetails[]>("TripDetails", 1, 0, { tripID });
        // console.log("Fetch Trip Details From Database : ", dbFetchTripDetailsResponse);

        if(dbFetchTripDetailsResponse.dataSuccess){
            const tripDetailsData = dbFetchTripDetailsResponse.data?.[0] || null;
            return { success: true, data: tripDetailsData };
        } else {
            return { success: false, error : "Failed to fetch trip details from database", data: null };
        }
    };

    fetchTripMemberDetails = async (base62 : string) : Promise<APIResponseInterface<Array<{
        "userId": string;
        "userName": string;
        "userEmail": string;
        "userImage"?: string;
    }>|null>> => {
        const dbTripIDFetchResponse = await this.dataBaseServiceInstance.fetchData<any>("TripID", 1, 0, { base62 });
        if(!dbTripIDFetchResponse.dataSuccess){
            return { success: false, error : "Failed to fetch trip ID from database", data: null };
        }
        const tripIDFromDB = dbTripIDFetchResponse.data?.[0]?.dataValues.id || "";

        const dbFetchTripMemberDetailsResponse = await this.dataBaseServiceInstance.fetchData<{
            "userId": string;
        }[]>("UserTripMappingTable", undefined, 0, { tripDetailsId: tripIDFromDB });
        const result : Array<{
            "userId": string;
            "userName": string;
            "userEmail": string;
            "userImage"?: string;
        }> = [];
        if(dbFetchTripMemberDetailsResponse.dataSuccess){
            for(const member of dbFetchTripMemberDetailsResponse.data || []){
                const dpFetchUserDetailsResponse = await this.dataBaseServiceInstance.fetchData<{
                    "id": string;
                    "name": string;
                    "email": string;
                    "userImage"?: string;
                }[]>("User", 1, 0, { id: member.userId || "" });
                if(dpFetchUserDetailsResponse.dataSuccess){
                    const user = dpFetchUserDetailsResponse.data?.[0];
                    if(user){
                        result.push({
                            "userId": user.id || "",
                            "userName": user.name || "",
                            "userEmail": user.email || "",
                            "userImage": user.userImage || ""
                        });
                    }
                }
            }
            return { success: true, data: result };
        }
        
        return { success: false, error : "Failed to fetch trip member details from database", data: null };
    };

    createUserInvite = async (tripID: string, inviteUserBy: string): Promise<APIResponseInterface<{
        "url": string;
    }>> => {
        const inviteURLID = uuidv4();
        const commonServiceInstance = CommonService.getInstance();
        const base62InviteURLID = commonServiceInstance.convertBase62(inviteURLID , {
            isUUID: true
        });
        const dbOptResponse = await this.dataBaseServiceInstance.createData("UserInvite",{
            inviteURLID,
            base62: base62InviteURLID,
            tripID,
            inviteUserBy
        });
        if(dbOptResponse.dataSuccess){
            return { success: true, data: {  "url": `http://localhost:3000/i/${base62InviteURLID}` } };
        }
        return { success: false, error : "Failed to create user invite in database", data: {url : ""}};
    };

    validateUserInvite = async (
        inviteURLID: string
    ): Promise<
        APIResponseInterface<{
            tripID: string;
            tripName: string;
            inviteUserBy: string;
        } | null>
    > => {
    
        const dbUserInviteResponse = await this.dataBaseServiceInstance.fetchData<{
            tripID: string;
            inviteUserBy: string;
            createdAt: Date | string;
        }[]>("UserInvite", 1, 0, { inviteURLID });
    
    
        if (!dbUserInviteResponse.dataSuccess) {
            return {
                success: false,
                error: "Failed to fetch invite from database",
                data: null
            };
        }

        const inviteData = dbUserInviteResponse.data?.[0];
    
        if (!inviteData) {
            return {
                success: false,
                error: "INVITE_NOT_FOUND",
                data: null
            };
        }
    
        const createdAt = new Date(inviteData.createdAt).getTime();
        const currentTime = Date.now();
        const thirtyMinutes = 30 * 60 * 1000;
    
        if (Number.isNaN(createdAt)) {
            return {
                success: false,
                error: "INVITE_INVALID",
                data: null
            };
        }
    
        if (currentTime - createdAt >= thirtyMinutes) {
            return {
                success: false,
                error: "INVITE_EXPIRED",
                data: null
            };
        }
    
        const base62 = inviteData.tripID;
    
        const dbTripResponse = await this.dataBaseServiceInstance.fetchData<any>("TripID", 1, 0, { "base62" :base62 });
    
        
        if (!dbTripResponse.dataSuccess || !dbTripResponse.data?.[0]) {
            return {
                success: false,
                error: "TRIP_NOT_FOUND",
                data: null
            };
        }
        const tripID = dbTripResponse.data?.[0]?.dataValues.tripID;
    
        const dbTripDetailsResponse =
            await this.dataBaseServiceInstance.fetchData<{
                tripID: string;
                tripName: string;
            }[]>("TripID", 1, 0, { tripID });
    
        if (
            !dbTripDetailsResponse.dataSuccess ||
            !dbTripDetailsResponse.data?.[0]
        ) {
            return {
                success: false,
                error: "TRIP_ID_NOT_FOUND",
                data: null
            };
        }
    
        const tripDetails = dbTripDetailsResponse.data[0];
    
        return {
            success: true,
            data: {
                tripID,
                tripName: tripDetails.tripName,
                inviteUserBy: inviteData.inviteUserBy
            }
        };
    };

    resolveUserInviteShortUrl = async (
        base62: string
    ): Promise<APIResponseInterface<{ inviteURLID: string } | null>> => {
    
        const dbUserInviteResponse = await this.dataBaseServiceInstance.fetchData<{
            inviteURLID: string;
        }[]>("UserInvite", 1, 0, { base62 });
    
    
        if (!dbUserInviteResponse.dataSuccess) {
            return {
                success: false,
                error: "Failed to resolve invite URL",
                data: null
            };
        }
    
        const inviteData = dbUserInviteResponse.data?.[0];
    
        if (!inviteData) {
            return {
                success: false,
                error: "INVITE_NOT_FOUND",
                data: null
            };
        }
    
        return { success: true,data: {inviteURLID: inviteData.inviteURLID}};
    };

    fetchFinalItinerary = async (base62: string): Promise<APIResponseInterface<ITripDetails & { countUserOnTrip: number } | null>> => {
        // console.log("Fetching final itinerary for tripID: ", base62);

        const dbTripDFetchResponse = await this.dataBaseServiceInstance.fetchData<any>("TripID", 1, 0, { base62 });

        if(!dbTripDFetchResponse.dataSuccess){
            return { success: false, error : "Failed to fetch final itinerary from database", data: null };
        }
        const tripID = dbTripDFetchResponse.data?.[0].dataValues.tripID || null;
        const _id = dbTripDFetchResponse.data?.[0].dataValues.id || null;

        const dpTripDetailsResponse = await this.dataBaseServiceInstance.fetchData<any>(
            "TripDetails",
            1,
            0,
            { tripID },
            [["id", "DESC"]]
        );
        const countUserOnTrip = await this.dataBaseServiceInstance.countData("UserTripMappingTable",{
            tripDetailsId: _id
        });

        if(!dpTripDetailsResponse.dataSuccess || !countUserOnTrip.dataSuccess){
            return { success: false, error : "Failed to fetch final itinerary details from database", data: null };
        }
        const tripDetailsData = dpTripDetailsResponse.data?.[0] || null;
        // console.log("Trip details data: ", tripDetailsData);

        return {
            success: true,
            data: tripDetailsData
                ? { ...tripDetailsData.dataValues, countUserOnTrip: countUserOnTrip.data || 0 }
                : null
        };

    };

    setTripStartAndEnd = async (base62: string, startDate: string, endDate: string): Promise<APIResponseInterface<null>> => {
        try {
            const dbTripDFetchResponse = await this.dataBaseServiceInstance.fetchData<{id:number , tripID:string}[]>("TripID", 1, 0, { base62 });
            const tripID = dbTripDFetchResponse.data?.[0].tripID || null;
            const dbOptResponse = await this.dataBaseServiceInstance.updateData("TripDetails", { startDate, endDate }, { tripID });
            if(!dbOptResponse.dataSuccess){
                return { success: false, error: "Failed to set trip start and end dates", data: null };
            }
            return { success: true, error: "", data: null };
        } catch (error) {
            console.log("Error  ",error);
            return { success: false, error: "Failed to set trip start and end dates", data: null };
        }
    };

    setTripBudget = async (base62: string, budget: number): Promise<APIResponseInterface<null>> => {
        try {
            const dbTripDFetchResponse = await this.dataBaseServiceInstance.fetchData<{id:number , tripID:string}[]>("TripID", 1, 0, { base62 });
            const tripID = dbTripDFetchResponse.data?.[0].tripID || null;
            const dbOptResponse = await this.dataBaseServiceInstance.updateData("TripDetails", { budget }, { tripID });
            if(!dbOptResponse.dataSuccess){
                return { success: false, error: "Failed to set trip budget", data: null };
            }
            return { success: true, error: "", data: null };
        } catch (error) {
            console.log("Error  ",error);
            return { success: false, error: "Failed to set trip budget", data: null };
        }
    };

    joinTrip = async (tripID: string,userID: number): Promise<APIResponseInterface<null>> => {
    
        // Find the actual TripID row
        const dbTripResponse = await this.dataBaseServiceInstance.fetchData<{
            id: number;
            tripID: string;
        }[]>("TripID", 1, 0, { tripID });
    
        if (
            !dbTripResponse.dataSuccess ||
            !dbTripResponse.data?.[0]
        ) {
            return {
                success: false,
                error: "TRIP_NOT_FOUND",
                data: null
            };
        }
    
        const tripDetailsId = dbTripResponse.data[0].id;
    
        // Check whether user is already part of the trip
        const existingMappingResponse =
            await this.dataBaseServiceInstance.fetchData<{
                id: number;
            }[]>(
                "UserTripMappingTable",
                1,
                0,
                {
                    userId: userID,
                    tripDetailsId
                }
            );
    
        if (
            existingMappingResponse.dataSuccess &&
            existingMappingResponse.data &&
            existingMappingResponse.data.length > 0
        ) {
            return {
                success: true,
                data: null
            };
        }
    
        // Create membership
        const createMappingResponse =
            await this.dataBaseServiceInstance.createData(
                "UserTripMappingTable",
                {
                    userId: userID,
                    tripDetailsId:tripDetailsId
                }
            );
    
        if (!createMappingResponse.dataSuccess) {
            return {
                success: false,
                error: "FAILED_TO_JOIN_TRIP",
                data: null
            };
        }
    
        return {
            success: true,
            data: null
        };
    };


fetchTripIDs = async (userId: string): Promise<APIResponseInterface<any[] | null>> => {
    try {
        const dbResponse = await this.dataBaseServiceInstance.fetchData<any>(
            "UserTripMappingTable",
            undefined,
            undefined,
            { userId }
        );

        if (!dbResponse.dataSuccess || !dbResponse.data) {
            return {
                success: false,
                error: "FAILED_TO_FETCH_TRIP_IDS",
                data: null
            };
        }

        const tripPromises = dbResponse.data.map(async (row: any) => {
            const tripDetailsId = row.dataValues.tripDetailsId;

            const dbTripResponse = await this.dataBaseServiceInstance.fetchData<any>(
                "TripID",
                1,
                0,
                { id: tripDetailsId }
            );

            const trip = dbTripResponse.data?.[0]?.dataValues;

            if (!trip) return null;

            // Fetch the latest trip details.
            const tripDetailsResponse = await this.dataBaseServiceInstance.fetchData<any>(
                "TripDetails",
                1,
                0,
                { tripID: trip.tripID },
                [["id", "DESC"]]
            );

            const tripDetails = tripDetailsResponse.data?.[0]?.dataValues;

            // Fetch hotel records for this trip.
            const hotelResponse = await this.dataBaseServiceInstance.fetchData<any>(
                "TripHotel",
                undefined,
                undefined,
                { base62: trip.base62 }
            );

            const hotels = hotelResponse.data ?? [];

            const hotelStatus =
                hotels.length === 0
                    ? "notSelected"
                    : hotels.some((hotel: any) => hotel.dataValues?.isBooked === true || hotel.isBooked === true)
                        ? "booked"
                        : "notBooked";

            // Fetch flight records for this trip.
            const flightResponse = await this.dataBaseServiceInstance.fetchData<any>(
                "TripFlight",
                undefined,
                undefined,
                { base62: trip.base62 }
            );

            const flights = flightResponse.data ?? [];

            const flightStatus =
                flights.length === 0
                    ? "notSelected"
                    : flights.some((flight: any) => flight.dataValues?.isBooked === true || flight.isBooked === true)
                        ? "booked"
                        : "notBooked";

            return {
                id: trip.base62,
                name:
                    tripDetails?.tripName && tripDetails.tripName !== trip.tripID
                        ? tripDetails.tripName
                        : "Untitled Adventure",
                startDate: tripDetails?.startDate || null,
                endDate: tripDetails?.endDate || null,
                budget: tripDetails?.budget || null,
                tripItinerary: tripDetails?.tripItinerary || null,
                hotelStatus,
                flightStatus
            };
        });

        const trips = await Promise.all(tripPromises);

        // Remove invalid records and duplicate trips.
        const uniqueTrips = Array.from(
            new Map(
                trips
                    .filter((trip) => trip !== null)
                    .map((trip: any) => [trip.id, trip])
            ).values()
        );

        return {
            success: true,
            data: uniqueTrips
        };

    } catch (error) {
        console.log("Error fetching trip IDs:", error);

        return {
            success: false,
            error: "FAILED_TO_FETCH_TRIP_IDS",
            data: null
        };
    }
};


    createFinalItinerary = async (
        base62: string,
        tripName: string,
        tripItinerary: any
    ): Promise<null> => {
    
        console.log("Creating final itinerary...");
        console.log("Received Base62:", base62);
    
        const tripDetails = await this.dataBaseServiceInstance.fetchData<any>(
            "TripID",
            undefined,
            undefined,
            { base62 }
        );
    
        console.log("TripID lookup response:", tripDetails);
    
        if (
            !tripDetails.dataSuccess ||
            !tripDetails.data ||
            tripDetails.data.length === 0
        ) {
            console.error("No TripID record found for Base62:", base62);
            return null;
        }
    
        const tripID = tripDetails.data[0].tripID;
    
        console.log("Original TripID found:", tripID);
    
        const createItineraryResponse =
            await this.dataBaseServiceInstance.createData(
                "TripDetails",
                {
                    tripID,
                    tripName,
                    tripItinerary: JSON.stringify(tripItinerary)
                }
            );
    
        console.log(
            "Create TripDetails response:",
            createItineraryResponse
        );
    
        if (!createItineraryResponse.dataSuccess) {
            console.error("Failed to save itinerary into TripDetails");
            return null;
        }
    
        console.log("Final itinerary saved successfully!");
    
        return null;
    };
    searchImportantDates = async (userID: string): Promise<APIResponseInterface<IImportantDateResponse[]>> => {
        try{
            /*
            "data": [
        {
            "to": null,
            "from": null,
            "type": "birthday"
        },
        {
            "to": null,
            "from": null,
            "type": "anniversary"
        }
    ]
            */
            const userServiceInstance = new UserService();
            const importantDates = await userServiceInstance.fetchImportantDates(userID);
            if (!importantDates) {
                throw new Error("FAILED_TO_FETCH_IMPORTANT_DATES");
            }

            const { dateRange, birthdayDate, anniversaryDate } = importantDates;
            console.log("Birthday Date U: ", birthdayDate);
            console.log("Anniversary Date: ", anniversaryDate);
            const response : IImportantDateResponse[] = [];
            const currentMonth = new Date().getMonth() + 1;
            const currentYear = new Date().getFullYear();
            let isBirthDayOccurMiddleOfLongWeekend = false;
            let isAnniversaryOccurMiddleOfLongWeekend = false;

            for(let index = 0;index<dateRange.length;index++) {
                const { day, month } = dateRange[index];
                if(month < currentMonth) { 
                    continue;
                }
                const date = new Date(currentYear, month - 1, day , 10,0,0);
                const weekDay = date.getDay();
                if(weekDay === 0 || weekDay === 6) {
                    continue;
                }
                let startDate : Date | null = null;
                let endDate : Date | null = null;
                if(weekDay === 1 || weekDay === 2){
                    if(weekDay === 1){
                        startDate = new Date(date);
                        startDate.setDate(startDate.getDate() - 2);
                    }
                    if(weekDay === 2){
                        startDate = new Date(date);
                        startDate.setDate(startDate.getDate() - 3);
                    }
                    endDate = new Date(date);
                } else {
                    startDate = new Date(date);
                    console.log("Start Date: ", startDate);
                    endDate = new Date(date);
                    if(weekDay === 5){
                        endDate.setDate(endDate.getDate() + 2);
                    }
                    if(weekDay === 4){
                        endDate.setDate(endDate.getDate() + 3);
                    }
                    if(weekDay === 3){
                        endDate.setDate(endDate.getDate() + 4);
                    }
                    console.log("End Date: ", endDate);
                }
                while(index + 1 < dateRange.length) {
                    const { day: nextDay, month: nextMonth } = dateRange[index + 1];
                    const nextDate = new Date(currentYear, nextMonth - 1, nextDay , 10,0,0);
                    if(nextDate > endDate) {
                        const nextThreeDate = new Date(endDate);
                        nextThreeDate.setDate(nextThreeDate.getDate() + 3);
                        if(nextThreeDate >= nextDate) {
                            console.log("Next Date: ", nextDate, "End Date: ", endDate);
                            endDate = nextDate;
                        } else {
                            break;
                        }
                    } else {
                        break;
                    }
                    index++;
                }
                if (startDate && endDate) {
                    let type: "long-weekend" | "long-birthday-weekend" | "long-anniversary-weekend" = "long-weekend";
                
                    if (
                        birthdayDate &&
                        startDate <= birthdayDate &&
                        birthdayDate <= endDate
                    ) {
                        type = "long-birthday-weekend";
                        isBirthDayOccurMiddleOfLongWeekend = true;
                    } else if (
                        anniversaryDate &&
                        startDate <= anniversaryDate &&
                        anniversaryDate <= endDate
                    ) {
                        type = "long-anniversary-weekend";
                        isAnniversaryOccurMiddleOfLongWeekend = true;
                    }
                
                    response.push({
                        to: startDate,
                        from: endDate,
                        type: type
                    });
                }
                console.log("Start Date: ", startDate, "End Date: ", endDate);  
                console.log("Current Response: ", response);
            }
            console.log("Response: ", response);
            if (birthdayDate && !isBirthDayOccurMiddleOfLongWeekend) {
                response.push({
                    to: birthdayDate,
                    from: birthdayDate,
                    type: "birthday"
                });
            }
            
            if (anniversaryDate && !isAnniversaryOccurMiddleOfLongWeekend) {
                response.push({
                    to: anniversaryDate,
                    from: anniversaryDate,
                    type: "anniversary"
                });
            }
            return {success: true, data: response};
        } catch(error){
            console.log("Error searching important dates: ", error);
            return {success: false, error: "FAILED_TO_SEARCH_IMPORTANT_DATES", data: []};
        }
    };

    editTripName = async (base62 : string, newTripName: string): Promise<APIResponseInterface<boolean>> => {
        try{
            await this.dataBaseServiceInstance.updateData("TripID",{
                tripName: newTripName
            },{
                base62: base62
            })
            return {success: true, data: true};
        } catch(error){
            console.log("Error editing trip name: ", error);
            return {success: false, error: "FAILED_TO_EDIT_TRIP_NAME", data: false};
        }
    };

    createTripHotel = async (tripHotelData: ITripHotelData , type : "booked" | "wishlist"): Promise<APIResponseInterface<"booked" | "wishlist">> => {
        try{
            const addObj = {
                ...tripHotelData,
                isBooked : type === "booked"
            }
            await this.dataBaseServiceInstance.createData("TripHotel", addObj);
            return {success: true, data: type};
        } catch(error){
            console.log("Error  ",error);
            return {success : false};
        }
    };
    


    createTripFlight = async (
        tripFlightData: ITripFlightData,
        type: "booked" | "wishlist"
    ): Promise<APIResponseInterface<"booked" | "wishlist">> => {
        try {
            const bookingGroupId =
                tripFlightData.bookingGroupId ||
                `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    
            const { returnLeg, ...outboundData } = tripFlightData;
    
            const commonData = {
                base62: tripFlightData.base62,
                bookedBy: tripFlightData.bookedBy,
                isBooked: type === "booked",
                bookingGroupId,
                tripType: returnLeg ? "Round-trip" : "One-way",
            };
    
            // Save outbound flight
            const outboundResponse =
                await this.dataBaseServiceInstance.createData("TripFlight", {
                    ...outboundData,
                    ...commonData,
                    segments: JSON.stringify(outboundData.segments || []),
                    price: tripFlightData.price,
                    formattedPrice: tripFlightData.formattedPrice,
                });
    
            if (!outboundResponse.dataSuccess) {
                return { success: false };
            }
    
            // Save return flight if this is a round trip
            if (returnLeg) {
                const returnResponse =
                    await this.dataBaseServiceInstance.createData("TripFlight", {
                        flightId: `${tripFlightData.flightId}-RETURN`,
                        airline: returnLeg.airline,
                        airlineLogo: returnLeg.airlineLogo,
                        flightNumber: returnLeg.flightNumber,
                        origin: returnLeg.origin,
                        originCode: returnLeg.originCode,
                        destination: returnLeg.destination,
                        destinationCode: returnLeg.destinationCode,
                        departure: returnLeg.departure,
                        arrival: returnLeg.arrival,
                        durationMinutes: returnLeg.durationMinutes,
                        stops: returnLeg.stops,
                        price: 0,
                        formattedPrice: "Included in round-trip fare",
                        segments: JSON.stringify(returnLeg.segments || []),
                        isRefundable: tripFlightData.isRefundable,
                        emissionsKg: 0,
                        ...commonData,
                    });
    
                if (!returnResponse.dataSuccess) {
                    return { success: false };
                }
            }
    
            return { success: true, data: type };
    
        } catch (error) {
            console.log("Error creating trip flight:", error);
            return { success: false };
        }
    };
    

    fetchTripHotelDetails = async (base62: string): Promise<APIResponseInterface<ITripHotelData[] | null>> => {
        try{
            const response = await this.dataBaseServiceInstance.fetchData<any>("TripHotel", undefined , undefined,{
                base62: base62
            });
            return {success: true, data: response.data};
        } catch(error){
            console.log("Error fetching trip hotel details: ", error);
            return {success: false, error: "FAILED_TO_FETCH_TRIP_HOTEL_DETAILS", data: null};
        }
    };
    


    fetchTripFlightDetails = async (
        base62: string
    ): Promise<APIResponseInterface<ITripFlightData[] | null>> => {
        try {
            const response = await this.dataBaseServiceInstance.fetchData<any>(
                "TripFlight",
                undefined,
                undefined,
                { base62 }
            );
    
            
            const flights: ITripFlightData[] = response.data ?? [];

            const uniqueFlights: ITripFlightData[] = Array.from(
                new Map<string, ITripFlightData>(
                    flights.map((flight): [string, ITripFlightData] => [
                        `${flight.base62}_${flight.flightId}`,
                        flight
                    ])
                ).values()
            );
            return {
                success: true,
                data: uniqueFlights
            };
        } catch (error) {
            console.log("Error fetching trip flight details:", error);
    
            return {
                success: false,
                error: "FAILED_TO_FETCH_TRIP_FLIGHT_DETAILS",
                data: null
            };
        }
    };
    

    isUserTripAdmin = async (base62: string, userID: string): Promise<APIResponseInterface<boolean>> => {
        try {
            const fetchResponse = await this.dataBaseServiceInstance.fetchData<any>("TripID", undefined, undefined, {
                base62: base62,
                userID: userID
            });
            const data = fetchResponse.data;
            if(!data || data.length === 0){
                return {success: true, data: false};
            }
            return {success: true, data: true};
        } catch (error){
            console.log("Error checking if user is trip admin: ", error);
            return {success : false };
        }
    };

    fetchOldMessages = async (base62: string): Promise<APIResponseInterface<IMessage[]>> => {
        const groupHub = new GroupHub();
        return await groupHub.fetchOldMessages(base62);
    };

    likeOrDislikePollOption = async (optionID: number, like: boolean): Promise<APIResponseInterface<boolean>> => {
        const groupHub = new GroupHub();
        return await groupHub.likeOrDislikePollOption(optionID, like);
    };

    addCommentOnOpinion = async (postId : number , comment : string , userName : string , parentOpinionCommentId?: number): Promise<APIResponseInterface<boolean>> => {
        const groupHub = new GroupHub();
        return await groupHub.addCommentOnOpinion(postId, comment, userName, parentOpinionCommentId);
    };

    updateBookingDate = async (tripHotelData: ITripHotelData): Promise<APIResponseInterface<"booked">> => {
        try{
            const updateObj = {
                ...tripHotelData,
                isBooked: true,
                fromDate: tripHotelData.fromDate,
                toDate: tripHotelData.toDate
            }
            await this.dataBaseServiceInstance.updateData("TripHotel", updateObj, {
                id: tripHotelData.id
            });
            return {success: true, data: "booked"};
        } catch(error){
            console.log("Error updating booking date: ", error);
            return {success: false, error: "FAILED_TO_UPDATE_BOOKING_DATE"};
        }
    };

    checkAndSuggestTripDates = async (base62:string): Promise<APIResponseInterface<{isAlreadyExist:boolean , startDate?: Date , endDate?: Date }>> => {
        try{
            const tripIdDetails = await this.dataBaseServiceInstance.fetchData<any>("TripID",undefined,undefined, { base62: base62 });
            const tripId = tripIdDetails && tripIdDetails.data && tripIdDetails.data.length > 0 ? tripIdDetails.data[0].dataValues.tripID : null;
            if(!tripId){
                return {success: false, data: {isAlreadyExist: false}};
            }
            const tripDetails = await this.dataBaseServiceInstance.fetchData<any>("TripDetails",undefined,undefined, { tripID: tripId });
            if(!tripDetails || !tripDetails.data || tripDetails.data.length === 0 || !tripDetails.dataSuccess){
                throw new Error("Trip details not found");
            }
            const tripDetail = tripDetails.data[0];
            if(tripDetail.dataValues.endDate && tripDetail.dataValues.startDate){
                return {success: true, data: {isAlreadyExist: true}};
            } else {
                const tripHotels = await this.dataBaseServiceInstance.fetchData<any>("TripHotel",undefined,undefined, { base62: base62 },[["toDate" , "ASC"]]);
                if(!tripHotels || !tripHotels.data || tripHotels.data.length === 0 || !tripHotels.dataSuccess){
                    throw new Error("Trip hotels not found");
                }
                const bookedHotels = tripHotels.data.filter((hotel: any) => hotel.dataValues.isBooked);

                if(bookedHotels.length === 0){
                    throw new Error("No booked hotels found");
                }
                const firstBookedHotel = bookedHotels[0];
                const lastBookedHotel = bookedHotels[bookedHotels.length - 1];
                return {success: true, data: {isAlreadyExist: false, startDate: firstBookedHotel.dataValues.fromDate, endDate: lastBookedHotel.dataValues.toDate}};
            }
        } catch(error){
            // console.log("Error checking and suggesting trip dates: ", error);
            return {success: false, error: "FAILED_TO_CHECK_AND_SUGGEST_TRIP_DATES"};
        }
    };

    checkInUpdate = async (id: string, status: "Reached" | "Not Reached Yet", reachWhen?: string): Promise<APIResponseInterface<boolean>> => {
        const groupHub = new GroupHub();
        return await groupHub.checkInUpdate(id, status, reachWhen);
    };
}