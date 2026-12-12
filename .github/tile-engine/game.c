/* Original Tile Atelier cartridge engine. Bitmap font under SIL OFL 1.1, see OFL.txt. */
typedef unsigned char U8;typedef unsigned short U16;typedef unsigned int U32;
#define VR ((volatile U16*)0x06000000)
#define R16(a) (*(volatile U16*)(a))
#define SAVE ((volatile U8*)0x0e000000)
#define W 240
#define MAXE 96
#define MAPS 8
#define TILES 20
#define RGB(r,g,b) ((r)|((g)<<5)|((b)<<10))
#define MAGIC 0x314c5441u
#define A 1
#define B 2
#define START 8
#define RIGHT 16
#define LEFT 32
#define UP 64
#define DOWN 128
#define L 512
#define R 256
typedef struct{U8 w,h,tiles[320];} Map;
typedef struct{U8 map,x,y,kind,sprite,look,a,b,c,d,condition,arg;U16 cash;U8 reserved[2];U8 title[24],text[180],other[180];} Event;
typedef struct{U32 magic;U8 title[28],intro[112],start,x,y,hero,maps,events,tiles,pad;U16 colors[16];U8 solid[TILES];U8 art[TILES][256];Map map[MAPS];Event event[MAXE];U8 font[256][8];} Game;
extern const Game __game;
#define G (&__game)
typedef struct{U8 kind,power;U16 price;U8 name[20];} Item2;
typedef struct{U8 music,encounter,stepRate,res;} Rule2;
typedef struct{U8 hp,atk,boss,give,take,n,sell[4];U16 price;} Event2;
typedef struct{U8 active,extra[7][256];} Anim2;
typedef struct{U32 magic;U8 hp,attack,titleArt,musicBattle,musicBoss,fx,cp,cpX,cpY,finish;U16 gold;U8 loseText[56],clearText[56];Item2 item[16];Rule2 rule[8];Event2 event[96];Anim2 anim[20];U16 sfxHz;U8 sfxMs,sfxWave;} Extra;
_Static_assert(sizeof(Game)==48348,"ATL1 layout");
_Static_assert(sizeof(Extra)==37560,"ATX2 layout");
#define X ((const Extra*)((const U8*)G+sizeof(Game)))
#define HAS2 (X->magic==0x32585441u)
static U8 hp,enemy,pick,anim,afterMsg,afterFinish,encounter,mute,musicGame,musicNote,musicTime;
static U16 walks;
static U8 done[MAXE],items[16],map,px,py,face,slot,mode,pg,eventIndex,checkpoint,cpX,cpY;
static U16 gold;
static const U8 *message;
static const char save_signature[] __attribute__((used,section(".rodata.savesig")))="SRAM_V113";
static U16 screen[240*160] __attribute__((aligned(4)));
static U32 opaque[TILES][128];
static const U8 *cached[TILES];
// Retain short presses during a redraw, including a release and re-press.
static U16 pending,previous;
static U16 sampleKeys(void){
 U16 k=(~R16(0x04000130))&1023;
 pending|=k&~previous;previous=k;return k;
}
static void present(void){sampleKeys();while(R16(0x04000006)<160){} *(volatile U32*)0x040000d4=(U32)screen;*(volatile U32*)0x040000d8=(U32)VR;*(volatile U32*)0x040000dc=(1u<<31)|(1u<<26)|19200u;}
static void rect(int x,int y,int w,int h,U16 color){if(x<0){w+=x;x=0;}if(y<0){h+=y;y=0;}if(x+w>W)w=W-x;if(y+h>160)h=160-y;if(w<=0||h<=0)return;for(int r=0;r<h;r++){U16 *p=screen+(y+r)*W+x;for(int c=0;c<w;c++)p[c]=color;}}
typedef struct { U8 count,period,bounce,pad,pixels[8][256]; } Clip;
#define CLIPS ((const Clip*)0x08020000)
static U8 cel[TILES],clockTicks[TILES],reverse[TILES];
static U16 lastTick;
static U32 remainder;
static int advance(void){
 if(G->pad!=0xa8)return 0;
 // Timer 0 continues to run while the framebuffer is redrawn.
 U16 now=R16(0x04000100);
 remainder+=(U16)(now-lastTick)*60u;lastTick=now;
 unsigned frames=remainder>>14;remainder&=16383;
 int changed=0;
 for(int i=0;i<G->tiles&&i<TILES;i++){
  const Clip *c=CLIPS+i;
  if(c->count<2||c->count>8||c->period<5)continue;
  unsigned ticks=clockTicks[i]+frames;
  if(ticks>=c->period){
   ticks-=c->period;changed|=1u<<i;
   if(c->bounce){
    if(!cel[i])reverse[i]=0;
    if(cel[i]+1==c->count)reverse[i]=1;
    cel[i]+=reverse[i]?-1:1;
   }else if(++cel[i]>=c->count)cel[i]=0;
  }
  clockTicks[i]=ticks>=c->period?0:ticks;
 }
 return changed;
}
static void tileArt(int x,int y,int idx,int transparent,const U8 *a){if(idx>=G->tiles||x<=-16||y<=-16||x>=240||y>=160)return;
 if(G->pad==0xa8 && idx<TILES && CLIPS[idx].count>=2 && CLIPS[idx].count<=8)
   a=CLIPS[idx].pixels[cel[idx]];
 if(!transparent && !(x&15) && !(y&15) && idx<TILES){
  U32 *src=opaque[idx];
  if(cached[idx]!=a){
   for(int i=0;i<128;i++)src[i]=G->colors[a[2*i]&15]|((U32)G->colors[a[2*i+1]&15]<<16);
   cached[idx]=a;
  }
  for(int r=0;r<16;r++,src+=8){
   U32 *dst=(U32*)(screen+(y+r)*240+x);
   __asm__ volatile("ldmia %0, {r2-r5}\n stmia %1, {r2-r5}"::"r"(src),"r"(dst):"r2","r3","r4","r5","memory");
   __asm__ volatile("ldmia %0, {r2-r5}\n stmia %1, {r2-r5}"::"r"(src+4),"r"(dst+4):"r2","r3","r4","r5","memory");
  }
  return;
 }
 for(int r=0;r<16;r++)if(y+r>=0&&y+r<160){U16 *row=screen+(y+r)*W;for(int c=0;c<16;c++)if(x+c>=0&&x+c<W){U8 v=a[r*16+c];if(v||!transparent)row[x+c]=G->colors[v&15];}}}
static void tile(int x,int y,int idx,int transparent){if(idx<G->tiles)tileArt(x,y,idx,transparent,G->art[idx]);}
static void sprite(int x,int y,int idx,int dir,int step){
 if(idx>=G->tiles)return;
 int n=(dir&3)*2+(step&1);
 tileArt(x,y,idx,1,HAS2&&X->anim[idx].active&&n!=6?X->anim[idx].extra[n==7?6:n]:G->art[idx]);
}
#include "assets.h"
static U16 tone(int hz){return 0x8000|(2048-131072/hz);}
static const U8 *clip;
static U8 pos,delay;
static void playClip(void){
 if(!clip)return;
 if(delay){delay--;return;}
 if(pos==clip[2]){clip=0;return;}
 int n=clip[3+pos++];delay=clip[1]-1;
 R16(0x04000062)=n?((pos==clip[2]?0x8300:0x9200)|(clip[0]<<6)):0;
 if(n)R16(0x04000064)=tone(freq[n]);
}
static void effect(int n){
 if(!HAS2||!X->fx||mute||X->fx>=14)return;
 if(X->fx==3){
 int hz=X->sfxHz,len=X->sfxMs;
 if(hz<90||hz>1600||len<40||len>230||X->sfxWave>3)return;
 R16(0x04000062)=0xa000|(X->sfxWave<<6)|(64-(len*256+999)/1000);
 R16(0x04000064)=tone(hz)|0x4000;return;
 }
 clip=clips[X->fx][n];pos=delay=0;playClip();
}
static void initWave(void){
 static const U16 wave[]={0xAC89,0xEEDD,0xEFFF,0xBCCD,0x89AA,0x5567,0x2334,0x5612};
 R16(0x04000070)=0;
 for(int i=0;i<8;i++)R16(0x04000090+2*i)=wave[i];
 R16(0x04000070)=0xc0;
}
static void audio(void){
 int next=!HAS2||mute||mode==0?0:mode==7?(X->event[eventIndex].boss?X->musicBoss:X->musicBattle):X->rule[map].music;
 if(next>16)next=0;
 if(mute){clip=0;R16(0x04000062)=0;}else playClip();
 if(next!=musicGame){
  musicGame=next;musicNote=musicTime=0;
  R16(0x04000068)=0;R16(0x04000072)=0;R16(0x04000078)=0;
 }
 if(!next)return;
 if(musicTime){musicTime--;return;}
 const U8 *a=score[next-1];
 int step=musicNote++&63,k=step&7,r=a[1],n=a[10+step];
 musicTime=a[0]-1;
 if(n){
  R16(0x04000068)=(r==1?0x7500:r==2?0x8280:r==3?0x7340:0x7340);
  R16(0x0400006c)=tone(freq[n]);
 }
 if(!k||k==4||(r==2&&!(k&1))||(r==4&&k==3)){
  int root=a[2+(step>>3)]+(k==4?7:k?12:0);
  R16(0x04000072)=k?0x6000:0x4000;
  R16(0x04000074)=0x8000|(2048-65536/freq[root]);
 }
 static const U8 mask[]={0x45,0x10,0xff,0x55,0xad};
 if(mask[r]&(1<<k)){
  R16(0x04000078)=(!k?0x5100:k==4?0x4100:0x2100);
  R16(0x0400007c)=0x8000|(!k?0x64:k==4?0x35:0x13);
 }
}
static void glyph(int x,int y,int ch,U16 col){sampleKeys();
 for(int r=0;r<16;r++){
  U16 bits=letters[ch][r];
  for(int c=0;bits;c++,bits>>=1)if((bits&1)&&x+c<240&&y+r<160)screen[(y+r)*240+x+c]=col;
 }
}
static int licensePage;
static const char *licenseAt(int page){
 const char *s=(const char*)0x0801d4c0;
 for(int row=0;*s&&row<page*8;row++){
  int n=0;while(*s&&*s!='\n'&&n++<29)s++;
  if(*s=='\n')s++;
 }
 return s;
}
static void ascii(int x,int y,const char *s,U16 col){for(;*s&&x<=232;s++,x+=8){
 const U8 *a=latin[*s-32];
 for(int r=0;r<16;r++)for(int c=0;c<8;c++)if(a[r]&(1<<c))screen[240*(r+y)+x+c]=col;
}}
static const U8 *lines(int x,int y,const U8 *s,int width,int count,U16 col){
 int offset=0;
 while(*s&&count){
  int ch=*s,space=(ch>=32&&ch<=126&&letters[ch][0]==0)?8:16;
  for(int i=0;i<16&&space==8;i++)if(letters[ch][i]>255)space=16;
  if(ch==10||offset+space>width){
   if(ch==10)s++;
   count--;offset=0;y+=17;continue;
  }
  s++;
  if((*s==246||*s==247)&&joined[ch][*s-246]){ch=joined[ch][*s-246];s++;space=16;}
  if(col)glyph(x+offset,y,ch,col);
  offset+=space;
 }
 return s;
}
static const U8 *page(const U8*s,int p){return lines(0,0,s,224,p*4,0);}
static int cell(int x,int y){return x>=0&&y>=0&&x<G->map[map].w&&y<G->map[map].h?G->map[map].tiles[y*20+x]:-1;}
static int event_at(int x,int y){for(int i=0;i<G->events;i++)if(G->event[i].map==map&&G->event[i].x==x&&G->event[i].y==y)return i;return -1;}
static void show(const U8 *s,int m){message=s;pg=0;mode=m;}
static void start_game(void){map=G->start;px=G->x;py=G->y;checkpoint=map;cpX=px;cpY=py;gold=0;hp=HAS2?X->hp:18;anim=0;walks=0;afterMsg=afterFinish=0;if(HAS2){checkpoint=X->cp;cpX=X->cpX;cpY=X->cpY;gold=X->gold;}face=3;for(int i=0;i<MAXE;i++)done[i]=0;for(int i=0;i<16;i++)items[i]=0;mode=1;}
static U8 identity(void){U8 t=0;for(int i=0;i<28;i++)t=(t*31)^G->title[i];return t^(G->map[0].w<<4)^G->events;}
static int saved(void){volatile U8 *s=SAVE+128*slot;return s[0]==0xa7&&s[1]==identity()&&s[2]<G->maps&&s[3]<G->map[s[2]].w&&s[4]<G->map[s[2]].h;}
static int save(int load){volatile U8 *s=SAVE+128*slot;if(load){if(!saved())return 0;map=s[2];px=s[3];py=s[4];gold=s[5]|(s[6]<<8);for(int i=0;i<MAXE;i++)done[i]=s[7+i];for(int i=0;i<16;i++)items[i]=s[103+i];if(HAS2&&s[119]==0x52){hp=s[120];checkpoint=s[121];cpX=s[122];cpY=s[123];walks=s[124]|s[125]<<8;}return 1;}s[0]=0;s[1]=identity();s[2]=map;s[3]=px;s[4]=py;s[5]=gold;s[6]=gold>>8;for(int i=0;i<MAXE;i++)s[7+i]=done[i];for(int i=0;i<16;i++)s[103+i]=items[i];if(HAS2){s[119]=0x52;s[120]=hp;s[121]=checkpoint;s[122]=cpX;s[123]=cpY;s[124]=walks;s[125]=walks>>8;}s[0]=0xa7;return 1;}
static int own(int pick){for(int k=0;k<16;k++)if(items[k]&&pick--==0)return k;return -1;}
static void decimal(int x,int y,int n,U16 ink){char b[6];int i=5;b[i]=0;do{b[--i]=(n%10)+'0';n/=10;}while(n&&i);ascii(x,y,b+i,ink);}
static void paper(int x,int y,int w,int h){
 for(int row=0;row<h;row++){
  int k=row*5/h;
  rect(x,y+row,w,1,RGB(31-k,31-(k>>1),26+k));
 }
}
static void draw(void){U16 white=RGB(31,31,30),ink=RGB(4,9,13);
 if(mode==10){
  paper(0,0,240,160);
  const char *s=licenseAt(licensePage);
  for(int row=0;*s&&row<8;row++){
   char buf[30];int n=0;
   while(*s&&*s!='\n'&&n<29){buf[n++]=*s>=32&&*s<127?*s:' ';s++;}
   if(*s=='\n')s++;
   buf[n]=0;ascii(4,2+row*17,buf,ink);
  }
  ascii(4,141,"LEFT/RIGHT: PAGE    B: BACK",ink);return;
 }
 if(mode==0){rect(0,0,240,160,RGB(4,12,16));paper(5,4,230,152);tile(112,7,HAS2?X->titleArt:G->hero,1);
 lines(8,24,G->title,224,2,RGB(4,8,18));rect(9,58,222,1,RGB(13,23,23));lines(8,60,G->intro,224,3,ink);
 rect(5,112,230,44,RGB(4,11,16));ink=white;ascii(14,116,"A: NEW   B: LOAD",ink);ascii(14,135,"L/R: SLOT",ink);glyph(98,135,'1'+slot,ink);ascii(125,135,"SELECT: FONT",ink);return;}
 int ox=(15-(int)G->map[map].w)/2,oy=(10-(int)G->map[map].h)/2;if(ox<0)ox=-(px>7?px-7:0);if(oy<0)oy=-(py>5?py-5:0);
 if(G->map[map].w+ox<15||G->map[map].h+oy<10)rect(0,0,240,160,RGB(6,12,12));
 for(int y=0;y<G->map[map].h;y++){sampleKeys();for(int x=0;x<G->map[map].w;x++)tile((x+ox)*16,(y+oy)*16,cell(x,y),0);}
 for(int i=0;i<G->events;i++){const Event *e=&G->event[i];if(e->map==map&&e->sprite!=255&&!((e->kind==3||e->kind==7)&&done[i]))sprite((e->x+ox)*16,(e->y+oy)*16,e->sprite,e->look,0);}
 sprite((px+ox)*16,(py+oy)*16,G->hero,face,anim);
 if(mode==2||mode==3){int y=py+oy>=5?1:77;rect(3,y,234,82,ink);paper(5,y+2,230,78);
 lines(8,y+4,page(message,pg),224,4,ink);
 for(int i=0;i<4;i++)rect(217+i,y+73+i,8-2*i,1,ink);}
 if(mode==4){rect(20,39,200,82,ink);paper(23,42,194,76);ascii(31,52,"START: SAVE",ink);ascii(31,70,"B: RETURN",ink);ascii(31,88,"L/R: SLOT",ink);glyph(111,88,'1'+slot,ink);}
 if(mode==5){rect(4,14,232,132,ink);paper(6,16,228,128);ascii(12,22,"CLEAR!",ink);if(HAS2)lines(8,45,X->clearText,224,4,ink);ascii(12,120,"A: TITLE",ink);}
 if(mode==7){const Event *e=&G->event[eventIndex];rect(7,10,226,137,ink);paper(10,13,220,131);sprite(112,15,e->sprite,3,0);lines(16,32,e->title,208,2,ink);ascii(18,70,"HP:",ink);decimal(46,70,hp,ink);ascii(100,70,"ENEMY:",ink);decimal(156,70,enemy,ink);ascii(18,96,"A: ATTACK",ink);ascii(18,113,"B: MEDICINE",ink);}
 if(mode==8||mode==9){const Event2*o=&X->event[eventIndex];rect(12,13,216,133,ink);paper(15,16,210,127);ascii(23,25,mode==8?"SHOP":"ITEMS",ink);ascii(130,25,"G:",ink);decimal(150,25,gold,ink);
  const int first=mode==9&&pick>=4?pick-3:0;
  for(int k=0;k<4;k++){int id=mode==8?(k<o->n?o->sell[k]:-1):own(k+first);if(id>=0&&id<16){int l=46+k*16;if(k+first==pick)ascii(23,l,">",ink);lines(34,l,X->item[id].name,144,1,ink);decimal(181,l,mode==8?X->item[id].price:items[id],ink);}}
  ascii(22,114,mode==8?"A: BUY   B: BACK":"A: USE   B: BACK",ink);}
 if(mode==6){rect(20,40,200,80,ink);paper(23,43,194,74);ascii(32,63,"SAVED",ink);ascii(32,87,"A: RETURN",ink);}
}
static int condition(const Event*e){return !e->condition||(e->condition==1&&e->arg<16&&items[e->arg])||(e->condition==2&&e->arg<G->events&&done[e->arg]);}
static void grant(int i){if(i<16&&items[i]<99)items[i]++;}
static void coins(int v){U32 z=gold+v;gold=z>65535?65535:z;}
static void completed(int idx){done[idx]=1;if(HAS2&&idx==X->finish)afterFinish=1;}
static void finish_dialog(void){if(afterMsg){mode=afterMsg;afterMsg=0;return;}mode=1;if(afterFinish){afterFinish=0;mode=5;}}
static const U8 bought[]="BOUGHT", fail_buy[]="NOT ENOUGH", no_item[]="NO MEDICINE", recovered[]="HEALED";
static int medicine(int i){if(i<0||i>=16||!items[i]||X->item[i].kind!=0)return 0;items[i]--;int n=hp+X->item[i].power;hp=n>X->hp?X->hp:n;effect(3);return 1;}
static void fight(int i,int repeat){eventIndex=i;enemy=X->event[i].hp;encounter=repeat;mode=7;}
static void fire(int idx){if(idx<0)return;const Event *e=&G->event[idx];eventIndex=idx;int ok=condition(e);if(!ok){if(e->other[0])show(e->other,2);return;}
 if(e->kind==1||e->kind==2){effect(1);completed(idx);show(e->text,2);}
 if(e->kind==3){if(done[idx]){if(e->other[0])show(e->other,2);return;}completed(idx);coins(e->cash);grant(e->a);effect(2);show(e->text,2);}
 if(e->kind==4){if(e->a<G->maps&&e->b<G->map[e->a].w&&e->c<G->map[e->a].h){completed(idx);map=e->a;px=e->b;py=e->c;if(afterFinish){afterFinish=0;mode=5;}}return;}
 if(e->kind==5&&HAS2){int fee=X->event[idx].price;if(gold<fee){show(e->other[0]?e->other:fail_buy,2);return;}gold-=fee;hp=X->hp;checkpoint=map;cpX=px;cpY=py;completed(idx);effect(3);show(e->text,2);}
 if(e->kind==6&&HAS2){pick=0;mode=8;}
 if(e->kind==7&&HAS2){if(done[idx]){if(e->other[0])show(e->other,2);return;}fight(idx,0);}
 if(e->kind==8&&HAS2){completed(idx);show(e->text,2);effect(1);}
 if(e->kind==9&&HAS2){int take=X->event[idx].take;if(done[idx]||(take<16&&!items[take])){if(e->other[0])show(e->other,2);return;}if(take<16)items[take]--;grant(X->event[idx].give);completed(idx);show(e->text,2);effect(2);}
 if(e->kind==10){completed(idx);afterFinish=1;if(e->text[0])show(e->text,2);else{afterFinish=0;mode=5;}}
}
void game_main(void){
 (void)save_signature[0];R16(0x04000000)=0x0403;R16(0x04000084)=0x0080;R16(0x04000080)=0xff77;R16(0x04000082)=0x0002;initWave();if(G->magic!=MAGIC||!G->maps||G->maps>8||G->events>MAXE){rect(0,0,240,160,RGB(31,3,3));for(;;){}}
 if(G->pad==0xa8){R16(0x04000100)=0;R16(0x04000102)=0x83;}
 unsigned held=0;draw();present();
 for(;;){while(R16(0x04000006)>=160){}while(R16(0x04000006)<160){} U16 key=sampleKeys();U16 hit=pending;key|=hit;pending=0;int changed=0;audio();if(!(key&240)||(hit&240))held=0;else held++;
 if(mode==10){
  if(hit&B)mode=0;
  else if((hit&LEFT)&&licensePage)licensePage--;
  else if((hit&RIGHT)&&*licenseAt(licensePage+1))licensePage++;
  changed=hit;
 }
 else if(mode==0&&(hit&4)){licensePage=0;mode=10;changed=1;}
 else if(mode==0){if(hit&L){slot=(slot+2)%3;changed=1;}if(hit&R){slot=(slot+1)%3;changed=1;}if(hit&A){start_game();changed=1;}else if(hit&B&&saved()){start_game();save(1);changed=1;}}
 else if(mode==2||mode==3){if(hit&(A|B)){if(hit&A&&*page(message,pg+1))pg++;else if(mode==3){map=checkpoint;px=cpX;py=cpY;hp=X->hp;gold/=2;mode=1;}else finish_dialog();changed=1;}}
 else if(mode==5||mode==6){if(hit&(A|B)){mode=mode==5?0:1;changed=1;}}
 else if(mode==4){if(hit&L){slot=(slot+2)%3;changed=1;}if(hit&R){slot=(slot+1)%3;changed=1;}if(hit&START){save(0);effect(9);mode=6;changed=1;}else if(hit&B){mode=1;changed=1;}}
 else if(mode==7){
  if(hit&(A|B)){
   const Event2*e=&X->event[eventIndex];int success=1;
   if(hit&A){int bonus=0;for(int i=0;i<16;i++)if(items[i]&&X->item[i].kind==2&&X->item[i].power>bonus)bonus=X->item[i].power;
    int harm=X->attack+bonus;enemy=enemy>harm?enemy-harm:0;effect(4);
   }else{success=0;for(int i=0;i<16;i++)if(medicine(i)){success=1;break;}}
   if(success){if(!enemy){effect(7);coins(e->price);grant(e->give);if(!encounter)completed(eventIndex);show(G->event[eventIndex].text,2);}
    else if(hp<=e->atk){hp=0;effect(5);show(X->loseText,3);}else hp-=e->atk;changed=1;}
  }
 }
 else if(mode==8||mode==9){
  int shop=mode==8;const Event2* e=&X->event[eventIndex];
  if(hit&B){mode=1;changed=1;}
  else if(hit&UP){effect(8);if(pick)pick--;changed=1;}
  else if(hit&DOWN){effect(8);if(shop?pick+1<e->n:own(pick+1)>=0)pick++;changed=1;}
  else if(hit&A){
   if(shop){int i=e->sell[pick];if(i<16&&gold>=X->item[i].price&&items[i]<99){gold-=X->item[i].price;grant(i);effect(6);show(bought,2);}else show(fail_buy,2);afterMsg=8;}
   else show(medicine(own(pick))?recovered:no_item,2);
   changed=1;
  }
 }
 else if(hit&L){mute^=1;changed=1;}
 else if(hit&START){mode=4;changed=1;}
 else if((hit&B)&&HAS2){mode=9;pick=0;changed=1;}
 else if(hit&A){int dx=face==0?-1:face==1?1:0,dy=face==2?-1:face==3?1:0;int i=event_at(px+dx,py+dy);if(i<0)i=event_at(px,py);if(i>=0){fire(i);changed=1;}}
 else if((key&240)&&((hit&240)||!(held%12))){int dx=0,dy=0;if(key&LEFT){dx=-1;face=0;}else if(key&RIGHT){dx=1;face=1;}else if(key&UP){dy=-1;face=2;}else{dy=1;face=3;}
 int x=px+dx,y=py+dy,t=cell(x,y),i=event_at(x,y);if(i>=0&&G->event[i].kind==4&&condition(&G->event[i]))fire(i);else if(t>=0&&t<G->tiles&&!G->solid[t]&&(i<0||G->event[i].sprite==255||((G->event[i].kind==3||G->event[i].kind==7)&&done[i]))){px=x;py=y;anim^=1;walks++;if(HAS2){const Rule2*r=&X->rule[map];if(r->encounter<G->events&&r->stepRate&&walks%r->stepRate==0&&G->event[r->encounter].kind==7)fight(r->encounter,1);}}changed=1;}
 unsigned motion=advance();
 if(motion){
  int idx=mode==0?(HAS2?X->titleArt:G->hero):mode==7?G->event[eventIndex].sprite:255;
  if(mode==1)changed=1;
  if(!changed && idx<TILES && (motion&(1u<<idx))){
   int y=mode==0?7:15;
   rect(112,y,16,16,RGB(31,31,26));tile(112,y,idx,1);present();
  }
 }
 if(changed){draw();present();}
 }
}
