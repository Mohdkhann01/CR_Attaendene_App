const mongoose=require("mongoose");
const s=new mongoose.Schema({
 serialNo:{type:Number,required:true},
 enrollmentNo:{type:String,required:true,trim:true},
 name:{type:String,required:true,trim:true},
 group:{type:String,enum:["A","B"],required:true}
},{timestamps:true});
s.index({enrollmentNo:1},{unique:true});
s.index({serialNo:1},{unique:true});
module.exports=mongoose.model("Student",s);