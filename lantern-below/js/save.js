(() => {
  'use strict';
  const memory=new Map();let available=true;
  function read(key,fallback){try{const s=localStorage.getItem('lantern-v1-'+key);return s===null?fallback:JSON.parse(s);}catch{available=false;return memory.get(key)??fallback;}}
  function put(key,val){memory.set(key,val);try{if(val===null)localStorage.removeItem('lantern-v1-'+key);else localStorage.setItem('lantern-v1-'+key,JSON.stringify(val));}catch{available=false;}return available;}
  function token(){const a=new Uint8Array(16);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');}
  function device(){let id=read('device','');if(!/^[0-9a-f]{32}$/.test(id)){id=token();put('device',id);}return id;}
  globalThis.LanternSave={read,put,token,device,available:()=>available};
})();
