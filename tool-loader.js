var TOOL_FILES={};
/* one tool (or the Labs kit) as text, downloaded the first time it is needed; a failed download is tried again next time */
function toolFile(f){return TOOL_FILES[f]||(TOOL_FILES[f]=fetch("https://eclecticenigma.github.io/class-site-public/embed-tools/"+f).then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).catch(function(e){delete TOOL_FILES[f];throw e}))}
function toolHTML(k){return toolFile(k+".html").then(function(h){return h.indexOf("<!--mmKit-->")<0&&h.indexOf("<!--mmArt-->")<0?h:toolFile("kit.js").then(function(t){
var art=t.slice(t.indexOf("/*ART*/"),t.indexOf("/*/ART*/")),tag=function(x){return "<script>"+x+"<\/script>"};
return h.replace("<!--mmKit-->",function(){return tag(t)}).replace("<!--mmArt-->",function(){return tag(art)})})}).then(function(h){return h.replace("<!--mmLooks-->",function(){return MM_LOOKS_TAG})})
.catch(function(){return '<!DOCTYPE html><html><body style="background:#12143D;color:#fff;font:600 20px Lexend,Arial,sans-serif;padding:40px">This did not load. Check your internet, close this and open it again.</body></html>'})}
