import { spawn, spawnSync } from "node:child_process";

/* Runs Python under whichever name this machine provides: macOS and Linux
   usually ship only `python3`, a standard Windows install only `python`. */
const CANDIDATES=["python3","python"];
const python=CANDIDATES.find(name=>spawnSync(name,["--version"],{stdio:"ignore"}).status===0);
if(!python){
  console.error(`No Python interpreter found; tried ${CANDIDATES.join(", ")}.`);
  process.exit(1);
}

const child=spawn(python,process.argv.slice(2),{stdio:"inherit"});
for(const signal of ["SIGINT","SIGTERM"]) process.on(signal,()=>child.kill(signal));
child.on("exit",(code,signal)=>process.exit(signal?1:code));
