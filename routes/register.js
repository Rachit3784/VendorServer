import express from "express";
import { Signup } from "../controller/Signup.js";

export const registerRouter = express.Router();

registerRouter.get("/register",Signup);



