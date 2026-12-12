.syntax unified
.cpu arm7tdmi
.arm
.section .start,"ax",%progbits
.global _start
_start: b reset
.space 156
.ascii "TILEATELIER "
.ascii "TATL"
.ascii "00"
.byte 0x96, 0, 0
.space 7
.byte 0,0,0,0
reset:
 mov r0,#0xd3
 msr cpsr_c,r0
 ldr sp,=0x03007f00
 ldr r0,=__bss_start
 ldr r1,=__bss_end
 mov r2,#0
1: cmp r0,r1
 strlo r2,[r0],#4
 blo 1b
 ldr r0,=game_main
 bx r0
