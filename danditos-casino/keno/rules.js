/* Keno: pick 1 to 10 of 80 numbers, 20 are drawn. KENO[picks][hits] is what $1 pays in all. */
const KENO={1:{1:3.8},2:{1:1,2:9.5},3:{2:2.5,3:44},4:{2:1.5,3:6,4:120},5:{3:3,4:18,5:750},6:{3:2,4:6,5:60,6:2600},7:{3:1,4:4,5:20,6:200,7:10000},8:{4:3,5:12,6:80,7:1200,8:25000},9:{4:1,5:7,6:40,7:300,8:4000,9:100000},10:{0:3,5:4,6:18,7:120,8:800,9:8000,10:500000}};
const drawKeno=()=>mix(Array.from({length:80},(_,i)=>i+1)).slice(0,20),kenoPays=(n,h)=>KENO[n]?.[h]||0;
const choose_=(n,k)=>{let x=1;for(let i=0;i<k;i++)x*=(n-i)/(i+1);return x},kenoChance=(n,h)=>choose_(n,h)*choose_(80-n,20-h)/choose_(80,20);
