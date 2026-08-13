const mongoose=require("mongoose");
const s=new mongoose.Schema({
 date:{type:String,required:true},courseId:{type:mongoose.Schema.Types.ObjectId,ref:"Course",required:true},
 group:{type:String,enum:["A","B",null],default:null},
 attendance:[{studentId:{type:mongoose.Schema.Types.ObjectId,ref:"Student",required:true},status:{type:String,enum:["present","absent"],required:true}}]
},{timestamps:true});
s.index({date:1,courseId:1,group:1},{unique:true}); module.exports=mongoose.model("Attendance",s);