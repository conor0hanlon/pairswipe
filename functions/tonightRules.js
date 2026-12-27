// Launch destinations are curated per title. Never accept a URL supplied by a phone.
const apple = (slug, id) => "https://tv.apple.com/us/movie/" + slug + "/" + id + "?action=play";
const netflix = id => "https://www.netflix.com/watch/" + id;
const catalog = [
  ["coda", "CODA", "Apple TV", "Family drama · 2021", apple("coda", "umc.cmc.3eh9r5iz32ggdm4ccvw5igiir")],
  ["enola", "Enola Holmes", "Netflix", "Detective adventure · 2020", netflix("81277950")],
  ["greyhound", "Greyhound", "Apple TV", "Naval drama · 2020", apple("greyhound", "umc.cmc.o5z5ztufuu3uv8lx7m0jcega")],
  ["glass", "Glass Onion", "Netflix", "Murder mystery · 2022", netflix("81458416")],
  ["finch", "Finch", "Apple TV", "Science fiction · 2021", apple("finch", "umc.cmc.47dkj9f2ho3h8dwxixflz65q5")],
  ["enola2", "Enola Holmes 2", "Netflix", "Detective adventure · 2022", netflix("81406219")]
].map(([id, title, provider, detail, url]) => ({id, title, provider, detail, url}));

function reject(status, message) { throw Object.assign(new Error(message), {status}); }
function projectRoom(room, uid) {
  const host = room.host === uid;
  const seat = room.seats.indexOf(uid);
  if (!host && seat < 0) reject(403, "Join the room first.");
  const deck = catalog.filter(item => room.deck.includes(item.id));
  return {code:room.code, round:room.round, phase:room.phase, count:room.seats.length,
    done: seat >= 0 && room.submitted.includes(uid),
    deck: host ? [] : deck.map(({url, ...item}) => item),
    matches: room.phase === "reveal" ? deck.filter(t => room.matches.includes(t.id)) : [],
    hasMore: room.remaining.length > 0};
}
function apply(room, uid, action, body) {
  if (action === "join" && !room.seats.includes(uid)) {
    if (uid === room.host || room.seats.length === 2) reject(409,"This room already has its cast.");
    room.seats.push(uid);
  }
  if (action === "ballot") {
    if (!room.seats.includes(uid)) reject(403,"Join first.");
    if (body.round !== room.round) reject(409,"This ballot has expired.");
    if (!room.submitted.includes(uid)) {
      if (!Array.isArray(body.likes) || body.likes.length > room.deck.length ||
          !body.likes.every(id => room.deck.includes(id))) reject(400,"Invalid ballot.");
      room.ballots[uid] = [...new Set(body.likes)];
      room.submitted.push(uid);
      if (room.submitted.length === 2) {
        room.matches = room.deck.filter(id => room.seats.every(s => room.ballots[s].includes(id)));
        room.ballots = {}; room.phase = "reveal";
      }
    }
  }
  if (action === "next") {
    if (uid !== room.host || room.phase !== "reveal" || body.round !== room.round || !room.remaining.length) reject(409,"Another batch is unavailable.");
    room.deck = room.remaining.splice(0,3); room.round++;
    room.phase="voting"; room.submitted=[]; room.ballots={};room.matches=[];
  }
  return projectRoom(room,uid);
}
module.exports = {catalog, projectRoom, apply, reject};
