ENTRY(_start)
MEMORY { rom (rx) : ORIGIN = 0x08000000, LENGTH = 32K
         wram (rw) : ORIGIN = 0x02000000, LENGTH = 256K }
SECTIONS {
 .text : { KEEP(*(.start)) *(.text*) *(.rodata*) } > rom
 .bss (NOLOAD) : { . = ALIGN(4); __bss_start = .; *(.bss*) *(COMMON); . = ALIGN(4); __bss_end = .; } > wram
 /DISCARD/ : { *(.ARM.exidx*) *(.comment*) *(.note*) }
 __game = 0x08008000;
}
