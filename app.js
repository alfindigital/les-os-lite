const $=id=>document.getElementById(id)
const key='les-lite-v1'
const date=new Date()
const today=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
$('day').value=today
const sample=()=>({students:[['Ari','Matematika',4,400000],['Bela','Bahasa Inggris',8,640000]],sessions:[[0,today+'T14:00',1],[1,today+'T16:00',0],[0,today+'T18:30',0]]})
const states=['Terjadwal','Hadir','Batal']
const left=(d,i)=>d.students[i][2]*(d.students[i][4]??1)-d.sessions.filter(([j,,s])=>i===j&&s===1).length
function valid(d){
 const num=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 const text=x=>typeof x==='string'&&x.trim()&&x.length<=40
 if(!Array.isArray(d.students)||!Array.isArray(d.sessions)||d.students.length>1000||d.sessions.length>10000)return false
 if(!d.students.every(a=>Array.isArray(a)&&(a.length===4||a.length===5&&num(a[4],999)&&a[4]>0)&&text(a[0])&&text(a[1])&&num(a[2],999)&&a[2]>0&&num(a[3],999999999)))return false
 const times=new Set()
 for(const a of d.sessions){
  if(!Array.isArray(a)||a.length!==3)return false
  const [i,t,s]=a
  if(!num(i,d.students.length-1)||!num(s,2)||typeof t!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)||!isFinite(Date.parse(t+'Z'))||new Date(t+'Z').toISOString().slice(0,16)!==t)return false
  if(s!==2&&times.has(t))return false
  if(s!==2)times.add(t)
 }
 return d.students.every((_,i)=>left(d,i)>=0)
}
let demo=true,data=sample()
function save(next){
 if(!valid(next)){alert('Periksa isian, jadwal bentrok atau paket habis.');render();return false}
 try{if(!demo)localStorage.setItem(key,JSON.stringify(next))}
 catch{alert('Gagal menyimpan. Periksa ruang penyimpanan.');render();return false}
 data=next;render();return true
}
function node(tag,text,parent){
 const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
}
function render(){
 $('banner').hidden=!demo
 $('mode').textContent=demo?'Mulai data pribadi':'Lihat demo'
 for(const id of ['agenda','people','student','stats'])$(id).replaceChildren()
 const {students,sessions}=data
 const counts=[students.length,sessions.filter(a=>a[1].startsWith(today)&&a[2]===0).length,students.filter((_,i)=>left(data,i)<=1).length]
 ;['Murid','Sisa hari ini','Paket ≤ 1 sesi'].forEach((t,i)=>node('b',counts[i],node('div',t,$('stats'))))
 $('lesson').hidden=!students.length
 $('lesson').style.display=students.length?'flex':'none'
 if(!students.length) $('add').open=true
 if(!sessions.length)node('p',students.length?'Belum ada jadwal.':'Tambahkan murid untuk membuat jadwal pertama.',$('agenda'))
 students.forEach(([name,sub,q,cost],i)=>{
  $('student').add(new Option(name+' · '+sub,i))
  const row=node('article','',$('people')),box=node('div',name+' · '+sub,row)
  const price='Rp'+cost.toLocaleString('id-ID')
  node('small',price+' / '+q+' sesi',box)
  node('b','Sisa '+left(data,i)+' sesi',row)
  if(left(data,i)===0)node('button','Perpanjang',row).onclick=()=>{
   const d=structuredClone(data)
   d.students[i][4]=(students[i][4]??1)+1
   if(confirm('Tambah '+q+' sesi untuk '+name+'?'))save(d)
  }
  node('button','Draf tagihan',row).onclick=()=>{
   $('message').value='Halo, berikut rincian paket les '+sub+' untuk '+name+'. Biaya '+q+' sesi sebesar '+price+'. Sisa paket saat ini '+left(data,i)+' sesi. Mohon konfirmasi jika sudah dibayar. Terima kasih.'
   $('message').oninput=()=>$('wa').href='https://wa.me/?text='+encodeURIComponent($('message').value)
   $('message').oninput();$('draft').showModal()
  }
 })
 sessions.map((a,j)=>[...a,j]).sort((a,b)=>a[1].localeCompare(b[1])).forEach(([i,t,s,j])=>{
  const row=node('article','',$('agenda'))
  node('time',new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}),row)
  node('div',students[i].slice(0,2).join(' · '),row)
  const select=node('select','',node('label','Status',row))
  states.forEach((v,k)=>select.add(new Option(v,k,false,k===s)))
  select.onchange=()=>{const d=structuredClone(data);d.sessions[j][2]=+select.value;save(d)}
 })
}
$('mode').onclick=()=>{
 try{
 const next=demo?JSON.parse(localStorage.getItem(key)||'{"students":[],"sessions":[]}'):sample()
 if(!valid(next))throw Error()
 demo=!demo;data=next;$('person').reset();render()
 }catch{alert('Data lokal tidak dapat dibuka.')}
}
$('person').onsubmit=e=>{
 e.preventDefault()
 const d=structuredClone(data)
 d.students.push([$('alias').value.trim(),$('subject').value.trim(),+$('quota').value,+$('price').value])
 if(save(d)){$('person').reset();$('add').open=false;$('student').selectedIndex=d.students.length-1}
}
$('lesson').onsubmit=e=>{
 e.preventDefault()
 const d=structuredClone(data)
 d.sessions.push([+$('student').value,$('day').value+'T'+$('hour').value,0])
 save(d)
}
$('backup').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.download=(demo?'demo-':'')+'les-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
$('restore').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 const current=data
 try{
 if(f.size>2000000)throw Error()
 const d=JSON.parse(await f.text())
 if(!valid(d)||current!==data)throw Error()
 if(confirm('Ganti seluruh data '+(demo?'demo':'pribadi')+' dengan '+d.students.length+' murid dan '+d.sessions.length+' sesi?'))save({students:d.students,sessions:d.sessions})
 }catch{alert('Cadangan tidak valid atau data berubah.')}
}
if(new URLSearchParams(location.search).has('demo'))render()
else {render();if(localStorage.getItem(key))$('mode').click()}
