import {siteConfig as c} from './site-config.js';
let contact='';try{if(c.contactUrl){const u=new URL(c.contactUrl);if(u.protocol==='https:'||u.protocol==='http:')contact=u.href;}else if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.contactEmail))contact='mailto:'+c.contactEmail;}catch{}
for(const a of document.querySelectorAll('[data-contact]'))if(contact){a.href=contact;a.hidden=false;}
if(c.operatorName){const el=document.querySelector('[data-operator]');if(el){el.hidden=false;el.querySelector('dd').textContent=c.operatorName;}}

if(contact)for(const el of document.querySelectorAll('[data-contact-section]'))el.hidden=false;
