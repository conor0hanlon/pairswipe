const { randomBytes } = require("node:crypto");
const { onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

const {catalog, projectRoom, apply, reject} = require("./tonightRules");
exports.endpoint = onRequest({region:"us-central1",maxInstances:5}, async (req,res) => {
  res.set("Cache-Control","no-store");
  try {
    if (req.method !== "POST") reject(405,"Use POST.");
    const token = (req.get("Authorization") || "").replace(/^Bearer /,"");
    let uid;
    try { uid=(await admin.auth().verifyIdToken(token)).uid; } catch { reject(401,"Sign in again."); }
    const body=req.body || {}, action=body.action;
    const rooms=admin.firestore().collection("tonightSessions");
    if(action==="resolve"){
      const title = catalog.find(t =>
        (t.title === body.title || (t.id === "glass" && body.title === "Glass Onion: A Knives Out Mystery")) &&
        body.subtitle === "Movie • " + t.detail.slice(-4)
      );
      return res.json({title:title || null});
    }
    if(action==="create"){
      const code=randomBytes(5).toString("hex").toUpperCase();
      const eligible=catalog.filter(t=>Array.isArray(body.providers)&&body.providers.includes(t.provider));
      if(!eligible.length)reject(400,"Select at least one subscription.");
      const ids=eligible.map(t=>t.id);
      const room={code,host:uid,seats:[],round:1,phase:"voting",deck:ids.splice(0,3),remaining:ids,submitted:[],ballots:{},matches:[],expiresAt:new Date(Date.now()+90*60000)};
      await rooms.doc(code).create(room);
      return res.json(projectRoom(room,uid));
    }
    if(!/^[A-F0-9]{10}$/.test(body.code)||!["join","status","ballot","next","end"].includes(action))reject(400,"Check the room code.");
    const result=await admin.firestore().runTransaction(async tx=>{
      const ref=rooms.doc(body.code), snap=await tx.get(ref),room=snap.data();
      if(!room||room.expiresAt.toMillis()<=Date.now())reject(410,"Room ended. Start a new one on the TV.");
      if(action==="end"){if(uid!==room.host)reject(403,"Host only.");tx.delete(ref);return {};}
      const result=apply(room,uid,action,body);
      if(action!=="status")tx.set(ref,room);
      return result;
    });
    res.json(result);
  }catch(error){res.status(error.status||500).json({error:error.status?error.message:"Connection failed. Try again."});}
});
