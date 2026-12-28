// Local practice boards and move review. No network access or match mutations.
window.PareTable = (() => {
  'use strict';
  const book = {"reversi":["h311wg363dcycqy8ixpv","nqanqd4uqnd9wwqpmm5n","cuylpg33d7pi9v4ph0jb","pm0vch1rwngr86hpmjld","h0cxpd8wz7fth8ze4s4h","bdzxhd9yuh5l7sylpkj4","e8ihzdx4gzdvq6pe21eo","h2vs4fzt1ce6qzznolxq","gxf6nfzt6hh2ld8e8hpv","8jcwyh1rwzds2t8plzpv","pmldhbe0cqcx4a4ctbj6","jvrqnpld85p9hshd92j5","bv7vdp6w14pm26mpmm7u","pkt8mgn9xhdacv4gxe0g","e8dhzgrf6pokf3dcyvhy","lafgwmgafhltxogd9rv4","pmms6mnp24mr4eyonvs4","d128ngytszgzanw8eewn","izfnnpif6eltia5ldh5t","cv726lpqddpm2t4p6uqz","cc2mglielpon28vpmfxp","ctbswfrsfqfoek8g28zg","pm2sdp9slme2vzv79epv","l6w28mryomo7g1dpm2t4","pmc3hlebpzoik6dok3xp","ozaomle1lpmrjlmonwmh","pmjnnp6vs4mo6jhod2hw","e888xcyy44e6tpzgmn28","7ldhzp7e1we7yb7ctb7v","e7nz8ldds8li4hqms4hy","pmmwn86ecne3gohcyds4","p5lunlsnzwmgb18pmmsl","ctgs5h2o3e83xnqpmn13","pemfelcynnmchpzpmkj4","erhxqfzsnwe4plqpmjld","8j4hzpb8xep5memcxemh","h2uagoblxgd6efpdabt7","lhexqmcsm7p9f4do7g7v","ld718mf63qldhcqmn28z","p4s1hobsnqcxbj58huxq","8jc4gdac4cfp488cyy4h","cte27liek7oob8p4qsfo","pmcnypl3d5mmfodd9rud","plqzze8db4e4kqyltqj7","cxtjhdx4z5drnlngy13q","h17umgmg7y8ixhp84b8z","pmlqwmgb14pkt84p633d","ctj4hfof3qfpohqe4as2","pmms6e3gb8mrzdgpmhws","h23udoiuadocxqzdgnwn","pmmmeok785gnu4hcuv88","2dhyvmqa3mmcd8vmryvg","plq8zdx4hzd6joqcv525","jx1onok8wnobduegm5pw","lcxqzp5bt8lif4djvrj4","cu64dfz8z5foez8h2zzz","kqaeqlppt8okj1donw1m","kewm8plcv8obdyz831en","pmmzxok3xggnam4ctbj6","p5uxqfnkjecxogze8j4h","747v5g4g24fp4eqh33dh","drhueobt5zp65zzmll3g","cn4sw5kt6hoizfqpm0a4","h31odgnaene78wzg42mc","pl2syp9opyls3pvphfpv","grnmgfrnd4gxdfm74cxq","pkrk8e8ixnfrs3ne6tiu","cyy4hmfgme4dplnp66nt","pmg24847nyoobt7pioxp","gfjonoknwwpm7a4o7gb7","pmmsvmb0cegqduqcxok2","h2r5mh2m8qg126hh30vh","8dx5nobsz8fpoj8glqzz","h33dhpmejddrhs4mq9vv","plrt8lpqfhgyooed4unm","h33ddpm2s4lcxjvpajyv","h32t6ldh5xo99gzltijv","5oguhmgpt8mcxohp7dez","49z5qo8uueph5cems1z3","ctccdpkt1dmgl6opldhx","cte25obt5xmqu6nlia4h","nq8yzcuqfeg36j88333d","847s4gymfegxyshftj4h","ctj4go8ooglpzqypmgv4","pmjlhoklxhe4pv7cyt8x","plnfqo97sed64fmdsqez","49xp4gptpvpl85yp5mgv","h33dho7laeph5jw74cx7","cv5j8g0mungm66hbdz5z","p5jyvcyy1elhaekpb8zx","h2zcqo7g8vokj17pmk1v","8fp17g0nlhg14hn4pivh","pmhwmpldgzobt6hcpds4","h2t5monzfed5ah5e6tzz","pmlcq8j2q5g0ndhpmkj2","cuayz7h5jepidaze8ib7","ik71he78t8dtbjhcyy0n","h30vhcyy1ed4zzzdac5h","pmefppl3cppb3nzlep15","d9jeqmcwwqe313edaemf","49ynqmganmli4ewplb8e","pmmywok8qmg0ih4h2yld","p5madp61fqooeezdx33b","pitj8lq4s8ltvshgvgb6","e8j4ho8m8nfzsnqct8zz","cr7sdg363hgz8dhe4s0z","4ffnwp9z8qmqt1zdtbj8","gto6noog18lq5d8picno","o1ivdphfpvmb33mltyb6","iif6lo80a8phk7zobe27","cxzfjpb3ogmmhxdpm2t4","ld7opocigyphcave80jv","plblhgrnchg4unzh0cnl","5o6oppi9hmmqa27o947v","d7sywdvupwon6oqpiud6","cnkt8h1rwngm5wwe8hpw","jxlxfpi9cmlh4t4mmunn","oy4b8e8j4efrs3ectfqw","2ugvhgnfk8dx4agcydsd","pmmv5gm65ngxzd5pmdhy"],"gomoku-osego":["anhi000ipj683xuikyfr","0ms4i0ms9r0f6u000ik9","1wmi003tef92j600053u","0y66s5r58s0izfu0000o","8tpvi1l49r1h5mo8bybr","4o1pr000ix66m00kvs4i","jxly9ccipo3dx8r0ms6r","hoyb99k95i0izfr0dxcs","01b9rnewrr3didi00000","3rkdi0y6c22t90iicukr","01pbk0a4o60izh94quy0","0f7b901au02rlkf8uxvk","0000rafwl08gm4j09ai0","03xr000v3f66vji00029","0a66s003ir3q0or0beiu","0bji05wq1o0ljs05p159","00i4i40zm0hm44pn9zhx","0bo8j23xx62qq900btbf","00000003wk3di002uik9","0014i1xm3368vif00170","h3dp90057i681694r533","03w29000590izfr23zgi","00000000daerk90003di","3l3sj5rz7r0j30ih3dia","h33f03sp9r1h90000f6r","2uiqb5vs9r0izmi005ai","00uxr000590j9ki0001r","000000ms9r685p90be29","0004i0ms9rhm3dj00009","06k91c19qx93rdr01a9l","5p1mk02liuik92i019kb","4fk936uxxi0uxvi00006","afwfu2jel33djor0jbai","c8g5rh9lk00izg49jb2e","7lf6t8r5sj9fror003if","h5mi94gvgr0jfr0h6wmn","h33y28uxu33g1i06pqk9","0004i0ym300izg92uiox","8jor6000593di0000vi0","00k90019xi0j9k9003do","5p4i3pc060ndn4i2uxr9","8jjpi0msnj0izfr5p14o","0000003vnb92j4i0004i","7nwmi0yi6p0ghnc019or","023xr0qq2392kt90uemi","002000y6c12qr501wj4i","n6i08j7c3s0j1bd22o6r","0a67i2057i0izfrf6r0i","07llr00059680k90qpw9","8jyvr6n7fk2qr698ncdi","1wcdr1xws00j2tf12ar0","brkdi2uipr0j292015o1","000062ybe9hp1q900000","10qgf8kfwi0gjorh33u9","0004i60pechm2t9019mi","0000gh33ir0iztr0r08r","0wwmo014n94bo6r633di","0000s2uj30hm67a6flyi","be3i98ndn90ja5007ldi","1x8l00mxc00j14r01aot","0y7b90057i0izmo5p1br","0y6700a4o90j3001wft9","0000000059hm690n3sos","0ygb907ljr0izh0001q9","8jjor5p19s2qqhr00uds","8ne2d6bwrr6489r00429","00000001u02qq91001ot","0ber0019pihjkt9000di","003di00aa32r52900000","0ylrm000pi0izyf7ldi9","afwml019qrjtt930014i","2uly332jo00ui4j0y6k9","0y66r00fc00izh907lxt","c1p6s00au00j0mt10pbr","0052920ke90wwr027qfr","0msor002yi1h5mi00uir","0000r0z0pi0izg900uk9","5qaos5p19u0izt96gvi0","001p909ju6hm3di07ldn","00f6rh6wrr0izn2eb3yf","i6btf5x0k13owaji5avi","03sr0000591jp4ih766r","h33di001u05lik900529","2ujorh37193dn90i2udi","jygdk6pqyi3a6rr6pr0o","01yvl5t43093e2r5ph1i","8vdd16q9611tfkf07li0","003g9afxw90izg00004i","h5ror020da0izfs023za","hbktr510pna12tt0052j","04sh98jz0s68gxy8xkrl","6cnt92uzyi0izfr8jjq9","07xdj114s90hrmb0rf8z","0zgwb27vgj0udjk0yovr","27r1i08x590izfs08uxx","00fr1kvsnf2qt905p1i0","ms4i000fpl3dx6r92jnf","07qfu0006k0gsr0042y0","16r032uz2066spi1wcef","206kr1wd300jz919hqfr","019r00019r0jg4i00w29","3l3rs0mvna0izmr5rkb1","27qfsi1jvf3owr09ht90","07lou00uja68fr6hb16r","000kr02jn9jih290cnmi","00003a4ju0680kfhqaor","0000o019pj0jemi02j4i","003di000590izi00ca50","0d14o8jk7t68603h5n4r","0000003su03di798fr79","5sv001ws3092j4o00b29","2j4ox0bo9y0izg903svr","000000480xjtt9306btu","3wlxu003wi6ji1k03nvi","0y66r000590haor0y9lr","8nrkj000590fa5b08fvi","19k900n2e90izfr04n29","00f7007ljo0izfr00f79","01i6r04p9r681p6005kc","000001wcix0hvji0mtt9"],"morris":["04x77000p2","bs0md003up","n71sk0045e","2l9dm001x2","lq6wj004xv","bml6l004r1","miudm004y1","anwoj000ol","jvk0e003xy","nfw54001gj","4rl1p002tr","adcyt003e7","0zv0b001mo","2s1m000092","80ytj000c5","di246001xf","an3mb001wc","6azrr003h6","i2p4o000er","btrf6001qh","isypn000bl","0quk9004eb","2p9ru001nk","h8c0t001bh","2xhzb0024j","my20i0047g","9midj004ji","ed89n000rt","c0xvn002dg","aimo80022d","m3hnx000er","hu8x9002b6","boak4003kj","920ov004w7","b9g5t001fv","fudsn0014w","gnwo9003ea","c9z530016j","bf37d003im","6se4o004ki","a7z4k000vt","0qs8s004iz","ie8br002uo","1ab3b00021","21t97000n3","lnier0001u","5gbaq001wv","h3z9r001ss","89jq3002na","mgbdm002xa","nkdcp000ml","a0pbq0022f","n6408003o9","0ebc800479","9iflx001qa","8ddg800093","7qfy20049i","hgtyc003g0","2ex9j003lk","j5lli001x8","5x3zq00453","2bj4w003se","kdb1q003ha","24o6v000ai","10qgt00164","ikuiw004bk","04gth0000s","bn8u5003zv","2ysf8003sx","mtffz00015","8fy04000zb","73e2o001jf","1lz1s002ub","kbahv0022f","jfrdx0045v","g4zsi001t9","dloor0010v","8b7vo001zj","6q6sl000pi","9usiw000iw","kpx98000dg","hktkr0001c","1xngr00098","k7rzp001ra","0aurg00003","637vp000n3","isltn0043r","99rfj0021d","5zo90002aj","32wpc002e0","i6cr000155","kft4o003e0","7t78a000aw","eb3zl0042a","a8hvb002zl","a9egb0030t","5wrxg003yi","4v4o8002o3","6f2g7000xj","f2m6c000fy","ktuee003xx","oi9ni002za","2w6wa001r8","gmsr8001ga","nm51j000nl","i2dg7000h1","29lir004da","0ykzd0010e","g7bjz002aj","9fw33003s9","nr8fv0004u","kxr0z000ja","2ys570038w","ly8j9004vo","h9uqu0024i","bc97d000hb","bwmx4003hy","k58nr004dw","h8l5x001x8","01gt4004n1"]};
  // Additional practice positions use the same daily rotation as the original set.
  book['morris-1']=["048ks001i0","h43030041o","0jemr003fj","206vi0014l","1yvpo001ta","icnmo00059","1zr2i0006u","327er000or","0msos0008r","1kz6r003di","000ba000dn","00ufx001p6","20kal00002","8r52u0000x","hc1or00070","4zaor0002a","32a4l0001i","001pc0022b","5p7bb001os","00nt9003tb","6gwkg000bc","24cz000029","00jou001t9","8jovi003kb","01ovi000xx","7c3r0000rf","0yos90014t","2x5no0014i","0290i00172","01ait00002","b9gcu0002s","314i00004j","i1jvi0001l","0ygbk00229","6rvr300195","323zi003fw","5wsor000aj","ektpx003di","27qi2001p9","25not002di","h5uyi0000w","hap2c00009","0y66t000eo","h5cgb00003","019ou001k9","003ul001te","2x4i00000f","1zat9000ki","8k01900002","1l3e00000t","0zj5200003","8m4060025f","2afr000029","2j53200003","5r6si003fu","3di1a000dk","2jjr2000ux","e90e00006w","0ca50001p9","008t9000n0","jxw310008q","h3r7b0000r","5phr000029","5p9rs003r5","5qatd00002","03w90003rr","5p66t001w0","8jk430004i","07pc60006r","ag1610000i","2v1br004h3","0qodi0000f","8jk060004l","0yilr0022b","207ga003di","07lhi0004r","0bf0t000da","02mms00001","92j4i00021","35x0l00002","5p2t9002v0","0i529003r0","00ah30000t","3hb9z00000","32679003di","hh0ki0004j","jxnmo0000f","529pi001i0","5rpc20005i","h33ke0001l","5stti0014n","9a7w90004i","000y9001ta","h3jw20029f","02kv300169","8jsbr0000i","8jyw00022r","00uxr000ak","4rdi90022r","8r8nf00000","earr00003t","23zw000010","0e2xr003ft","044w500003","325r00004r","205ii0015c","07lov003fx","hekte00003","1wuxu001t9","evgdl00000","6ylut0000r","28kvj003di","54w800000r","0yorr001i0","9a4i10001k","03wg600001","2jems00076","0nawf00000","60j50001or","5qap2002ao"];
  book['morris-2']=["02jq9001pa","lgvi60014j","04o79000ki","240k900070","hr593000h9","nu529003di","00a4j000j0","66s59000iu","0yai0003z0","000bc001tr","0jer600003","0msh9000ka","i290000229","0y6r2000m9","03w2b000p0","689k9003u7","0mscu000or","h6wfr000mz","1whuu003ea","20uf000009","10pi200059","1whhb00010","1x1p0000dl","6c8k90000s","005o3000e0","3di0800003","e8kti002tb","f6rdi003fr","f6utt000w9","026000001l","0o6ri0004j","0052w0002r","h9xu2000dr","h5nfr0000s","60ikd003di","0mvia0004l","02j9r000bc","1wrk900024","6ndji00029","hnhg90014l","07ll8001ta","4qw3s00001","i7lu60014r","5sue3003di","0ra990004r","000gk0001r","6ylr0001q9","19kmj003f0","02j4m001bf","01che000di","08vvi001ot","5phml003di","00akc0002r","kwokf0008c","0ygjr0004i","1wcgi003f3","0014k000c3","07mos000dj","1xnr0003hi","25pvi004dr","f6wn000150","5p68u001or","hehg0003f3","2j88300070","023xv0001o","1xbt9000h1","1zpvl00070","07mlr0000s","07mlt000r1","1wclu003dj","0izg7003i3","080kc00049","00ug9000os","0053r0022s","ico00000kf","k05300004l","h4d0i0014l","0e0xs00001","0052c0018f","08w2a0001j","003fz000kc","3i75g001fs","0nt900014j","i2j7b00000","0bf6v004i0","0j15500229","6rzii0004i","28hh9003dr","hehfy000dr","0mx6r003ls","0nrkf000ki","0o1r20001l","h342g00009","1wg7i00003","1wmir003fu","0befu0001x","005g9000bi","1ygos003xs","1ttfz000ou","03w3f003f9","h3di2000r1","htp5000070","6ynfr00006","8mmi8000l9","1wdii000r1","h3ir2001ot","02ktc001k9","5qci0003dr","5p2a90000s","0y7dk000fr","i1jox0000s","0bhfv003r0","jxm0l0014i","1wrp1003r9","1z0xu00009","h3bt9003ki","03j00003ka","012u00002b","02jqc0000x","0nmor001ta"];
  book['reversi-1']=["gznlhd9xhvgyjhpdwkt1","ctbq7aamfmdst6aix6qz","daahmh2h5pp77npma1z7","kerk5mf66qmmwmap9f5o","o2sz7mfbm775z5mpmgvh","csy9ypmh8ymgqfqlsnvu","e8ijufswzvg0vug7zzpv","pmcooe6oqmg30umcpy12","cc66qe8ihzg3ldhcv3ni","cto3qft225d8nj575hfj","chz5moo1m3pi9heo8tsw","h2qpve6k1edrshzp5h5m","hse7vpaoqmpip8pmcayv","glvzig12k8fthcme35wn","pkc6ldvv8mcx523cv0cz","46lb7lpzxolegmgldaoq","pfzcjg31hmgn9wqfoewl","lbixap79h7h2wfgdvqa4","i0p4hp66nzoczfhe7xnm","ltndag0ht4h2hfmh2fqu","cunm7gylwmd9yoop766p","bowwnp6z6ne79je78aon","pmcwyh1mhve2w14d97em","leib7lelwzo8zzypmjb7","9yuogo8pm7ooc6g7h0k7","ctbk3d88ffftihxojemh","o7fh4pmld2gxx48lt6ju","pmmaglgzszmoazzldsld","ij48smrk8ppm0hmd60ud","cyy1vd4uv8fzutqphako","1flwtobsmhlq4zqob8zy","pkpvhpmaoq4pefm5n4ud","49zenpatjwls5cn82zzq","cwp25lh6h8fpnd8h2zqz","72dzzpiem7mnqzpdaajw","pmms8ok3up8janyc6tj5","l73oph2hfggxtq0ctbmf","pkt1vp5mgvob8q5491f5","h31nzgml5wfyyfqiiayv","ebvs5cyldg87y8me2vs4","lekj7aynzye80hsnmgvh","8ho6efzsz8g4146h147v","iiblve6u6qp9ncqgqe28","pkt7up9zepmrdb4e7ixj","pe7b6mmhfdp5mevoctjv","ozp17lijf1mnrgvo7ezy","8jguddrijy8i1opg4s44","48mhz8e1leloek5d5a4h","1vfqqctbm4fz8d7fpkiy","pkrgvh1lddplzfdpm33e","d9mvhe78q5ctiwkp5vh8","ou5wme3cqvlem88jgvh2","plqqhd6jh8fth86h2hf5","pmcwxmn1gumnp7vls0a4","csecfp5udhcv5zze8ijv","h2h5mph21eeu0xq8jg7v","h2t5qfyyt5gyt7zctvb2","o5ewye8fq7pl7uphzrk8","pmh6qp7anxmqnfoh2r3d","bw6hzonwmdpm2svpmhdp","8jg7vh2ek4d5zzmctbmh","pm226fs780g4q8ye8d6p","cy8qzcunxnlh86hdx6av","pmma8li4azlhp28ltlni","pjoqloko46ok8xectbrd","ctd4h82w1ve7y7v79pb8","lcik4lsiwyjhrd7pmh6j","1fgm8p70cekip3d8izfq","ct8foo9a1zoo1ompm1gh","74b23h31eqdtbmgh2xty","545s4p9sfmg0gadfsyvg","plskopiexcon4shctvs5","ctdah86u3hcxmsbo7x6q","h30uofpkqyon73h8jezw","craldh1cxqftived59ub","ow24zleblemb8sep63uk","ctdgvpkt8vomm8vnxbmx","h2wlng36j5p5rh37jus5","o7dswd4wywinl3epmik8","cyy8vh16qvfnwk41w36q","pmhqwlovaeocneq1fd7u","kzexllsj3mp5madkiwwn","oo36ppm2m4mqah4mq6p5","da1t1fswxpg12pzh30k8","pmhnyobnevob7ld7lddh","6yh8we821epldahmgnwm","plnm4mewjdo7fgupapem","kv3xqobszzp9s4dchvs4","pm2bvlpksdmevumm050y","plsezmctjhctvz8cxecc","cywfg87z6gphdzxcv0k8","ctgv7ojupzdadyvo9u3d","h30ublq4z8pik8v79emf","8jhzzo986b5kvszlcv7v","8jgtve2wldmrz8ypmhvv","cv3uooknlqlijeylds4c","o1ivemqrchpid7weq8uq","ct6qpe8ib2ctvshbds4h","pm2t4p61opfs28yh2ue4","dac6pe74b7axf5vcxtnm","h2hddg4b1wgxz5ycyntg","ax9gzcxewvfswfqe8hzz","dhxhzg4g1efzt88af7oj","p333dpatlopiucypm5cc","pmfhlcx4hlcxqd88jhvh","pgzfqp66h4pamep8fkt6","pmhxae7y145klcg8hnem","8h7a4glz5mpiu3qod14h","p5mgvjglauiu8evgxsoq","i75wpmrtlqmn218pmjem","8j9k8h1rgwg0mz8daagh","49ub8cxq6n78nlq5p04h","05rk8e8j4hgnfjee8d84","ctj3dp7146fpo3gdab8r","8jht8e4am8g14hp75hzm","h2vsvcj7nze4fh0lgqfq","9yh8zpmht7mryv7ml7ld","cte18p2dselgrwqp7d18","826nn5n7b4e80hmph0em","lcwx4kf65ypb3qymryv9"];
  book['reversi-2']=["daahmh2h5pp6shmmotij","dads74e1npdrym7lpr4p","k47swphalhp61ogpjjk7","2ua4gpl4z4cyy15aatt2","p1r9d4e28p7jyv7lelnf","pm2m4p6vz4omx5vaq5wz","ixkr5p9jz5o9a28ph0ud","9yuogo8pm4omday7hkt6","60qzzfzsznfnzt5gmldh","8jes8gz8cbpgx6dg11yz","o7g26pb7afgqds84y6gz","ph0awfnyawg0p8z8jeod","crcnycxejhdvmflpmdhz","crrukcrconcyy28mpx6q","cse10ltxnxp61oqpko6d","dpqfqo7elnds0cqlrs7w","8spuhphihze78qn9zd7y","25wmho7pudomn1cp61ek","pmm8zlguwmp5hfe2u8mg","pjyvcpldgypahs4e174a","9swfogrmeze3g28dt4yq","ev9hxftdzzokdse8hpv3","pmmyzp63uh82o5n5oiqs","imwwvmb3udp61md1w7b6","h2bj3fz85we87ahpmch7","btnchocik4pm2sxpmmfy","h31opd4pudloblm3rzma","pml3d5jefg1kdum78d5z","pmh7omfbmgpmf6gct96d","cxrxq2ewln8dvfdpmfk7","jxik7h2uwyph73cd9rud","bj25zcv5cqe3ga8fnuz7","e8iade7l6p4f9b4fn24r","lc9u8dx4hzcyy1dfnrk3","pm8qxmru3poog46ct3xd","gm2sa8jhfhds7sxe4qfb","36jb4pl6hvg0gadfsyvg","da5m4ok2fgpipb4pm1n1","h2wlng36jep9k838hl7u","cywfg87jzmpgysce88fk","6ry88oogatoms45o8pld","levt8lflveoo0uno5hfo","pmn1wjrzyzdtbledu613","bayvdp9u4dmfbmgp8kp9","l9hpxda28ocxqd88jhvh","5k6ce4ovzwo97lhh2nwj","6myldfrk5ugmfqjd4pvh","3bjyvpkrwvmg64djw28z","kgfhylijgxlecd42ttzm","cot1qh3115dwplepcv7w","454s5p5wdhmq3pve8idf","nzjwooaya8obo6gltshg","fnt8mh17avix5xmpmcx3","2uik7o7g8vobixn82joe","daemb8j5fqlsm8wctcbl","hk8pwp5fpvh17ad7rgvh","g8o1fh2hfph2wfm5km4h","05mzmpieznmgaz5pmm7w","dac3hd66ob7fvyzplrs9","jo6k8ltsevld71hltk23","iq0j482y1yd9q7y8jg7w","h2t88jm2jhpl35nawxgt","60b1ve7wxgok3xdpm2nm","pg14cpaps48f6gvo7ea4","pjonpo8pm6lpzsxpegb1","pm0b8e8ixhg0mrqe8hka","ldhzzh2f6mont6djqld4","iiayvcusooijra5766n8","lcx6qomwzrpayv7d4lnm","cyo4xdacb7gqzzugq7b8","49sa47vb878jjh84acdh","cc5zld5z84e7xqwd73pu","ep3a5fz644p6vsypmfqz","iijywmcfhm79f47pko1u","1mgvdo7puhldh7wo80jh","257a4patlelgtcno7qfq","8jf5zbcpungnsyzpmkj4","e6ojve8jz0lsrhx4ads5","91jom1jjh4o7ga3phj4h","fnuvdg0hembcb8ioccmy","pmn1hcxohuctrj2h2awd","e8k8rocrvdlcts5e6kzz","li9b2mbnz5pko5jpmkg4","csiz8oogvh79rxpawzoa","l9z5mpgvyy8jjmhctvs2","a97vaokduho7zt4pm2ps","8hmfl8jc3ld8pnno7b5m","lgpomlhw1de6s2lpmn0a","o765go8podpk8yv8e9u7","8h0gyoobt778kfd8dunl","pjefomln13ltxoditsem","e8idhdac6qd6ek7h2fr1","pmcnyjhupxmq9uppmde7","p3ihylob24mgfk84sr9d","9y74flq34emnslhe8kpv","d1j4fltdat833decth0q","j66lzmmluelpplmo8pvh","ctbt0d9ht6e4emhgrpb8","fkrk6fp9jugn9umcmaen","o1sybcyt1ddvq6gpmfh7","f1lahomoce5kqwn4qsoq","ctbt8ldccmldc1d5nd38","ct147ok3xdits44o7g9a","8injxg0iavfz8zo8fik8","4wu56cyya8h1e154bloq","mxys55jhxemnt28mrruc","hjvey82j1vp9f6fmmx6h","bd28v783age4k8m8jfqz","dlnfmp9f3dmmdzpd0tj0","556hz5jhcee2qqqc73wn","8bcbvb9hq5cyiwnax528","fn8wkojconfsyld4ow28","jg9j3mrz8zivh5v4diud","guqztg12lh5ojeqcv5ph","0sem3oitt8p5mgvphddg","drk8vlhk6ioby85ocww4","e4szxmcs3hmgpnzld0d2","hgqcjpkrd4e45ld5n7a4","pksyvmbj14mb7suph149","cjnw774puppi9xaocb26"];
  const titles = {reversi:'オセロ', 'gomoku-osego':'五目オセ碁',morris:'モリス'};
  const day = () => Math.floor((Date.now()+32400000)/86400000);
  const dateLabel = d => { const t=new Date(d*86400000);return (t.getUTCMonth()+1)+'月'+t.getUTCDate()+'日' };
  function read(key,fallback){try{return JSON.parse(localStorage.getItem('pare-table-'+key))??fallback}catch{return fallback}}
  function save(key,value){try{localStorage.setItem('pare-table-'+key,JSON.stringify(value));return true}catch{return false}}
  const sq = i => 'ABCDEFGH'[i%8]+(1+(i>>3));
  const tally = b => [1,2].map(p=>b.filter(v=>v===p).length);
  function node(tag,cls,text){
    const el=document.createElement(tag);el.className=cls;
    if(text!=null)el.textContent=text;return el;
  }
  function button(cls,text,fn){
    const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
  }
  function panel(title,kicker){
    const el=node('dialog','pt-dialog');
    el.setAttribute('aria-label',title);
    const head=node('div','pt-head'),label=node('div','');
    label.append(node('small','',kicker),node('h2','',title));
    head.append(label,button('pt-close','閉じる',()=>el.close()));el.append(head);
    el.addEventListener('close',()=>el.remove(),{once:true});
    document.body.append(el);
    return el;
  }
  // Four base-36 blocks encode a square board. The last Morris block contains 8 points.
  function unpack(game,d,pos){
    const list=book[game],raw=list[d%list.length].match(/.{5}/g).map((v,i)=>
      parseInt(v,36).toString(3).padStart(pos&&i===1?8:16,'0')).join('').split('').map(Number);
    const spin=Math.floor(d/list.length)%8,edge=pos?6:7;
    return raw.map((_,i)=>{
      let [x,y]=pos?pos[i]:[i%8,i>>3];
      if(spin&1)x=edge-x;if(spin&2)y=edge-y;if(spin&4)[x,y]=[y,x];
      return raw[pos?pos.findIndex(c=>c[0]===x&&c[1]===y):8*y+x];
    });
  }
  function draw(root,game,b,marks=[],pick,info={}){
    const pos=info.pos;
    root.className='pt-board pt-'+game;
    root.replaceChildren();
    if(pos){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','-0.6 -0.6 7.2 7.2');
      svg.setAttribute('aria-hidden','true');
      for(const m of info.lines){
        let ln=document.createElementNS(svg.namespaceURI,'polyline');
        ln.setAttribute('points',m.map(i=>pos[i].join(',')).join(' '));
        if(m.every(v=>marks.includes(v)))ln.setAttribute('class','pt-lit');
        svg.append(ln);
      }
      root.append(svg);
    }
    b.forEach((v,i)=>{
      const on=pick&&!v&&(!info.legal||info.legal.includes(i));
      const cell=on?button('pt-square','',()=>pick(i)):node('span','pt-square');
      if(pos){
        const [x,y]=pos[i];cell.style.left=(x+.6)/7.2*100+'%';cell.style.top=(y+.6)/7.2*100+'%';
      }
      if(marks.includes(i))cell.classList.add('pt-marked');
      if(i===info.last)cell.classList.add('pt-last');
      if(v)cell.append(node('i',v===1?'pt-stone pt-b':'pt-stone pt-w'));
      cell.setAttribute('aria-label',(pos?'ABCDEFG'[pos[i][0]]+(7-pos[i][1]):sq(i))+' '+(['空き','黒','白'][v]));
      root.append(cell);
    });
  }
  function review(game,frames,opts={}){
    let n=frames.length-1,i=n;
    const el=panel('一手ずつ振り返る',titles[game]+'　／　全'+n+'手');
    const root=node('div',''),label=node('p','pt-msg'),slide=node('input','pt-range');
    label.setAttribute('aria-live','polite');slide.type='range';slide.min=0;slide.max=n;
    slide.setAttribute('aria-label','手数');slide.oninput=()=>jump(+slide.value);
    const buttons=node('div','pt-step');
    const keys=[['初手前',()=>0],['前の手',()=>i-1],['次の手',()=>i+1],['最後',()=>n]]
      .map(([name,go])=>button('pt-nav',name,()=>jump(go())));
    function jump(k){
      i=Math.max(0,Math.min(n,k));const frame=frames[i];slide.value=i;
      draw(root,game,frame.b,frame.marks,undefined,{...opts,last:frame.last});
      label.textContent=i?i+'手目　'+frame.text:'対局開始';
      keys.forEach((key,j)=>key.disabled=j<2?i===0:i===n);
    }
    buttons.append(...keys);el.append(root,label,slide,buttons);
    jump(n);el.showModal();
  }
  function today(game,solve,opts={}){
    const btn=document.querySelector('[data-today]');
    const solved=g=>read('days-'+g,[]);
    function refresh(){
      const days=solved(game),done=days.includes(day());
      (btn.querySelector('[data-day-label]')||btn).textContent=done?'今日の一手　✓':'今日の一手';
      btn.classList.toggle('pt-done',done);
    }
    refresh();window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
    btn.addEventListener('click',()=>{
      const d=day(),names=['かんたん','ふつう','むずかしい'];
      const preference='difficulty-'+game,record='levels-'+game;
      const saved=opts.levels?read(preference,0):0;
      let level=[0,1,2].includes(saved)?saved:0,board,question;
      const task=node('p','pt-task'),buttons=[];
      const el=panel('今日の一手',dateLabel(d)+'　／　'+titles[game]);
      const root=node('div',''),msg=node('p','pt-msg'),row=node('div','pt-tools'),days=solved(game);
      const note=node('p','pt-note');
      // Older clear records refer to the original (easy) puzzle.
      function cleared(){
        const prev=read(record,null);
        return prev?.day===d?prev.mask:days.includes(d)?1:0;
      }
      let mask=cleared();
      const replay=button('pt-nav','もう一度',reset),hint=button('pt-nav','ヒント',()=>msg.textContent=question.hint);
      const next=button('pt-main',opts.backLabel||(game==='morris'?'戻る':'対局に戻る'),()=>el.close());
      msg.setAttribute('aria-live','polite');
      function progress(){
        const count=Object.keys(titles).filter(g=>g===game?days.includes(d):solved(g).includes(d)).length;
        buttons.forEach((b,i)=>{
          const done=!!(mask&(1<<i));
          b.setAttribute('aria-pressed',String(level===i));
          b.setAttribute('aria-label',names[i]+(done?' クリア済み':''));
          b.classList.toggle('pt-cleared',done);
        });
        note.textContent=(mask&(1<<level)?'本日クリア　·　':'')+'今日の3作　'+count+' / 3　·　午前0時に更新';
      }
      function reset(){
        draw(root,game,board,[],choose,{...opts,legal:question.answers.map((a,i)=>a?i:-1)});
        msg.textContent=question.tip;row.replaceChildren(hint,next);progress();
      }
      function choose(i){
        const a=question.answers[i];if(!a)return;
        draw(root,game,a.b,a.marks,undefined,{...opts,last:i});
        msg.textContent=(a.ok?'正解！　':'惜しい！　')+a.text;
        if(a.ok){
          mask|=cleared()|(1<<level);
          if(opts.levels&&day()===d)save(record,{day:d,mask});
          if(!days.includes(d)){
            days.push(d);save('days-'+game,days.slice(-365));refresh();
          }
        }
        progress();row.replaceChildren(replay);
        if(!a.ok){
          row.append(button('pt-nav','答えを見る',()=>{
            const win=question.answers.findIndex(a=>a?.ok),answer=question.answers[win];draw(root,game,answer.b,answer.marks,undefined,{...opts,last:win});
            msg.textContent='正解の手　'+answer.text;row.replaceChildren(replay,next);replay.focus();
          }));
        }else{
          const other=Object.keys(titles).find(g=>g!==game&&!solved(g).includes(d));
          if(other&&opts.canLeave?.()!==false){
            const link=node('a','pt-nav',titles[other]+'へ');link.href='/'+other+'/#today';row.append(link);
          }
        }
        row.append(next);(a.ok?next:replay).focus();
      }
      function load(){
        board=unpack(level?game+'-'+level:game,d,opts.pos);
        question=solve(board,level);
        task.textContent=question.task;
        reset();
      }
      if(opts.levels){
        el.classList.add('pt-levels');
        const bar=node('div','pt-choice');
        bar.setAttribute('role','group');bar.setAttribute('aria-label','難易度');
        names.forEach((name,i)=>{
          const b=button('pt-nav',name,()=>{
            if(level===i)return;
            level=i;save(preference,i);load();
          });
          buttons.push(b);bar.append(b);
        });
        el.append(bar);
      }
      el.append(task,root,msg,row,note);load();el.showModal();
    });
    if(location.hash==='#today')setTimeout(()=>{if(btn.offsetWidth)btn.click()},0);
  }
  return {today,review,read,save,sq,tally};
})();
