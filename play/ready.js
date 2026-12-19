const allowed=new Set(["https://huedle.xyz","https://screw.games","https://paintswirlgame.xyz"]);
function reply(e){if(e.source!==parent||!allowed.has(e.origin)||e.data!=='check-game')return;
if(document.querySelector('#studio button'))parent.postMessage('game-ready',e.origin)}
addEventListener('message',reply)