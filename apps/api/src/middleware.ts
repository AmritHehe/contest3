import type { NextFunction, Request, Response } from "express";
import { error400_INVALID_SCHEMA, error401_UNAUTHORIZED } from ".";
import jwt, { decode, type JwtPayload } from "jsonwebtoken"
export function authMiddleware (req : Request  , res : Response , next : NextFunction){
    const bearerToken = req.headers.authorization
    if(!bearerToken || !bearerToken.startsWith("Bearer")){
        return res.status(401).json(error401_UNAUTHORIZED)
    }

    const tokenArray = bearerToken.split(" ")
    const jwttoken = tokenArray[1]
    
    const JWT_SECRET = process.env.JWT_SECRET
    try { 
        const decoded = jwt.verify(jwttoken , JWT_SECRET!) as JwtPayload & { userId : string , role : "customer" | "owner"}
        console.log("decoded role " + JSON.stringify(decoded))
        req.role = decoded.Role
        req.userId = decoded.userId
        next()
    }
    catch(e){
        res.status(400).json(error400_INVALID_SCHEMA)
    }
}