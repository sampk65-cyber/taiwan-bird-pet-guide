'use strict';
const admin=require('firebase-admin');

// One shared total. Never accept a count, account identifier or path from the client.
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='POST')return res.status(405).end();
 const h=req.headers;
 if(h['sec-fetch-site'] && h['sec-fetch-site']!=='same-origin')return res.status(403).end();
 if(h.origin && h.origin!=='https://'+h.host)return res.status(403).end();
 if(!/^application\/json\b/i.test(h['content-type']||'') ||
    !['view','login'].includes(req.body?.event))return res.status(400).end();
 try{
  if(!admin.apps.length){
   const c=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
   if(c.project_id!=='lanyhbirds')throw Error('project');
   admin.initializeApp({credential:admin.credential.cert(c)});
  }
  const counter=admin.firestore().collection('memberPrivate').doc('traffic_total');
  if(process.env.VERCEL_ENV==='production'){
   await counter.set({total:admin.firestore.FieldValue.increment(1)},{merge:true});
  }
  const total=(await counter.get()).data()?.total??0;
  return res.json({total});
 }catch{
  return res.status(503).end();
 }
};
