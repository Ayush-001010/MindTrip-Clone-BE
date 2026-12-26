import sequelize from "../dbConfig";
import { DataTypes } from "sequelize";

const ItineraryInvitation = sequelize.define("ItineraryInvitation", {
    id:{
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    itineraryId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    inviteBy: {
        type: DataTypes.STRING,
        allowNull: false
    },
    inviteUrl: {
        type: DataTypes.STRING,
        allowNull: false
    }
});

export default ItineraryInvitation;