import sequelize from "../dbConfig";
import { DataTypes } from "sequelize";

const ItineraryChat = sequelize.define("ItineraryChat", {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    userMessage : {
        type: DataTypes.TEXT,
        allowNull: false
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    status:{
        type: DataTypes.ENUM("on-going", "completed"),
        allowNull: false
    },
    aiResponse: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    itineraryId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
});

export default ItineraryChat;