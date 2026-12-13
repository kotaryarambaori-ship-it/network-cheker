import express from "express";
import cors from "cors";
import pg from "pg";

const app=express();
const PORT=process.env.PORT || 10000;
const pool=process.env.DATABASE_URL ? new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==="true"?{rejectUnauthorized:false}:undefined}) : null;
app.use(cors());
app.use(express.json({limit:"100kb"}));

app.get("/",(_req,res)=>res.json({service:"Network Checker API",ok:true,docs:"/api/health"}));
app.get("/api/health",async(_req,res)=>{
  let database="not_configured";
  if(pool){try{await pool.query("SELECT 1");database="connected";}catch{database="error";}}
  res.status(database==="error"?503:200).json({ok:database!=="error",service:"Network Checker API",database});
});
app.get("/api/ping",(_req,res)=>res.json({ok:true,time:Date.now()}));
app.get("/api/speed/download",(req,res)=>{
  const bytes=Math.min(Math.max(Number(req.query.bytes)||1048576,1024),5*1024*1024);
  res.set({"Content-Type":"application/octet-stream","Content-Length":String(bytes),"Cache-Control":"no-store"});
  const chunk=Buffer.alloc(64*1024,0);
  let left=bytes;
  function send(){while(left>0){const part=chunk.subarray(0,Math.min(left,chunk.length));left-=part.length;if(!res.write(part)){res.once("drain",send);return;}}res.end();}
  send();
});
app.post("/api/speed/upload",express.raw({type:"application/octet-stream",limit:"5mb"}),(req,res)=>res.json({ok:true,receivedBytes:req.body?.length||0}));
app.post("/api/tests",async(req,res)=>{
  const {carrier,network,ping,download,upload,signal}=req.body||{};
  if(![ping,download,upload].every(v=>Number.isFinite(Number(v)))) return res.status(400).json({ok:false,error:"Invalid test metrics"});
  if(!pool) return res.status(202).json({ok:true,saved:false,message:"DATABASE_URL is not configured"});
  try{await pool.query("INSERT INTO network_tests(carrier,network_type,ping_ms,download_mbps,upload_mbps,signal_dbm) VALUES($1,$2,$3,$4,$5,$6)",[String(carrier||"").slice(0,100),String(network||"").slice(0,40),Number(ping),Number(download),Number(upload),Number.isFinite(Number(signal))?Number(signal):null]);res.status(201).json({ok:true,saved:true});}
  catch(e){console.error(e);res.status(500).json({ok:false,error:"Could not save test"});}
});
app.get("/api/tests",async(_req,res)=>{
  if(!pool)return res.json({ok:true,tests:[],database:"not_configured"});
  try{const q=await pool.query("SELECT id,carrier,network_type,ping_ms,download_mbps,upload_mbps,signal_dbm,created_at FROM network_tests ORDER BY created_at DESC LIMIT 50");res.json({ok:true,tests:q.rows});}
  catch(e){console.error(e);res.status(500).json({ok:false,error:"Could not load history"});}
});
async function start(){
  if(pool){
    try {
      await pool.query(`CREATE TABLE IF NOT EXISTS network_tests (
        id BIGSERIAL PRIMARY KEY,
        carrier TEXT,
        network_type TEXT,
        ping_ms NUMERIC,
        download_mbps NUMERIC,
        upload_mbps NUMERIC,
        signal_dbm NUMERIC,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
      await pool.query("CREATE INDEX IF NOT EXISTS network_tests_created_at_idx ON network_tests(created_at DESC)");
      console.log("PostgreSQL table is ready");
    } catch(e) { console.error("Database initialization failed:",e.message); }
  }
  app.listen(PORT,()=>console.log(`Network Checker API listening on ${PORT}`));
}
start();
