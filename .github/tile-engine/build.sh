#!/bin/sh
# Node 20+, GNU Arm Embedded (tested with gcc 14.2). Build in a temporary directory.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
cp game.c start.s gba.ld latin.h "$tmp"
node - "$tmp" <<'JS'
global.window=global;
require('../../tile-atelier/font.js');
require('../../tile-atelier/adventure.js');
const arr=(type,key,data)=>'static const '+type+' '+key+'='+JSON.stringify(data).replaceAll('[','{').replaceAll(']','}')+';\n';
require('fs').writeFileSync(process.argv[2]+'/assets.h',
 arr('U16','letters[][16]',TILE_FONT.large)+arr('U16','joined[][2]',TILE_FONT.combined)+
 arr('U8','score[][74]',TileAdventure.melodies)+arr('U8','clips[][10][17]',TileAdventure.clips)+
 arr('U16','freq[]',Array.from({length:112},(_,i)=>Math.round(440*2**((i-69)/12))))+
 '#include "latin.h"\n');
JS
(
 cd "$tmp"
 arm-none-eabi-gcc -mcpu=arm7tdmi -mthumb-interwork -Os -ffreestanding -fno-builtin -fno-unwind-tables -nostdlib -Wl,-T,gba.ld start.s game.c -lgcc -o engine.elf
 arm-none-eabi-objcopy -O binary engine.elf engine.bin
)
node - "$tmp" <<'JS'
const fs=require('fs'),dest='../../tile-atelier/engine-data.js';
global.window=global;
require(dest);
const previous=Buffer.from(TILE_ENGINE_B64,'base64');
const next=fs.readFileSync(process.argv[2]+'/engine.bin');
if(next.length>32768||!next.slice(160,192).equals(previous.slice(160,192)))throw Error('Unexpected ROM layout');
previous.copy(next,4,4,160); // Keep the supplied cartridge boot data.
fs.writeFileSync(dest,"window.TILE_ENGINE_B64='"+next.toString('base64')+"';\n");
JS
