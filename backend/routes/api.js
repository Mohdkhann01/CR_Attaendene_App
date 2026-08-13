const router=require("express").Router();
const bcrypt=require("bcryptjs");
const Student=require("../models/Student"),Course=require("../models/Course"),Attendance=require("../models/Attendance"),User=require("../models/User");

router.get("/me",async(req,res)=>{const u=await User.findById(req.user.id).select("name email role");res.json(u)});
router.post("/change-password",async(req,res)=>{
 const {currentPassword,newPassword}=req.body;
 if(!newPassword||newPassword.length<8)return res.status(400).json({message:"New password must be at least 8 characters."});
 const u=await User.findById(req.user.id);
 if(!u||!(await bcrypt.compare(currentPassword||"",u.passwordHash)))return res.status(400).json({message:"Current password is incorrect."});
 u.passwordHash=await bcrypt.hash(newPassword,12);await u.save();res.json({message:"Password changed successfully."});
});

router.get("/students",async(req,res)=>res.json(await Student.find().sort({serialNo:1})));
router.post("/students",async(req,res)=>{
 try{
  const {serialNo,enrollmentNo,name,group}=req.body;
  if(!serialNo||!enrollmentNo||!name||!["A","B"].includes(group))return res.status(400).json({message:"Serial number, enrollment number, name and Group A/B are required."});
  res.status(201).json(await Student.create({serialNo:Number(serialNo),enrollmentNo,name,group}));
 }catch(e){res.status(400).json({message:e.code===11000?"Serial number or enrollment number already exists.":e.message})}
});
router.delete("/students/:id",async(req,res)=>{try{await Student.findByIdAndDelete(req.params.id);res.json({ok:true})}catch(e){res.status(400).json({message:e.message})}});

const multer=require("multer"),xlsx=require("xlsx");
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024}});
const norm=v=>String(v??"").trim().toLowerCase().replace(/[^a-z0-9]/g,"");
function rowsFromFile(file){
 const wb=xlsx.read(file.buffer,{type:"buffer"}), ws=wb.Sheets[wb.SheetNames[0]];
 return xlsx.utils.sheet_to_json(ws,{defval:""});
}
function mapRow(row){
 const keys=Object.keys(row),get=(names)=>{const k=keys.find(x=>names.includes(norm(x)));return k?row[k]:""};
 return {serialNo:get(["serialno","sno","srno","serialnumber"]),enrollmentNo:get(["enrollmentno","enrollmentnumber","enrolmentno","enrolmentnumber","enrollment","enrolment"]),name:get(["name","studentname","student"]),group:get(["group","section","labgroup"])};
}
router.post("/students/import",upload.single("file"),async(req,res)=>{
 try{
  if(!req.file)return res.status(400).json({message:"Please upload an Excel (.xlsx/.xls) or CSV file."});
  const mapped=rowsFromFile(req.file).map(mapRow),valid=[],errors=[],seenE=new Set(),seenS=new Set();
  mapped.forEach((r,i)=>{
   const line=i+2,serial=Number(r.serialNo),enrollment=String(r.enrollmentNo).trim(),name=String(r.name).trim(),group=String(r.group).trim().toUpperCase();
   if(!Number.isInteger(serial)||serial<1){errors.push(`Row ${line}: invalid Serial Number.`);return}
   if(!enrollment){errors.push(`Row ${line}: Enrollment Number is missing.`);return}
   if(!name){errors.push(`Row ${line}: Student Name is missing.`);return}
   if(!["A","B"].includes(group)){errors.push(`Row ${line}: Group must be A or B.`);return}
   if(seenE.has(enrollment)){errors.push(`Row ${line}: duplicate Enrollment Number ${enrollment}.`);return}
   if(seenS.has(serial)){errors.push(`Row ${line}: duplicate Serial Number ${serial}.`);return}
   seenE.add(enrollment);seenS.add(serial);valid.push({serialNo:serial,enrollmentNo:enrollment,name,group});
  });
  if(errors.length)return res.status(400).json({message:"Validation failed.",errors});
  const dbE=new Set((await Student.find({enrollmentNo:{$in:valid.map(x=>x.enrollmentNo)}}).select("enrollmentNo")).map(x=>x.enrollmentNo));
  const dbS=new Set((await Student.find({serialNo:{$in:valid.map(x=>x.serialNo)}}).select("serialNo")).map(x=>x.serialNo));
  const fresh=valid.filter(x=>!dbE.has(x.enrollmentNo)&&!dbS.has(x.serialNo));
  const skipped=valid.length-fresh.length;
  if(!fresh.length)return res.json({message:"No new students to import.",inserted:0,skipped});
  await Student.insertMany(fresh);
  res.json({message:`${fresh.length} students imported successfully.`,inserted:fresh.length,skipped});
 }catch(e){res.status(400).json({message:e.message})}
});
router.get("/students/template",async(req,res)=>{
 const rows=[["Serial Number","Enrollment Number","Student Name","Group"],[1,"ENROLLMENT001","Student Name","A"],[2,"ENROLLMENT002","Student Name","B"]];
 const wb=xlsx.utils.book_new(),ws=xlsx.utils.aoa_to_sheet(rows);xlsx.utils.book_append_sheet(wb,ws,"Students");
 const buf=xlsx.write(wb,{type:"buffer",bookType:"xlsx"});
 res.setHeader("Content-Disposition",'attachment; filename="student_template.xlsx"');
 res.type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(buf);
});

router.get("/courses",async(req,res)=>res.json(await Course.find().sort({type:1,name:1})));
router.post("/courses",async(req,res)=>{
 try{
  const {name,type,isOptional=false,selectedStudents=[]}=req.body;
  if(!name||!["theory","lab"].includes(type)) return res.status(400).json({message:"Subject name and valid type are required."});
  if(type === "lab" && isOptional) return res.status(400).json({message:"Lab subjects cannot be optional."});
  const selected = type === "theory" && isOptional ? selectedStudents : [];
  const validStudents = selected.length ? await Student.find({_id:{$in:selected}}).select("_id") : [];
  const ids = new Set(validStudents.map(x=>String(x._id)));
  const course = await Course.create({name,type,isOptional:type === "theory" && !!isOptional,selectedStudents:selected.filter(id=>ids.has(String(id)))});
  res.status(201).json(await course.populate("selectedStudents","serialNo enrollmentNo name group"));
 }catch(e){res.status(400).json({message:e.code===11000?"Course already exists":e.message})}
});
router.put("/courses/:id",async(req,res)=>{
 try{
  const course=await Course.findById(req.params.id); if(!course) return res.status(404).json({message:"Course not found."});
  const {name,type,isOptional,selectedStudents}=req.body;
  if(name!==undefined) course.name=String(name).trim();
  if(type!==undefined) course.type=type;
  if(!["theory","lab"].includes(course.type)) return res.status(400).json({message:"Invalid course type."});
  course.isOptional = course.type === "theory" ? !!isOptional : false;
  if(course.isOptional && Array.isArray(selectedStudents)){
    const valid=await Student.find({_id:{$in:selectedStudents}}).select("_id");
    const ids=new Set(valid.map(x=>String(x._id)));
    course.selectedStudents=selectedStudents.filter(id=>ids.has(String(id)));
  } else if(!course.isOptional){ course.selectedStudents=[]; }
  await course.save();
  res.json(await course.populate("selectedStudents","serialNo enrollmentNo name group"));
 }catch(e){res.status(400).json({message:e.code===11000?"Course already exists":e.message})}
});
router.get("/courses/:id/selected-students",async(req,res)=>{
 try{const c=await Course.findById(req.params.id).populate("selectedStudents","serialNo enrollmentNo name group");if(!c)return res.status(404).json({message:"Course not found."});res.json(c.selectedStudents||[])}catch(e){res.status(400).json({message:e.message})}
});
router.delete("/courses/:id",async(req,res)=>{try{await Course.findByIdAndDelete(req.params.id);res.json({ok:true})}catch(e){res.status(400).json({message:e.message})}});

router.get("/attendance",async(req,res)=>{
 const q={};if(req.query.date)q.date=req.query.date;if(req.query.group)q.group=req.query.group;
 res.json(await Attendance.find(q).populate("courseId").sort({date:-1}));
});
router.post("/attendance",async(req,res)=>{
 try{
  const {date,courseId,group,attendance}=req.body;
  const course=await Course.findById(courseId);if(!course)return res.status(400).json({message:"Course not found."});
  if(course.type==="theory" && group!==null)return res.status(400).json({message:"Theory attendance cannot have a group."});
  if(course.type==="lab" && !["A","B"].includes(group))return res.status(400).json({message:"Lab attendance requires Group A or B."});
  let allowed = attendance || [];
  if(course.isOptional){
    const selected = new Set((course.selectedStudents||[]).map(id=>String(id)));
    allowed = allowed.filter(x=>selected.has(String(x.studentId)));
  }
  const row=await Attendance.findOneAndUpdate({date,courseId,group},{date,courseId,group,attendance:allowed},{new:true,upsert:true,setDefaultsOnInsert:true}).populate("courseId");
  res.json(row);
 }catch(e){res.status(400).json({message:e.message})}
});
module.exports=router;