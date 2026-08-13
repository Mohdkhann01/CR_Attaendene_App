const jwt=require("jsonwebtoken");
module.exports=(req,res,next)=>{
 const h=req.headers.authorization||"",t=h.startsWith("Bearer ")?h.slice(7):"";
 if(!t)return res.status(401).json({message:"Login required"});
 try{req.user=jwt.verify(t,process.env.JWT_SECRET);next()}catch(e){return res.status(401).json({message:"Session expired. Please login again."})}
};