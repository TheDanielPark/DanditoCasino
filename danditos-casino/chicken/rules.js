/* Chicken Crossing: 25 hidden slots, some with a car. Each lane uses one up, so every lane is a little riskier. Pays 98% of fair odds. */
const ROADS={easy:1,medium:3,hard:5,daredevil:10},lanesOf=k=>25-ROADS[k];
const crossPays=(k,n)=>{let x=.98;for(let i=0;i<n;i++)x*=(25-i)/(25-ROADS[k]-i);return x>=1000?Math.round(x):fix2(x)},laneRisk=(k,n)=>ROADS[k]/(25-n); // the risk of the next lane, after n crossed
const layRoad=k=>{const s=mix([...Array(25).keys()]),cars=new Set(s.slice(0,ROADS[k]));let n=0;while(!cars.has(n))n++;return n}; // how many lanes are safe
