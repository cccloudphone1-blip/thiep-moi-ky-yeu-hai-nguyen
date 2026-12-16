'use strict';
const $=s=>document.querySelector(s),base='https://hoang19092009.dpdns.org/thiep-moi-ky-yeu-hai-nguyen/',key='hn-2027-v1',dlg=$('#modal');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>String(s??'').trim().replace(/\s+/g,' '),norm=s=>clean(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d'),exact=s=>clean(s).normalize('NFC').toLowerCase();
const statuses={wait:'Chờ trả lời',yes:'Sẽ đến',no:'Không đến'};
const initial='Chào {ten}! Sáng Chủ nhật 31/1, tớ chụp kỷ yếu từ 9h đến 12h ở trường THPT Hàm Rồng, phân hiệu Nguyễn Trãi. Bạn ghé chơi và chụp với tớ một tấm nhé!\n\nThiệp của bạn đây 💌\n{link}\n— Hải Nguyên';
let data={guests:[],message:initial,stamp:''},tm;
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
function inviteToken(guest) {
  const bytes = new TextEncoder().encode(JSON.stringify([guest.id, guest.name]));
  return 'i-' + btoa(String.fromCharCode(...bytes))
    .replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
const url=g=>base+'#'+inviteToken(g),message=g=>data.message.replace(/\{(ten|link)\}/g,(_,k)=>k==='ten'?g.name:url(g));
$('#home').href=base;
function toast(t){$('#toast').textContent=t;clearTimeout(tm);tm=setTimeout(()=>$('#toast').textContent='',3800)}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{$('#local').textContent='Không lưu được trên trình duyệt. Hãy tải bản sao trước khi đóng trang.';$('#local').className='error'}render()}
function modal(title,html){$('#title').textContent=title;$('#body').innerHTML=html;$('#error').textContent='';dlg.showModal()}
function fail(s){$('#error').textContent=s}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#preview').onclose=()=>$('iframe').src='about:blank';
function filtered(){return data.guests.filter(g=>norm(g.name+' '+g.group).includes(norm($('#search').value))&&(!$('#sent').value||Number($('#sent').value)===+g.sent)&&(!$('#filter').value||g.state===$('#filter').value))}
function render(){
 const all=data.guests,a=filtered();
 $('#metrics').innerHTML=['Tổng khách','Đã gửi thiệp','Sẽ đến','Chờ trả lời'].map((k,i)=>'<button data-i="'+i+'">'+k+'<b>'+[all.length,all.filter(g=>g.sent).length,all.filter(g=>g.state==='yes').length,all.filter(g=>g.state==='wait').length][i]+'</b></button>').join('');
 $('#empty').hidden=!!all.length;$('table').hidden=!all.length;
 $('#count').textContent=a.length+' / '+all.length+' khách · '+all.filter(x=>x.state==='no').length+' không đến';
 $('#source').textContent=data.stamp?'Đối chiếu lần cuối '+data.stamp:'Chưa nhập phản hồi';
 $('#rows').innerHTML=a.map(g=>'<tr data-id="'+g.id+'"><td>'+esc(g.name)+'<br><small>'+esc(g.group||'')+'</small></td><td><button data-a="sent" aria-pressed="'+g.sent+'">'+(g.sent?'✓ Đã gửi':'Chưa gửi')+'</button></td><td><select aria-label="Phản hồi của '+esc(g.name)+'" class="'+g.state+'">'+Object.entries(statuses).map(([k,v])=>'<option value="'+k+'" '+(k===g.state?'selected':'')+'>'+v+'</option>').join('')+'</select></td><td><div class="actions"><button data-a="link">Chép link</button><button data-a="msg">Chép lời mời</button><button data-a="preview">Xem</button><button data-a="edit">Sửa</button></div></td></tr>').join('');
}
$('#metrics').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#sent').value=b.dataset.i==='1'?'1':'';$('#filter').value=['','','yes','wait'][+b.dataset.i];$('#search').value='';render()};
for(const k of ['#search','#sent','#filter'])$(k).oninput=render;
// Only the private Google web app may delete responses. The published feed
// acknowledges each deletion; a click, popup, timeout or missing row never does.
const removalKey = key + ':owner-app';
const validCode = code => /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{2}$/.test(code || '');
const validEndpoint = url => /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{20,200}\/exec$/.test(url);
let liveReplies = null;
function deletionApp() {
  try {
    const endpoint = localStorage.getItem(removalKey);
    return validEndpoint(endpoint) ? endpoint : '';
  } catch { return ''; }
}
function setupRemoval(back) {
  modal('Liên kết xóa với Google Forms',
    '<p>Chỉ dùng ứng dụng Google Apps Script riêng của chủ thiệp. Người khác không thể xóa bằng đường dẫn này.</p>' +
    '<label>Đường dẫn triển khai riêng<input id="deleteEndpoint" type="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" value="'+esc(deletionApp())+'"></label>' +
    '<small>Đường dẫn lưu trên trình duyệt này, không nằm trong bản sao danh sách. Không nhập mật khẩu hay mã đăng nhập.</small>' +
    '<div class="tools"><button id="saveEndpoint" class="primary">Lưu liên kết</button>' +
    (deletionApp() ? '<button id="unlink">Gỡ liên kết</button>' : '') +
    (data.ignored?.length ? '<button id="restoreHidden">Hiện lại phản hồi đã ẩn</button>' : '') + '</div>');
  $('#saveEndpoint').onclick = () => {
    const endpoint = $('#deleteEndpoint').value.trim();
    if (!validEndpoint(endpoint)) return fail('Dùng đường dẫn Google Apps Script riêng kết thúc bằng /exec.');
    try { localStorage.setItem(removalKey,endpoint); }
    catch { return fail('Trình duyệt không cho lưu liên kết.'); }
    dlg.close();
    if (back) edit(back);
    else toast('Đã lưu liên kết. Google sẽ kiểm tra quyền khi bạn xóa.');
  };
  if ($('#unlink')) $('#unlink').onclick = () => {
    localStorage.removeItem(removalKey);
    dlg.close(); toast('Đã gỡ liên kết trên trình duyệt này.');
  };
  if ($('#restoreHidden')) $('#restoreHidden').onclick = () => {
    if (!confirm('Hiện lại các phản hồi bạn từng ẩn trên máy này? Không khôi phục phản hồi đã xóa trên Google Forms.')) return;
    data.ignored = []; save(); dlg.close(); checkReplies();
  };
}
$('#linkRemoval').onclick = () => setupRemoval(null);
function removalCode(g) {
  return g.sourceCode || g.id.slice(0,16);
}
function linkedRemoval(g) {
  const code = removalCode(g);
  const matches = code && liveReplies?.filter(r => r.code === code && !r.removed);
  const ready = validCode(code) && matches?.length === 1;
  const local = $('#remove');
  if (!ready) {
    const reason = !liveReplies ? 'Đang chờ dữ liệu Google Forms. Hãy đồng bộ rồi mở lại.' :
      g.replyName && !g.sourceCode ? 'Phản hồi cũ không có mã thiệp. Hãy đối chiếu trong Google Forms để tránh xóa nhầm người trùng tên.' :
      'Chưa có phản hồi khớp mã thiệp. Thao tác này chỉ áp dụng trên máy này.';
    local.textContent = 'Chỉ xóa trên máy';
    $('#body').insertAdjacentHTML('beforeend','<p id="removeInfo">'+reason+'</p>');
    return;
  }
  local.textContent = 'Chỉ ẩn ở đây';
  local.insertAdjacentHTML('afterend','<button id="removeEverywhere" class="danger"></button>');
  const remote = $('#removeEverywhere');
  remote.textContent = deletionApp() ? 'Xóa khách…' : 'Liên kết xóa…';
  $('#body').insertAdjacentHTML('beforeend','<p id="removeInfo"><strong>Xóa khách</strong> sẽ mở bước xác nhận riêng trên Google. Sau khi xác nhận, phản hồi bị xóa vĩnh viễn khỏi Forms; sổ và quả cầu 3D cập nhật theo Google Sheets. Mã: <code>'+esc(code)+'</code>.</p>');
  remote.onclick = () => {
    const current = data.guests.find(item => item.id === g.id);
    if (!current || removalCode(current) !== code || !liveReplies?.some(r => r.code === code && !r.removed))
      return fail('Dữ liệu đã thay đổi. Đồng bộ và mở lại khách này.');
    const endpoint = deletionApp();
    if (!endpoint) return setupRemoval(current);
    window.open(endpoint + '?invite=' + encodeURIComponent(code), '_blank', 'noopener,noreferrer');
    dlg.close();
    statusLine.textContent = 'Xác nhận ở tab Google. Nếu tab không mở, hãy cho phép cửa sổ bật lên. Chưa có xác nhận xóa từ Google Sheets.';
  };
}
function edit(g){
 modal(g?'Sửa khách mời':'Thêm khách mời','<p>'+(g?'Đổi tên sẽ tạo đường dẫn mới.':'Dán mỗi tên trên một dòng. Tên trùng trong cùng nhóm sẽ được bỏ qua.')+'</p><label>Tên khách<textarea id="names" rows="'+(g?1:7)+'" placeholder="Minh Anh&#10;Hoàng Nam">'+esc(g?.name||'')+'</textarea></label><label>Nhóm (tùy chọn)<input id="group" maxlength="40" placeholder="Ví dụ: Bạn cấp 2" value="'+esc(g?.group||'')+'"></label><div class="row"><button class="primary" id="ok">Lưu danh sách</button>'+(g?'<button id="remove">Xóa khách</button>':'')+'</div>');
 if (g) linkedRemoval(g);
 if (g) $('#remove').onclick = () => {
   if (!confirm('Xóa ' + g.name + ' khỏi sổ trên trình duyệt này và bỏ qua phản hồi khi đồng bộ? Google Forms và bầu trời sao vẫn giữ dữ liệu.')) return;
   const current = data.guests.find(item => item.id === g.id);
   if (current) {
     const ignored = new Set(data.ignored || []);
     ignored.add(current.id.slice(0,16));
     if (current.sourceCode) ignored.add(current.sourceCode);
     if (!current.sourceCode && !liveReplies?.some(r => r.code === current.id.slice(0,16))) ignored.add('name:' + exact(current.name));
     if (current.replyName) ignored.add('name:' + exact(current.replyName));
     data.ignored = [...ignored];
     data.guests = data.guests.filter(item => item.id !== current.id);
     save();
     statusLine.textContent = 'Đã xóa khách khỏi sổ trên trình duyệt này.';
     checkReplies();
   }
   dlg.close();
 };
 $('#ok').onclick=()=>{
 if (g) {
   g = data.guests.find(item => item.id === g.id);
   if (!g) return fail('Khách này đã bị xóa.');
 }
 const names=$('#names').value.split(/\r?\n/).map(clean).filter(Boolean),group=clean($('#group').value);
 if(!names.length||names.some(s=>s.length>40)||g&&names.length!==1)return fail('Mỗi người một dòng, tên dài từ 1 đến 40 ký tự.');
 const seen=new Set(data.guests.filter(x=>x!==g&&exact(x.group)===exact(group)).map(x=>exact(x.name)));let count=0;
 for(const name of names){if(seen.has(exact(name)))continue;seen.add(exact(name));if(g){if(name!==g.name)g.sent=false;Object.assign(g,{name,group})}else data.guests.push({name,group,id:crypto.randomUUID(),state:'wait',sent:false});count++}
 if(!count)return fail('Tên đã có trong nhóm. Dùng nhóm khác để phân biệt người trùng tên.');
 dlg.close();$('#sent').value=$('#filter').value=$('#search').value='';save();toast(g?'Đã lưu':'Thêm '+count+' khách · bỏ qua '+(names.length-count)+' tên trùng');
 }}
$('#add').onclick=$('#paste').onclick=()=>edit();
$('#rows').onchange=e=>{const g=data.guests.find(x=>x.id===e.target.closest('tr').dataset.id);g.state=e.target.value;save()};
$('#rows').onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;const g=data.guests.find(x=>x.id===b.closest('tr').dataset.id),a=b.dataset.a;
 if(a==='sent'){g.sent=!g.sent;save();return}
 if(a==='edit')return edit(g);
 if(a==='preview'){$('#who').textContent='Xem thử · '+g.name;$('iframe').src=(location.protocol==='file:'?'Thanh-Xuan.html':'../')+url(g).slice(base.length)+'&preview=1';$('#preview').showModal();return}
 const t=a==='msg'?message(g):url(g);
 try{await navigator.clipboard.writeText(t);toast(a==='msg'?'Đã chép lời mời và link':'Đã chép link của '+g.name)}catch{modal('Sao chép thủ công','<textarea rows="7" id="copy" readonly>'+esc(t)+'</textarea>');$('#copy').select()}
};
$('#letter').onclick=()=>{modal('Lời mời gửi kèm','<p>Giữ {ten} và {link} để tự điền theo từng người.</p><textarea id="tpl" rows="9">'+esc(data.message)+'</textarea><button id="ok" class="primary">Lưu mẫu</button>');$('#ok').onclick=()=>{const t=$('#tpl').value;if(!t.includes('{ten}')||!t.includes('{link}'))return fail('Thiếu {ten} hoặc {link}.');data.message=t;dlg.close();save()}};
function file(name,blob){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('#backup').onclick=()=>file('Hai-Nguyen-'+Date.now()+'.json',new Blob([JSON.stringify(data)],{type:'application/json'}));
$('#restore').onchange=async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(!Array.isArray(obj.guests)||typeof obj.message!=='string'||new Set(obj.guests.map(g=>g.id)).size!==obj.guests.length||!obj.guests.every(g=>typeof g.name==='string'&&g.name.length<=40&&typeof g.group==='string'&&typeof g.sent==='boolean'&&Object.hasOwn(statuses,g.state)&&/^[a-f0-9-]{36}$/.test(g.id)))throw Error();if(!data.guests.length||confirm('Thay danh sách trên máy bằng bản sao '+obj.guests.length+' khách?')){if(!Array.isArray(obj.ignored))obj.ignored=[];data=obj;save()}}catch{toast('Bản sao không hợp lệ.')}finally{e.target.value=''}};
$('#xlsx').onclick=async()=>{
 if(!data.guests.length)return toast('Thêm khách trước khi xuất Excel.');
 try{const book=new ExcelJS.Workbook(),ws=book.addWorksheet('Khách mời',{views:[{state:'frozen',ySplit:1}]});
 ws.columns=['Khách mời','Nhóm','Trạng thái gửi','Phản hồi','Thiệp cá nhân','Lời mời'].map((header,i)=>({header,width:[28,21,18,20,42,70][i]}));
 data.guests.forEach(g=>{const row=ws.addRow([g.name,g.group,g.sent?'Đã gửi':'Chưa gửi',statuses[g.state],{text:'Mở thiệp • '+g.name,hyperlink:url(g)},message(g)]);row.height=138;row.alignment={vertical:'middle',wrapText:true};row.getCell(5).font={color:{argb:'FF185CAB'},underline:true}});
 ws.getRow(1).height=27;ws.getRow(1).eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF102844'}};c.font={bold:true,color:{argb:'FFFFFFFF'}}});ws.autoFilter='A1:F1';
 file('Khach-moi-Hai-Nguyen.xlsx',new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 }catch{toast('Không xuất được Excel. Hãy lưu bản sao JSON.')}
};
render();
function csv(text){
 const rows=[];let row=[],s='',quoted=false;
 for(let i=0;i<=text.length;i++){
 const ch=text[i]??'\n';
 if(ch==='"'){if(quoted&&text[i+1]==='"'){s+='"';i++}else quoted=!quoted}
 else if(!quoted&&(ch===','||ch==='\n')){row.push(s.trim());s='';if(ch==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
 else s+=ch;
 }
 if(quoted||rows.length<2)throw Error();
 const headers=rows.shift().map(norm),name=headers.findIndex(x=>x.includes('ten')||x==='name'),choice=headers.findIndex(x=>/tham du|co den|phan hoi|choice|xac nhan/.test(x)),id=headers.findIndex(x=>x.includes('ma thiep'));
 if(choice<0||name<0)throw Error();
 return rows.map(r=>({name:r[name],choice:r[choice],id:r[id]}))
}
function match(entries){
 const pending=new Map(),other=new Set();
 for(const item of entries){
 const name=clean(item.name),choice=norm(item.choice);
 const state=/khong den|khong the|vang mat|^no$/.test(choice)?'no':/se den|co den|tham du|^yes$/.test(choice)?'yes':'';
 const group=item.id?data.guests.filter(g=>g.id===item.id):data.guests.filter(g=>exact(g.name)===exact(name));
 if(!state||group.length!==1||!item.id&&!name){other.add(name||'Không ghi tên');continue}
 pending.set(group[0],state)
 }
 $('#replies').textContent=[...pending].map(([g,s])=>g.name+' · '+statuses[s]).join('\n')+(other.size?'\nChưa ghép được hoặc trùng tên\n'+[...other].join(', '):'');
 $('#apply').hidden=!pending.size;$('#apply').textContent='Cập nhật '+pending.size+' khách';$('#apply').onclick=()=>{pending.forEach((s,g)=>g.state=s);data.stamp=new Date().toLocaleString('vi-VN');save();dlg.close();toast('Đã cập nhật phản hồi')};
}
$('#manual').onclick=()=>{
 modal('Đối chiếu phản hồi','<p><a href="https://docs.google.com/forms/d/1GqOSNiy4rYSbe8Xa8nq0lYq-wb6kZHcwrb_8607g5rE/edit#responses" target="_blank" rel="noopener">Xem phản hồi trong Google Forms ↗</a></p><p>Chọn CSV từ Google Forms, Google Sheets hoặc JSON đã xuất. Tệp chỉ được đọc trên máy. Ghép theo mã thiệp, sau đó theo tên duy nhất nếu không có mã.</p><input id="upload" type="file" accept=".csv,.json"><small>Với tệp ZIP từ Google Forms, giải nén trước khi chọn CSV. Phản hồi cuối trong tệp được ưu tiên.</small><p id="replies"></p><button class="primary" hidden id="apply"></button>');
 $('#upload').onchange=async e=>{try{$('#apply').hidden=true;fail('');const t=(await e.target.files[0].text()).replace(/^\uFEFF/,'');if(t.trim().startsWith('{')||t.trim().startsWith('[')){const j=JSON.parse(t);match(Array.isArray(j)?j:[...j.coming.map(g=>({...g,choice:'yes'})),...(j.not_coming||[]).map(g=>({...g,choice:'no'}))])}else match(csv(t))}catch{fail('Tệp chưa đúng. CSV cần cột tên và cột xác nhận tham dự.')}};
};

'use strict';
function watchReplies(onUpdate, onError) {
  const source = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSAJoUYqVA_2ft6exrP5mVsqcAraNMjFIhz5HVfHujkS7W1SRjJGPGs2t1au4KgJooQG2JdSr4eomtu/pub?gid=1952731093&single=true&output=csv';
  let loading = false;

  async function refresh() {
    if (loading || document.hidden) return;
    loading = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await fetch(source, {
        cache: 'no-store', credentials: 'omit', signal: controller.signal
      });
      if (!result.ok) throw Error('Feed unavailable');
      const lines = (await result.text()).trim().split(/[\r\n]+/);
      if (lines.shift() !== 'HN2027') throw Error('Invalid feed');
      const latest = new Map();
      let anonymous = 0;
      for (const [position,line] of lines.entries()) {
        if (!line.trim()) continue;
        // Historical test responses in the original form.
        if (position < 2 && (line === '|yes|Hhhh' || line === '|no|')) continue;
        const [code, state, encoded] = line.split('|');
        if (!['yes','no'].includes(state) || encoded === undefined) throw Error('Invalid response');
        const name = state === 'yes' ? decodeURIComponent(encoded).normalize('NFC').trim().slice(0,40) : '';
        if (!code && !name) {
          anonymous++;
          continue;
        }
        const identity = code || 'name:' + name.toLowerCase();
        const removed = state === 'no' && encoded === 'removed' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{2}$/.test(code);
        latest.set(identity, {code, name, state, removed});
      }
      onUpdate([...latest.values()], anonymous);
    } catch (error) {
      onError(error);
    } finally {
      clearTimeout(timeout);
      loading = false;
    }
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  window.setInterval(refresh, 60000);
  refresh();
  return refresh;
}

let syncLabel = 'Đang tải phản hồi…';
const statusLine = document.createElement('p');
statusLine.setAttribute('role', 'status');
statusLine.className = 'muted';
statusLine.style.margin = '0 22px 18px';
$('.panel').append(statusLine);

function applyReplies(replies, anonymous) {
  let unmatched = anonymous;
  let changed = false;
  const records = JSON.parse(localStorage.getItem(key) || 'null');
  if (records) data = records;
  liveReplies = replies;
  const removed = new Set(replies.filter(r => r.removed).map(r => r.code));
  if (removed.size) {
    const keep = data.guests.filter(g => !removed.has(removalCode(g)));
    if (keep.length !== data.guests.length) {
      toast('Google Forms đã xóa ' + (data.guests.length - keep.length) + ' khách. Sổ đã cập nhật.');
      data.guests = keep; changed = true;
    }
    replies = replies.filter(r => !r.removed);
  }
  const ignored = new Set(Array.isArray(data.ignored) ? data.ignored : []);
  replies = replies.filter(reply => !ignored.has(reply.code || 'name:' + exact(reply.name)));
  for (const reply of replies) {
    const matches = data.guests.filter(guest => reply.code
      ? guest.id.startsWith(reply.code) || guest.sourceCode === reply.code
      : exact(guest.name) === exact(reply.name));
    if (matches.length > 1) {
      unmatched++;
      continue;
    }
    let guest = matches[0];
    if (!guest && reply.name) {
      guest = {
        name: reply.name, group: 'Google Forms', id: crypto.randomUUID(),
        state: reply.state, sent: true, sourceCode: reply.code
      };
      data.guests.push(guest);
      changed = true;
    }
    if (!guest) {
      unmatched++;
      continue;
    }
    if (reply.code && !guest.sourceCode) {
      guest.sourceCode = reply.code;
      changed = true;
    }
    if (!reply.code && guest.replyName !== reply.name) {
      guest.replyName = reply.name;
      changed = true;
    }
    if (guest.state !== reply.state) {
      guest.state = reply.state;
      changed = true;
    }
  }
  if (changed) {
    data.stamp = new Date().toLocaleString('vi-VN');
    save();
  }
  syncLabel = 'Google Forms · Kiểm tra lúc ' + new Date().toLocaleTimeString('vi-VN') +
    ' · ' + replies.filter(row => row.state === 'yes').length + ' sẽ đến · ' +
    (replies.filter(row => row.state === 'no').length + anonymous) + ' từ chối';
  if (unmatched) syncLabel += ' · ' + unmatched + ' phản hồi chưa ghép được';
  statusLine.textContent = syncLabel;
}
statusLine.textContent = syncLabel;
const checkReplies = watchReplies(applyReplies, () => {
  liveReplies = null;
  statusLine.textContent = 'Chưa tải được phản hồi. Sẽ thử lại sau một phút.';
});
window.addEventListener('focus', checkReplies);
window.addEventListener('storage', event => {
  if (event.key === key && event.newValue) {
    data = JSON.parse(event.newValue);
    render();
  }
});
$('#sync').textContent = '↻ Đồng bộ ngay';
$('#sync').onclick = () => {
  statusLine.textContent = 'Đang kiểm tra Google Forms…';
  checkReplies();
};
