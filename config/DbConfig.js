import mongoose from "mongoose";    
import { DB_URL } from "./Env_Variable.js";


export const connectDB = async () => {
    try {
        await mongoose.connect(DB_URL).then(() => {
            console.log("Connected to MongoDB successfully");
        });
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
    }
};      