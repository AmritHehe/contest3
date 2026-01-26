// ## **ID Generation**

// Use any method to generate unique string IDs:

// - UUID v4
// - nanoid
// - Custom prefix + random string (e.g., `usr_`, `hotel_`, `room_`, `booking_`, `review_`)

import express from "express"
import jwt from "jsonwebtoken"
import cors from "cors"
import z, { email, uuid } from "zod"
import type { JsonObject } from "@prisma/client/runtime/client"
import { password } from "bun"
import { prisma } from "@repo/database"
import { v4 as uuidv4 } from 'uuid';
import bcrypt from "bcrypt"
import { Role } from "../../../packages/database/generated/client"
import { authMiddleware } from "./middleware"
import { toDotPath } from "zod/v4/core"
const app = express()
app.use(express.json())


const JWT_SECRET = process.env.JWT_SECRET

export const error400_INVALID_SCHEMA  :JsonObject= { 
    success : false,
    data : null ,
    error : "INVALID_REQUEST"
}
export const error400_EMAIL_EXISTS  :JsonObject= { 
    success : false,
    data : null ,
    error : "EMAIL_ALREADY_EXISTS"
}
export const error400_ROOM_ALREADY_EXISTS  :JsonObject= { 
    success : false,
    data : null ,
    error : "ROOM_ALREADY_EXISTS"
}

export const error400_ROOM_NOT_AVAILABLE  :JsonObject= { 
    success : false,
    data : null ,
    error : "ROOM_NOT_AVAILABLE"
}

export const error400_INVALID_DATES :JsonObject= { 
    success : false,
    data : null ,
    error : "INVALID_DATES"
}
export const error400_INVALID_CAPACITY :JsonObject= { 
    success : false,
    data : null ,
    error : "INVALID_CAPACITY"
}
export const error404_HOTEL_NOT_FOUND  :JsonObject= { 
    success : false,
    data : null ,
    error : "HOTEL_NOT_FOUND"
}
export const error404_ROOM_NOT_FOUND  :JsonObject= { 
    success : false,
    data : null ,
    error : "ROOM_NOT_FOUND"
}
export const error404_BOOKING_NOT_FOUND  :JsonObject= { 
    success : false,
    data : null ,
    error : "BOOKING_NOT_FOUND"
}
export const error400_BOOKING_NOT_ELIGIBLE  :JsonObject= { 
    success : false,
    data : null ,
    error : "BOOKING_NOT_ELIGIBLE"
}
export const error401_NVALID_CREDENTIALS  :JsonObject= { 
    success : false,
    data : null ,
    error : "INVALID_CREDENTIALS"
}
export const error401_UNAUTHORIZED  :JsonObject= { 
    success : false,
    data : null ,
    error : "UNAUTHORIZED"
}
export const error403_FORBIDDEN :JsonObject= { 
    success : false,
    data : null ,
    error : "FORBIDDEN"
}


const signupSchema = z.object({
    name : z.string() ,
    email : z.email(),
    password : z.string(),
    role : z.enum(["customer" , "owner"]).default("customer"),
    phone : z.string().optional()
})
const signinSchema = z.object({
    email : z.email() ,
    password : z.string()
})
const createHotelSchema = z.object({
    name : z.string(),
    description : z.string(),
    city : z.string(),
    country : z.string() , 
    amenities : z.string().array()
})
const createRoomSchema = z.object({
    roomNumber : z.string(),
    roomType : z.string(),
    pricePerNight : z.number(),
    maxOccupancy : z.number()
})
const createBookingSchema = z.object({
    roomId : z.string(),
    checkInDate : z.coerce.date(),
    checkOutDate : z.coerce.date(),
    guests : z.number()
})
const createReviewSchema = z.object({
    bookingId : z.string(),
    rating : z.number(),
    comment : z.string()
})
app.post("/api/auth/signup"  , async (req , res)=> { 
    const {data  , success} = signupSchema.safeParse(req.body);
    if(!success || !data){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    const exisitingUser = await prisma.user.findUnique({
        where : { 
            email : data.email
        }
    })
    if(exisitingUser){ 
        return res.status(400).json(error400_EMAIL_EXISTS)
    }
    const hashedPassword = await bcrypt.hash(data.password , 10)

    try { 
        const result = await prisma.user.create({
            data : {
                name : data?.name , 
                email : data.email ,
                password : hashedPassword ,
                role : data.role , 
                phone : data?.phone , 
                created_at : new Date()
            }
        })
        return res.status(201).json({
            success : true , 
            data : { 
                id : result.id ,
                name : result.name,
                email : result.email , 
                role : result.role ,
                phone : result.phone
            },
            error : null
        })
    }
    catch(e){
        return res.status(500).json({
            success : false , 
            error : "UNAUTHORIZED",
            data : null
        })
    }
})
app.post("/api/auth/login"  , async (req , res)=> { 
    const {data  , success} = signinSchema.safeParse(req.body);
    if(!success || !data){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }

    try { 
          const exisitingUser = await prisma.user.findUnique({
            where : { 
                email : data.email
            }
        })
        if(!exisitingUser){
            return res.status(401).json(error401_NVALID_CREDENTIALS) //maybe user not found
        }
        const comparePass = await bcrypt.compare(data.password , exisitingUser?.password)
        if(!comparePass){
            return res.status(401).json(error401_NVALID_CREDENTIALS)
        }
        const token = jwt.sign({
            userId : exisitingUser.id ,
            Role : exisitingUser.role
        } , JWT_SECRET!)
        return res.status(200).json({
            success : true , 
            data : { 
                token : token,
                user : { 
                    id : exisitingUser.id ,
                    name : exisitingUser.name,
                    email : exisitingUser.email , 
                    role : exisitingUser.role ,

                }
            },
            error : null
        })
    }
    catch(e){
        return res.status(500).json({
            success : false , 
            error : "UNAUTHORIZED",
            data : null
        })
    }
})
app.post("/api/hotels" , authMiddleware  , async (req , res)=> { 
    const {data  , success} = createHotelSchema.safeParse(req.body);
    if(req.role != "owner"){
        console.log("role :" + req.role)
        return res.status(403).json(error403_FORBIDDEN)
    }
    if(!success || !data){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    const existingHotel = await prisma.hotels.findFirst({
        where : {
            name : data.name
        }
    })
    if(existingHotel!= null){
        return res.status(400).json({
            success : false , 
            data : null , 
            error : "HOTEL_ALREADY_EXIST"
        })
    }
    try { 
        const hotel = await prisma.hotels.create({
            data : {
                owner_id : req.userId! , 
                name : data.name , 
                description : data.description , 
                city : data.city , 
                country : data.country ,
                amenities : data.amenities ,
                total_reviews : 0.0 ,
                rating : 0
            }
        })
        return res.status(201).json({
            success : true , 
            data : { 
                id : hotel.id , 
                ownerId : hotel.owner_id,
                name : hotel.name , 
                description : hotel.description,
                city : hotel.city ,
                country : hotel.country ,
                amenities : hotel.amenities,
                rating : hotel.rating,
                totalReviews : hotel.total_reviews
            } , 
            error : null
        })
    }
    catch(e){
        return res.status(400).json({
            success : false , 
            data : null , 
            error : "HOTEL_ALREADY_EXIST"
        })
    }
})
app.post("/api/hotels/:hotelId/rooms" , authMiddleware  , async (req , res)=> { 
    const {hotelId}  = req.params
    if(typeof(hotelId) != "string"){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    
    if(!hotelId){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    const {data  , success} = createRoomSchema.safeParse(req.body);
    if(req.role != "owner"){
        return res.status(403).json(error403_FORBIDDEN)
    }
    if(!success || !data){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    const exisitngRoom = await prisma.rooms.findUnique({
        where : {
            room_number : data.roomNumber
        }
    })
    const existingHotel = await prisma.hotels.findUnique(({
        where : {
            id : hotelId
        }
    }))
    if(existingHotel == null){
        return res.status(404).json(error404_HOTEL_NOT_FOUND)
    }
    if(existingHotel.owner_id != req.userId){
        return res.status(403).json(error403_FORBIDDEN)
    }
    if(exisitngRoom != null){
        return res.status(400).json(error400_ROOM_ALREADY_EXISTS)
    }
    

    try { 
        const room = await prisma.rooms.create({
            data : {
                hotel_id : hotelId! ,
                room_number : data.roomNumber , 
                room_type : data.roomType ,
                price_per_night : data.pricePerNight , 
                max_occupancy : data.maxOccupancy
            }
        })
        return res.status(201).json({
            success : true , 
            data : { 
                id : room.id , 
                hotelId :  room.hotel_id,
                roomNumber : room.room_number , 
                roomType : room.room_type,
                pricePerNight : room.price_per_night ,
                maxOccupancy : room.max_occupancy
            } , 
            error : null
        })
    }
    catch(e){
        return res.status(404).json(error404_HOTEL_NOT_FOUND)
    }
})

app.get("/api/hotels" , authMiddleware  , async (req , res)=> { 
    const {city , country , minPrice , maxPrice , minRating}  = req.query

    try { 


        // let dynamicQuery = '';
        // const queryParams = [];

        // if (req.body.status) {
        //     dynamicQuery += ` AND status = $${queryParams.length + 1}`;
        //     queryParams.push(req.body.status);
        // }

        // if (req.body.id) {
        //     dynamicQuery += ` AND user = $${queryParams.length + 1}`;
        //     queryParams.push(req.body.id);
        // }

 
      

      
        const hotels = await prisma.hotels.findMany({
       
        })

        

        // const filtedArray = hotels.filter(x => x.city == city , )
        return res.status(201).json({
            success : true , 
            data : { 
                hotels
            } , 
            error : null
        })
    }
    catch(e){
        return res.status(404).json(error404_HOTEL_NOT_FOUND)
    }
})
app.get("/api/hotels/:hotelId" , authMiddleware  , async (req , res)=> { 
    const {hotelId}  = req.params
    if(typeof(hotelId) != "string"){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    
    if(!hotelId){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }


    try { 
        const hotel = await prisma.hotels.findUnique({
            where : {
                id : hotelId
            } , 
            include : {
                rooms : true , 
            }
        })
        if(hotel ==null){
            return res.status(404).json(error404_HOTEL_NOT_FOUND)
        }
        return res.status(200).json({
            success : true , 
            data : { 
                id : hotel.id , 
                ownerId : hotel.owner_id,
                name : hotel.name,
                description : hotel.description , 
                city : hotel.city,
                country : hotel.country ,
                amenities : hotel.amenities ,
                rating : hotel.rating ,
                totalReviews : hotel.total_reviews ,
                rooms : hotel.rooms
            } , 
            error : null
        })
    }
    catch(e){
        return res.status(404).json(error404_HOTEL_NOT_FOUND)
    }
})
app.post("/api/bookings" , authMiddleware  , async (req , res)=> { 
    const {data  , success} = createBookingSchema.safeParse(req.body);
    if(req.role != "customer"){
        console.log("role :" + req.role)
        return res.status(403).json(error403_FORBIDDEN)
    }
    if(!success || !data){
        return res.status(400).json(error400_INVALID_SCHEMA)
    }
    const existingBooking = await prisma.bookings.findFirst({
        where : {
            room_id : data.roomId
        }
    })
    if(existingBooking!= null){
        return res.status(400).json({
            success : false , 
            data : null , 
            error : "BOOKING_ALREADY_EXIST"
        })
    }
    try { 
        const booking = await prisma.bookings.create({
            data : {
                hotel_id : data.roomId ,
                room_id : data.roomId ,
                user_id : req.userId! , 
                check_in_date : new Date(),
                check_out_date : new Date(),
                guests : data.guests ,
                total_price : 2000,
                status : "confirmed",
                cancelled_at : new Date()
            }
        })
        return res.status(201).json({
            success : true , 
            data : { 
                id : booking.id , 
                ownerId : req.userId,
                roomId : booking.room_id , 
                hotelId : booking.hotel_id,
                checkInDate : booking.check_in_date ,
                checkOutDate : booking.check_out_date ,
                guests : booking.guests,
                totalPrice : booking.total_price,
                status : booking.status , 
                bookingDate : booking.booking_date
            } , 
            error : null
        })
    }
    catch(e){
        return res.status(400).json({
            success : false , 
            data : null , 
            error : "HOTEL_ALREADY_EXIST"
        })
    }
})




app.listen(3000 , ()=> { 
    console.log("server is listeining to port 3000")
})