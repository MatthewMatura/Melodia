// Mojo Studios: one-time cleanup of the old student-profile data. Runs first.

// Student profiles were removed (single user for now). One-time cleanup of the data they left
// behind: the registry keys and every per-profile copy stored under __p<id>__.
(function(){ try{
  var LS=window.localStorage; if(!LS||LS.getItem('melProfiles')===null&&LS.getItem('melProfileActive')===null) return;
  var kill=['melProfiles','melProfileActive'];
  for(var i=0;i<LS.length;i++){ var k=LS.key(i); if(k&&k.indexOf('__p')===0) kill.push(k); }
  kill.forEach(function(k){ LS.removeItem(k); });
}catch(e){} })();
