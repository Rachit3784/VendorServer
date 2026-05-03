import mongoose from "mongoose";

const customerSchema  = new mongoose.Schema({
    customerId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",   
        required : true
    },  
    customerDescription : {
        type : String,
        required : true
    },
    customerLocation : {
        type : String,
        required : true
    },
    customerContact : {
        type : String,
        required : true
    },

    totalAcceptedAppointments : {
        type : Number,
        default : 0
    },
    totalRejectedAppointments : {
        type : Number,
        default : 0
    },
    pendingAppointments : {
        type : Number,
        default : 0
    }

});

export const Customer = mongoose.model("Customer",customerSchema);

