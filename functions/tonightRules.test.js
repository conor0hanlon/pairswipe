const test=require("node:test");
const assert=require("node:assert/strict");
const {apply,catalog}=require("./tonightRules");
test("two anonymous seats, sealed independent ballots, joint reveal, next batch",()=>{
 const room={host:"tv",code:"ABC",seats:[],deck:["coda","enola","finch"],remaining:["glass"],phase:"voting",round:1,submitted:[],ballots:{},matches:[]};
 const submit=(uid,likes,round=1)=>apply(room,uid,"ballot",{round,likes});
 apply(room,"a","join",{});apply(room,"b","join",{});
 assert.throws(()=>apply(room,"c","join",{}));assert.throws(()=>submit("tv",[]));
 submit("a",["coda","finch"]);
 const waiting=apply(room,"b","status",{});assert.deepEqual(waiting.matches,[]);assert.equal(waiting.ballots,undefined);assert.equal(waiting.submitted,undefined);
 submit("a",["enola"]);const reveal=submit("b",["coda","enola"]);
 assert.deepEqual(reveal.matches.map(x=>x.id),["coda"]);assert.deepEqual(room.ballots,{});
 assert.throws(()=>apply(room,"a","next",{round:1}));apply(room,"tv","next",{round:1});
 assert.throws(()=>submit("a",[],1));submit("a",[],2);const none=submit("b",["glass"],2);assert.equal(none.phase,"reveal");assert.deepEqual(none.matches,[]);
});
test("playback links target a specific title at the selected service",()=>{
 for(const item of catalog){const u=new URL(item.url);assert.equal(u.protocol,"https:");if(item.provider==="Netflix"){assert.match(u.pathname,/^\/watch\/\d+$/);}else{assert.equal(u.hostname,"tv.apple.com");assert.equal(u.searchParams.get("action"),"play");}}
});
