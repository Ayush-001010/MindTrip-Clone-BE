import sequelize from "../dbConfig";
import { DataTypes } from "sequelize";

const GlobePersonalization = sequelize.define("GlobePersonalization", {
    id : {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    userId :  {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    linkId : {
        type: DataTypes.STRING,
        allowNull: false
    },
    config:{
        type: DataTypes.TEXT,
        allowNull: false
    }
});

export default GlobePersonalization;