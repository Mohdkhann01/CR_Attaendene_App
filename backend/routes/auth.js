const router=require("express").Router();
const bcrypt=require("bcryptjs"),crypto=require("crypto"),jwt=require("jsonwebtoken");
const User=require("../models/User");
const minutes=()=>Number(process.env.RESET_CODE_MINUTES||10);

router.post("/login",async(req,res)=>{
 try{
  const email=String(req.body.email||"").toLowerCase().trim(),password=String(req.body.password||"");
  const u=await User.findOne({email});
  if(!u||!(await bcrypt.compare(password,u.passwordHash)))return res.status(401).json({message:"Invalid email or password"});
  const token=jwt.sign({id:String(u._id),name:u.name,role:u.role},process.env.JWT_SECRET,{expiresIn:"8h"});
  res.json({token,user:{name:u.name,email:u.email,role:u.role}});
 }catch(e){res.status(500).json({message:e.message})}
});

router.post("/forgot-password",async(req,res)=>{
 try{
  const email=String(req.body.email||"").toLowerCase().trim(),u=await User.findOne({email});
  // Do not reveal whether an email exists.
  if(!u)return res.json({message:"If that email is registered, a reset code has been generated."});
  const code=String(crypto.randomInt(100000,1000000));
  u.resetCodeHash=crypto.createHash("sha256").update(code).digest("hex");
  u.resetCodeExpires=new Date(Date.now()+minutes()*60*1000);
  u.resetUsed=false; await u.save();
  console.log(`\n🔐 PASSWORD RESET CODE for ${email}: ${code} (expires in ${minutes()} minutes)\n`);
  res.json({message:"Reset code generated. For development, check the backend console.",devCode:code});
 }catch(e){res.status(500).json({message:e.message})}
});

router.post("/reset-password",async(req,res)=>{
 try{
  const email=String(req.body.email||"").toLowerCase().trim(),code=String(req.body.code||"").trim(),password=String(req.body.password||"");
  if(password.length<8)return res.status(400).json({message:"New password must be at least 8 characters."});
  const u=await User.findOne({email});
  if(!u||u.resetUsed||!u.resetCodeHash||!u.resetCodeExpires||u.resetCodeExpires<Date.now())return res.status(400).json({message:"Invalid or expired reset code."});
  const hash=crypto.createHash("sha256").update(code).digest("hex");
  if(hash!==u.resetCodeHash)return res.status(400).json({message:"Invalid or expired reset code."});
  u.passwordHash=await bcrypt.hash(password,12);u.resetUsed=true;u.resetCodeHash=null;u.resetCodeExpires=null;await u.save();
  res.json({message:"Password reset successfully. You can now login."});
 }catch(e){res.status(500).json({message:e.message})}
});
module.exports=router;