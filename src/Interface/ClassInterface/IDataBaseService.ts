import { Models } from "../../DB/model";
import { ISquareCoordinates } from "../../Service/BlogGlobeFeedService/BlogGlobeFeedService";
import { IDatabaseResponse } from "../ResponseInterface/IDatabaseResponse";

export default interface IDataBaseService {
    fetchData<T>(tableName : keyof Models , limit?: number , skip?: number, where?: Partial<T> , order?: any): Promise<IDatabaseResponse<T>>;
    fetchDataWhereIn<T>(tableName : keyof Models , column: keyof T, between: any[], condition?: Record<string, any>): Promise<IDatabaseResponse<T>>;
    createData<T>(tableName : keyof Models , data: T): Promise<IDatabaseResponse<T>>;
    updateData<T>(tableName : keyof Models , data: Partial<T>, filter?: Partial<T>, returning?: boolean): Promise<IDatabaseResponse<T>>;
    countData<T>(tableName : keyof Models , filter?: Partial<T>): Promise<IDatabaseResponse<number>>;
    deleteData<T>(tableName: keyof Models,condition?: Partial<T>): Promise<IDatabaseResponse<number>>;
    specialQuery<T>(type : "mostLikedLastSevenDays" | "mostLikedLastTwoHours" | "mostDislikedLastSevenDays" | "mostDislikedLastTwoHours" | "fetchReelsByPlaceName" | "fetchBlogIdAccordingToCoordinates" | "fetchReelIdAccordingToCoordinates" , placeName?: string , coordinates?:ISquareCoordinates ): Promise<IDatabaseResponse<T>>;
    groupBy<T>(tableName : keyof Models , column: string[], includeCount?: boolean): Promise<IDatabaseResponse<T>>;
}