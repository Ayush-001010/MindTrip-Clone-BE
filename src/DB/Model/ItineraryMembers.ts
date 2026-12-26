import sequelize from "../dbConfig";
import { DataTypes } from "sequelize";

const ItineraryMembers = sequelize.define("ItineraryMembers", {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    itineraryId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
});

export default ItineraryMembers;