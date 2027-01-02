import webpush from "npm:web-push@3.6.7";
import {createClient} from "npm:@supabase/supabase-js@2.49.4";
function babyPhrases(){return ["妈妈，我今天也好爱你呀！💕","妈妈今天也好漂亮呀！","想要妈妈一个大大的抱抱！","妈妈辛苦啦，记得好好休息哦！","妈妈笑起来最好看啦！","妈妈，你是我最温暖的小太阳！☀️","妈妈的怀抱有世界上最好闻的味道。","妈妈，送你一个甜甜的笑！","妈妈，今天也要好好吃饭哦！","妈妈，我想牵着你的手！","妈妈，陪我看看小云朵吧！","妈妈，你是我的最爱之一！","爸爸，你是我的超级英雄！","爸爸，快来亲亲我的小脸蛋！","爸爸工作辛苦啦，回来陪我玩呀！","爸爸，你今天有没有想我呀？","爸爸的肩膀是我的专属观景台！","爸爸，今天给我讲个故事吧！","爸爸，我今天也好爱你呀！💕","爸爸，今天带我去散步吧！","爸爸，送你一个甜甜的笑！","爸爸，记得好好吃饭哦！","爸爸，我想牵着你的手！","爸爸，今天也要开心鸭！","外公，我今天也好爱你呀！💕","外公，带我出去看看小云朵吧！","外公的抱抱好温暖呀！","外公，今天也要开开心心鸭！","外公，快来看看我的小脚丫！","外公，给我讲个故事吧！","外公，辛苦啦，记得休息哦！","外公，我想和你一起散步！","外公，送你一个甜甜的笑！","外公，你今天有没有想我呀？","外公，等我长大陪你去旅行！","外公，我的小手想牵你的大手！","爸爸妈妈，今天也要开开心心鸭！","今天带我出去玩好不好呀？","嘿嘿，我是不是世界上最可爱的宝宝？","今天也在努力长大哦！🌱","我最喜欢爸爸妈妈的怀抱啦！","今天想喝奶奶，也想要抱抱！","我的小脚丫是不是很可爱？","我虽然还不会说话，但我超爱你们！","今天也是被爱包围的一天呢！","等我长大了，带爸爸妈妈去旅行！","我负责可爱，你们负责开心！","爸爸妈妈，不要忘记好好吃饭哦！","想和你们一起去看蓝天白云！☁️","今天可以多抱我一会儿吗？","我的小手手想牵着你们的大手手。","我正在偷偷学习怎么叫爸爸妈妈呢！","今天也要收集好多好多快乐！","奶奶喝饱饱，觉觉睡好好！","爸爸妈妈，你们也要照顾好自己呀！","猜猜我今天又学会了什么？","我想看看外面的大世界！🌍","今天我们一起晒晒太阳吧！","我的小肚肚里装满了幸福！","雲舒给你们送来一朵小云彩！☁️","遇到不开心的事情，就来看看我呀！","今天也奖励爸爸妈妈一个甜甜的笑！","我长大一点点，你们就开心一点点！","我们一家人在一起，就是最好的时光。","爸爸妈妈，你们是我的整个世界。","今天有没有给我拍可爱的照片呀？","不许偷偷亲我，要光明正大地亲！","本宝宝宣布，今天是抱抱日！","我是爸爸妈妈的小小幸运星！⭐","我会慢慢长大，你们也要慢慢享受生活哦。","今天的烦恼，就交给小云朵带走吧！","谢谢爸爸妈妈陪我认识这个世界。","能成为你们的宝宝，我好幸福呀！❤️","妈妈，今天的小目标是给你一个大大的笑容！","妈妈，等我学会走路就来找你啦！","妈妈，我的小手已经准备好抱抱你了！","妈妈，别忘了给自己一点休息时间呀！","妈妈，今天想听你唱歌！","妈妈，和你一起发呆也是快乐的事。","爸爸，我今天又长大了一点点！","爸爸，猜猜我在想什么呀？","爸爸，我的小手想抓住你的手指！","爸爸，忙完了就来和我说说话吧！","爸爸，今天我们一起做个鬼脸吧！","爸爸，等我长大了也给你讲故事！","外公，我想听你说以前的故事！","外公，今天陪我看看窗外吧！","外公，我的小笑脸送给你！","外公，我们今天一起做个快乐的小宝宝吧！","外公，等我长大就能牵着你走啦！","外公，今天也要记得喝水休息哦！","我的小脑袋每天都在发现新东西！","今天又是值得收藏的一天呀！","我想看看窗外的小鸟！","我的小脚趾正在开会呢！","咿咿呀呀也是一种聊天方式哦！","猜猜我的小手里藏着什么？是快乐呀！","今天的抱抱额度还没有用完呢！","我正在练习我的独家笑容！","家里有你们，哪里都是好地方。","今天也要一起发现一件有趣的小事！","我想把今天的快乐装进小口袋。","小云朵正在努力长大，请多多关照！","今天不着急，慢慢来就很好。","我最喜欢听家里熟悉的声音。","小小的我也有大大的好奇心！","一起看看书里的颜色好不好？","今天的我比昨天多认识一点世界！","我的快乐配方是陪伴加抱抱！","嘿嘿，今天的小可爱已经上线啦！","我想收藏你们每一个笑容。","窗外的世界好大，家里的爱也好大！","今天也给自己和家人一个大大的赞！","我在认真研究自己的小手呢！","每一天都是我们一起写的新故事。","今天也想听听你们的声音！","我的小梦想是和大家一起快乐长大。","笑一笑，给今天加一点甜！","本宝宝正在进行可爱升级！","今天的幸福是简单的小事情。","我喜欢我们一家人的慢时光。"]}
function messageRole(name){const n=String(name||'').trim().toLowerCase();if(/外公|姥爷|grandpa|grandfather/.test(n))return '外公';if(/爸爸|爸|父亲|dad|father|papa/.test(n))return '爸爸';if(/妈妈|妈|母亲|mom|mum|mother|mama/.test(n))return '妈妈';return ''}
function specialGreeting(p){const y=+p.year,m=+p.month,d=+p.day;if(m===7&&d===14&&y>=2027)return '今天我 '+(y-2026)+' 岁啦！谢谢爸爸妈妈和外公！🎂';if(y===2027&&m===1&&d===14)return '今天我半岁啦！🎂';if(m===1&&d===1)return '新年快乐！我们一家人又开启新的一年啦！🎉';if(m===12&&d===25)return '圣诞快乐！想和你们一起看闪闪的灯！🎄';if(m===12&&d===24)return '平安夜快乐，给家人一个大大的抱抱！';try{const lunar=new Intl.DateTimeFormat('en-u-ca-chinese',{timeZone:'Europe/Berlin',month:'numeric',day:'numeric'}).formatToParts(new Date(Date.UTC(y,m-1,d,12)));if(lunar.find(x=>x.type==='month')?.value==='1'&&lunar.find(x=>x.type==='day')?.value==='1')return '新年好呀！祝爸爸妈妈和外公春节快乐！🧧'}catch{}return ''}
function babyMessageFor(d,now=Date.now(),role=''){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const slot=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/86400000)*12+Math.floor(+p.hour/2);
 const special=specialGreeting(p);if(special&&[8,14,20].includes(+p.hour-+p.hour%2))return {text:special,kind:'normal'};
 if(d.lastMilk&&now-d.lastMilk>=0&&now-d.lastMilk<20*60000)return {text:'奶奶喝饱啦！好满足呀！💕',kind:'normal'};
 if(d.lastWake&&now-d.lastWake.e>=0&&now-d.lastWake.e<20*60000)return {text:'本宝宝睡醒啦，快来陪我玩！',kind:'normal'};
 const weather=weatherGreeting(now);if(weather&&slot%3===0)return {text:weather,kind:'normal'};
 if(+p.hour>=6&&+p.hour<8&&slot%2===1)return {text:'早安呀，我最爱的家人们！☀️',kind:'normal'};
 if(+p.hour>=20&&+p.hour<24&&slot%2===1)return {text:'今天也很幸福，晚安啦！',kind:'normal'};
 // Deterministic shuffled blocks, with no repeat at the boundary.
 const phrases=babyPhrases().filter(x=>{const roles=['爸爸','妈妈','外公'].filter(r=>x.includes(r));return roles.length!==1||roles[0]===role}),n=phrases.length;
 function permutation(block){let seed=(block^0x9e3779b9)>>>0;const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const block=Math.floor(slot/n),index=((slot%n)+n)%n,a=permutation(block),prev=permutation(block-1);
 if(a[0]===prev[n-1])[a[0],a[1]]=[a[1],a[0]];
 return {text:phrases[a[index]],kind:'normal'};
}

function routineData(all){
 const now=Date.now(),days=7,first=new Date();first.setDate(first.getDate()-days);first.setHours(0,0,0,0);
 const start=+first, today=dayKey(new Date());
 const milk=all.filter(r=>r.kind==='milk'&&+new Date(r.started_at)<=now).map(r=>+new Date(r.started_at)).sort((a,b)=>a-b);
 const sleeps=all.filter(r=>r.kind==='sleep'&&r.ended_at).map(r=>({s:+new Date(r.started_at),e:+new Date(r.ended_at)})).filter(r=>r.e>r.s&&r.e<=now).sort((a,b)=>a.s-b.s);
 const intervals=[];for(let i=1;i<milk.length;i++)if(milk[i]>=start&&milk[i]-milk[i-1]>0)intervals.push({s:milk[i-1],e:milk[i],d:milk[i]-milk[i-1]});
 const excluded=new Set();
 const sleepLengths=sleeps.filter(r=>r.s>=start&&r.e-r.s<3*3600000).map(r=>r.e-r.s);const wakes=[];for(let i=1;i<sleeps.length;i++)if(sleeps[i].s>=start&&sleeps[i].s-sleeps[i-1].e>0&&sleeps[i].s-sleeps[i-1].e<=12*3600000)wakes.push(sleeps[i].s-sleeps[i-1].e);
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const nights=new Map();for(const r of sleeps){if(r.s<start||r.e-r.s<3*3600000)continue;const d=new Date(r.s),h=d.getHours()+d.getMinutes()/60;if(h<17&&h>=5)continue;const night=new Date(d);if(h<5)night.setDate(night.getDate()-1);const k=dayKey(night);if(k>=today)continue;const prev=nights.get(k);if(!prev||r.s<prev.s)nights.set(k,{s:r.s,e:r.e,m:h<5?h+24:h});}
 for(const n of nights.values()){const candidates=intervals.filter(g=>g.s<n.e&&g.e>n.s);if(candidates.length)excluded.add(candidates.reduce((a,b)=>a.d>=b.d?a:b));}
 // If sleep data are missing, exclude the longest overnight interval per night only.
 const fallback=new Map();for(const g of intervals){const d=new Date(g.s);const night=new Date(d);if(d.getHours()<5)night.setDate(night.getDate()-1);const k=dayKey(night);night.setHours(17,0,0,0);const end=new Date(night);end.setDate(end.getDate()+1);end.setHours(5,0,0,0);if(!nights.has(k)&&g.s<+end&&g.e>+night&&g.d>=3*3600000){const prev=fallback.get(k);if(!prev||g.d>prev.d)fallback.set(k,g)}}
 for(const g of fallback.values())excluded.add(g);
 const gaps=intervals.filter(g=>!excluded.has(g)&&g.d<=12*3600000&&!intakeEvents(all,now).some(e=>e.kind==='food'&&e.q>0&&e.t>=g.s-30*60000&&e.t<g.e)).map(g=>g.d);
 const bed=[...nights.values()].map(x=>x.m),nightDur=[...nights.values()].map(x=>x.e-x.s);const clock=h=>{const m=((Math.round(h*60)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
 const observed=[];for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=dayKey(d),[a,b]=bounds(k);const t=total(k);if(all.some(r=>r.kind==='milk'&&+new Date(r.started_at)>=a&&+new Date(r.started_at)<b)||t.s>0)observed.push(t)}
 const metric=(label,value,n)=>'<div class="card"><small>'+label+'</small><div class="metric">'+value+'</div><small>'+n+'</small></div>';
 const lastMilk=milk.at(-1),activeSleep=all.find(r=>r.kind==='sleep'&&!r.ended_at),lastWake=sleeps.filter(r=>r.e<=now).sort((a,b)=>b.e-a.e)[0];
 const estimate=(base,arr)=>{if(!base||arr.length<1)return '数据不足';const t=base+avg(arr);return new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})+(t<now?'（已超过估计时间）':'')};
 const foodTimes=intakeEvents(all,now).filter(r=>r.kind==='food'&&r.q>0).map(r=>r.t);const cleanIntervals=intervals.filter(g=>!excluded.has(g)&&g.d<=12*3600000&&!foodTimes.some(t=>t>=g.s-30*60000&&t<g.e));const feedForecast=adaptiveInterval(all,lastMilk,cleanIntervals,'milk',now);const intake=intakeModel(all,feedForecast[0],now);
 const wakeSamples=[];for(let i=1;i<sleeps.length;i++){const d=sleeps[i].s-sleeps[i-1].e;if(sleeps[i].s>=start&&d>0&&d<=12*3600000)wakeSamples.push({s:sleeps[i-1].e,d})}
 const wakeForecast=adaptiveInterval(all,lastWake?.e,wakeSamples,'sleep',now);
 const napForecast=contextualInterval(sleeps.filter(r=>r.s>=start&&r.e-r.s<3*3600000).map(r=>({s:r.s,d:r.e-r.s})),activeSleep?+new Date(activeSleep.started_at):0,now);
 return {gaps,wakes,sleepLengths,bed,nightDur,observed,avg,clock,estimate,lastMilk,activeSleep,lastWake,feedForecast,wakeForecast,napForecast,intake,excluded:excluded.size};
}

function dayKey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function bounds(d){const a=new Date(d+'T00:00:00'),b=new Date(a);b.setDate(b.getDate()+1);return [+a,+b]}
function total(_d){return {m:0,s:0,n:0}}
let weather=null;
function weatherGreeting(){if(!weather)return '';const c=weather.weather_code;if([71,73,75,77,85,86].includes(c))return '外面有雪花呀，想和你们一起看看！❄️';if(c>=51&&c<=67||c>=80&&c<=82)return '外面现在下雨啦，我们在家一起玩吧！☔';if(weather.is_day&&c<=1)return '现在阳光好好，带我出去玩吧！☀️';if(weather.is_day&&c===2)return '天空有小云朵，像不像我呀？☁️';return ''}
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const check=async(p:any)=>{const r=await p;if(r.error)throw r.error;return r.data};
Deno.serve(async(req)=>{
 if(req.headers.get('x-cron-secret')!==Deno.env.get('PUSH_CRON_SECRET')||!Deno.env.get('PUSH_CRON_SECRET'))return new Response('Unauthorized',{status:401});
 try{
 webpush.setVapidDetails('mailto:'+Deno.env.get('PUSH_CONTACT_EMAIL'),Deno.env.get('VAPID_PUBLIC_KEY')!,Deno.env.get('VAPID_PRIVATE_KEY')!);
 const now=Date.now(),parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));
 const day=parts.year+'-'+parts.month+'-'+parts.day,h=+parts.hour,slot=day+'-'+Math.floor(h/2);
 try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.405&current=weather_code,is_day&timezone=Europe%2FBerlin',{signal:AbortSignal.timeout(3000)});if(r.ok)weather=(await r.json()).current}catch{}
 const devices=await check(db.from('push_devices').select('*').limit(100));
 const cache=new Map();
 for(const dev of devices){
 const member=await check(db.from('family_members').select('*').eq('user_id',dev.user_id).maybeSingle());if(!member)continue;
 const p=dev.prefs||{};if(p.quiet&&(h>=23||h<7))continue;
 let rows=cache.get(member.family_id);if(!rows){rows=await check(db.from('entries').select('*').eq('family_id',member.family_id).eq('deleted',false).or('started_at.gte.'+new Date(now-9*86400000).toISOString()+',started_at.is.null').limit(2000));cache.set(member.family_id,rows)}
 const d=routineData(rows),delay=(Number(p.delay)||30)*60000;
 const events=[];
 const add=(key,title,body)=>events.push({key,title,body});
 if(p.message){const m=babyMessageFor(d,now,messageRole(member.display_name));add('msg:'+slot,'☁️ 雲舒☁️ 的悄悄话',m.text)}
 const due=(base,arr)=>base&&arr.length&&now-base-d.avg(arr)>=delay;
 if(p.milk&&d.intake.due!==null&&now-d.intake.due>=30*60000)add('milk:'+d.intake.last?.t,'🍼 到预计进食时间啦！','仅供作息参考。');
 if(p.sleep&&!d.activeSleep&&due(d.lastWake?.e,d.wakeForecast))add('sleep:'+d.lastWake.e,'🌙 我要睡睡！！','已超过预计睡觉时间，仅供参考。');
 if(p.vitamin&&h>=18&&!rows.some(r=>r.kind==='vitamin'&&new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(r.started_at))===day))add('vitamin:'+day,'💧 补充剂提醒','今天尚未记录维生素D，请先确认实际情况。');
 for(const r of rows){if(p.calendar&&r.kind==='calendar'&&+new Date(r.started_at)>now&&+new Date(r.started_at)-now<=30*60000)add('calendar:'+r.id+':'+r.started_at,'📅 家庭日程',r.details);if((r.kind==='todo'&&p.todo||r.kind==='shopping'&&p.shopping)&&r.author_id!==dev.user_id&&!r.done&&+new Date(r.created_at)>=Math.max(+new Date(dev.created_at),now-15*60000))add(r.kind+':'+r.id,r.kind==='todo'?'☑️ 新待办':'🛒 新购物事项',r.details)}
 for(const e of events){const claim=await db.from('push_sent').insert({device_id:dev.id,event_key:e.key});if(claim.error){if(claim.error.code==='23505')continue;throw claim.error}try{const u=new URL(dev.endpoint);if(u.protocol!=='https:'||!(u.hostname==='push.apple.com'||u.hostname.endsWith('.push.apple.com')))throw Error('Unsupported endpoint');await webpush.sendNotification(dev.subscription,JSON.stringify({title:e.title,body:e.body}),{TTL:300,timeout:5000})}catch(err){if(err.statusCode===410||err.statusCode===404)await db.from('push_devices').delete().eq('id',dev.id);else await db.from('push_sent').delete().eq('device_id',dev.id).eq('event_key',e.key)}}
 }
 await db.from('push_sent').delete().lt('created_at',new Date(now-30*86400000).toISOString());
 return Response.json({ok:true});
 }catch(e){console.error(String(e));return new Response('Push check failed',{status:500})}
});

function contextualInterval(samples,base,now=Date.now()){
 if(!base||!samples.length)return [];
 const hour=t=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t));return Number(p.find(x=>x.type==='hour').value)+Number(p.find(x=>x.type==='minute').value)/60};
 const sorted=samples.map(x=>x.d).sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];
 const valid=samples.length>=5?samples.filter(x=>x.d>=median*.35&&x.d<=median*2.5):samples;
 const target=hour(base);let sum=0,w=0;
 for(const x of valid){const diff=Math.abs(hour(x.s)-target),dist=Math.min(diff,24-diff);const weight=Math.exp(-Math.max(0,now-x.s)/(4*86400000))*(valid.length>=4?(.25+.75*Math.exp(-dist*dist/18)):1);sum+=weight*x.d;w+=weight}
 return w?[sum/w]:[];
}

function adaptiveInterval(all,base,samples,kind,now=Date.now()){
 if(!base||!samples.length)return [];
 const H=3600000,day=24*H,records=all.filter(r=>!r.deleted&&r.kind==='milk'&&Number(r.amount)>0).map(r=>({t:+new Date(r.started_at),v:Number(r.amount)})).sort((a,b)=>a.t-b.t);
 const sleep=all.filter(r=>!r.deleted&&r.kind==='sleep'&&r.ended_at).map(r=>({t:+new Date(r.ended_at),v:(+new Date(r.ended_at)-+new Date(r.started_at))/H})).filter(r=>r.v>0).sort((a,b)=>a.t-b.t);
 const source=kind==='milk'?records:sleep;
 const feature=t=>{const r=source.find(x=>x.t===t);return r?kind==='milk'?(r.v-150)/100:Math.log1p(r.v):null};
 const valid=samples.filter(r=>r.s>=now-30*day&&r.d>0&&r.d<=12*H).sort((a,b)=>a.s-b.s);
 const fit=(a,t,complex)=>{const plain=contextualInterval(a,t,t)[0];if(!plain)return null;const pairs=a.map(r=>({x:feature(r.s),y:r.d/H,w:2**(-Math.max(0,t-r.s)/(8*day))})).filter(r=>r.x!==null);const z=feature(t);if(!complex||pairs.length<8||z===null)return plain;let w=0,x=0,y=0;for(const p of pairs){w+=p.w;x+=p.w*p.x;y+=p.w*p.y}x/=w;y/=w;let xy=0,xx=0;for(const p of pairs){xy+=p.w*(p.x-x)*(p.y-y);xx+=p.w*(p.x-x)**2}const beta=Math.max(-2,Math.min(2,xy/(xx+2)));return Math.max(.25*H,Math.min(12*H,plain+beta*(z-x)*H))};
 let e0=0,e1=0,n=0;for(let i=8;i<valid.length;i++){const r=valid[i],hist=valid.slice(0,i).filter(p=>p.s+p.d<=r.s);if(hist.length<8)continue;const a=fit(hist,r.s,false),b=fit(hist,r.s,true);if(a&&b){e0+=Math.abs(a-r.d);e1+=Math.abs(b-r.d);n++}}
 const p=fit(valid,base,n>=10&&e1<.9*e0);return p?[p]:contextualInterval(samples,base,now);
}

function intakeLevel(r){if(r.kind==='milk')return 1;try{const x=JSON.parse(r.details);return ({taste:0,small:.25,medium:.6,meal:1})[x.level]??.25}catch{return .25}}
function intakeEvents(all,now=Date.now()){return all.filter(r=>!r.deleted&&['milk','food'].includes(r.kind)&&Number.isFinite(+new Date(r.started_at))&&+new Date(r.started_at)<=now&&(r.kind!=='milk'||Number(r.amount)>0)).map(r=>({id:r.id,t:+new Date(r.started_at),kind:r.kind,q:intakeLevel(r),amount:Number(r.amount)||0})).sort((a,b)=>a.t-b.t)}
function intakeModel(all,gap,now=Date.now()){
 const H=3600000,events=intakeEvents(all,now),groups=[];let priorMilk=[];
 for(const e of events){let g=groups.at(-1);if(!g||e.t-g.start>30*60000){g={start:e.t,t:e.t,food:false,milk:false,events:[],amount:0,ref:0};groups.push(g)}
 if(!g.ref){const hist=priorMilk.filter(x=>x.t>=e.t-14*24*H).map(x=>x.amount).sort((a,b)=>a-b);g.ref=hist.length>=5?hist[Math.floor(hist.length/2)]:0}
 g.t=e.t;g.events.push(e);g.food||=e.kind==='food';g.milk||=e.kind==='milk';if(e.kind==='milk'){g.amount+=e.amount;if(!g.food)priorMilk.push(e)}}
 const initial=[.25,.6,1],learned=initial.slice();const samples=[];
 // Learn only isolated daytime food-containing meals with a known prior milk baseline and a subsequent meal.
 for(let i=1;i<groups.length-1;i++){const g=groups[i],p=groups[i-1],next=groups[i+1];if(!gap||!g.food||p.food||!p.milk||g.start<now-30*24*H||!g.ref)continue;const foods=g.events.filter(e=>e.kind==='food'&&e.q>0);if(foods.length!==1)continue;const before=g.start-p.t,after=next.start-g.t;const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'}).format(new Date(g.start)));if(hour<8||hour>=18||before<.5*H||before>6*H||after<.5*H||after>6*H)continue;const idx=initial.indexOf(foods[0].q);if(idx<0)continue;const milk=g.milk?Math.min(1,g.amount/g.ref):0;const target=Math.max(0,Math.min(1.3,(before+after)/gap-1-milk));samples.push({idx,target,before,after,milk})}
 // Shrunk candidate, selected by chronological error on mixed meals, not by fit alone.
 function fit(rows){return initial.map((v,i)=>{const a=rows.filter(x=>x.idx===i);return a.length>=8?(8*v+a.reduce((n,x)=>n+x.target,0))/(8+a.length):v})}
 const ordered=a=>a[0]<=a[1]&&a[1]<=a[2];let err0=0,err1=0,n=0;
 for(let i=15;i<samples.length;i++){const x=samples[i],p=fit(samples.slice(0,i));if(!ordered(p))continue;const predict=q=>Math.max(0,Math.min(1,(1-Math.max(0,x.before/gap-q-x.milk))))*gap;err0+=Math.abs(predict(initial[x.idx])-x.after);err1+=Math.abs(predict(p[x.idx])-x.after);n++}
 const candidate=fit(samples);if(samples.length>=25&&n>=10&&err1<.9*err0&&ordered(candidate))for(let i=0;i<3;i++)learned[i]=candidate[i];
 const contribution=e=>e.q===0?0:learned[initial.indexOf(e.q)]??e.q;
 const states=[];let v=null,prev=null;
 for(const g of groups){let foodCredit=0,milkAmount=0;for(const e of g.events){if(v!==null&&gap)v+=100*(e.t-prev)/gap;if(e.kind==='food'){const q=contribution(e);foodCredit+=q;if(v!==null)v=Math.max(0,v-100*q);else if(q>=1)v=0}else{milkAmount+=e.amount;const partial=(g.food||g.ref>0&&milkAmount<.5*g.ref)&&g.ref>0;if(!partial)v=0;else if(v!==null)v=Math.max(0,v-100*e.amount/g.ref)}prev=e.t;states.push({t:e.t,v})}}
 function at(t){if(!gap)return null;let x=null;for(const p of states){if(p.t>t)break;x=p}return x&&x.v!==null?Math.max(0,x.v+100*(t-x.t)/gap):null}
 const last=events.at(-1),value=at(now),due=last&&gap&&value!==null?now+(100-value)*gap/100:null;
 return {events,groups,last,at,due,count:samples.length,learned,validation:n,err0:n?err0/n:null,err1:n?err1/n:null}
}
