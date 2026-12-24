/* Deposits stop at $100,000 a run, counted from your first deposit until you cash out or run out. Amounts are in cents.
   Inside the casino the lobby counts for every game together and tells each one what is left. */
const DEPOSIT_CAP=10000000;
const deposits={used:0,left:null,
 room(balance){if(this.left!=null)return this.left;if(!balance)this.used=0;return Math.max(0,DEPOSIT_CAP-this.used)},
 // why this deposit can't go through, or nothing if it can
 problem(c,balance){const room=this.room(balance),$=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
  if(!(c>0))return'Enter an amount of $0.01 or more';if(c<=room)return'';
  return room==DEPOSIT_CAP?`The most you can deposit is ${$(room)}`:room?`The limit is ${$(DEPOSIT_CAP)} a run. You can add ${$(room)} more`:`You have reached the ${$(DEPOSIT_CAP)} limit. Cash out to start a new run`},
 took(c){this.used+=c;if(this.left!=null)this.left-=c}};
addEventListener('message',e=>{if(parent!==window&&e.source===parent&&Number.isFinite(e.data?.left))deposits.left=e.data.left});
