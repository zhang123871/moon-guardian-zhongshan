const fs=require('fs');
const dir=process.argv[2]||'.';
const prepFile=dir+'/月光战士课本打怪升级乐园.html';
const localFile='D:/WORK BUDDY/2026-09-28-21-10-08/moon-guardian/frontend/index.html';
let prep=fs.readFileSync(prepFile,'utf8');
const local=fs.readFileSync(localFile,'utf8');
function inner(s,tagOpenRegex,tagClose){
  const m=s.match(tagOpenRegex);
  if(!m) throw new Error('未找到开标签 '+tagOpenRegex);
  const start=m.index+m[0].length;
  const end=s.indexOf(tagClose,start);
  if(end<0) throw new Error('未找到闭标签 '+tagClose);
  return {before:s.slice(0,start),body:s.slice(start,end),after:s.slice(end)};
}
// 本轮只改了 JS（章节数据+说明文字在 JS 里），仅替换主脚本
const sc=inner(prep,/<script data-page-node-id="LtOMGTMW7Jep6RrvSPqUfH"[^>]*>/,'<\/script>');
const lsc=inner(local,/<script>/,'<\/script>');
prep=sc.before+lsc.body+sc.after;
let fail=0;
for(const k of ['yw1-2024new 校准','我上学了（我是中国人','热爱中国共产党','2024新版','2025新版','arOpen','arGameA','arGameB','arGameC','arGameD','PY_LETTER','mgStart','ttsRuns','5r8DTN6lveYoisIef80q2T','已按你家孩子的 2024 新版课本逐章校准']){
  if(!prep.includes(k)){ console.log('✗ 缺少 '+k); fail++; }
}
console.log('平台标记数量:',(prep.match(/data-page-node-id="[A-Za-z0-9]+"/g)||[]).length);
const js=prep.match(/<script data-page-node-id="LtOMGTMW7Jep6RrvSPqUfH"[^>]*>([\s\S]*?)<\/script>/);
if(js) fs.writeFileSync(dir+'/_check.js',js[1]);
fs.writeFileSync(prepFile,prep);
console.log(fail===0?'--- 移植完成 ---':'--- 失败 '+fail+' ---');
process.exit(fail?1:0);
