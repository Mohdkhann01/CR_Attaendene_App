const mongoose=require("mongoose");
module.exports=mongoose.model("User",new mongoose.Schema({
 name:{type:String,required:true,trim:true},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true},
 passwordHash:{type:String,required:true},
 role:{type:String,enum:["cr"],default:"cr"},
 resetCodeHash:{type:String,default:null},
 resetCodeExpires:{type:Date,default:null},
 resetUsed:{type:Boolean,default:false}
},{timestamps:true}));