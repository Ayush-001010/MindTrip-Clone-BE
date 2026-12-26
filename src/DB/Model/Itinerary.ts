import sequelize from "../dbConfig";
import { DataTypes } from "sequelize";

const Itinerary = sequelize.define("Itinerary", {
    id : {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    placeNames : {
        type: DataTypes.STRING,
        allowNull: true
    },
    createdBy:{
        type: DataTypes.INTEGER,
        allowNull: false
    },
    budget: {
        type: DataTypes.FLOAT,
        allowNull: true
    },
    tripStartDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    tripEndDate: {
        type: DataTypes.DATE,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM("thinking" , "planned", "ongoing", "completed", "cancelled"),
        allowNull: false,
        defaultValue: "thinking"
    }
});

export default Itinerary;