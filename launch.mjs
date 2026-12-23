import {server} from './server.mjs'
import {spawn} from 'node:child_process'
server.once('listening',()=>{
  console.log('Keep this window open during the demo. Press Ctrl+C to stop.')
  spawn('explorer.exe',['http://127.0.0.1:4317/'],{stdio:'ignore'}).on('error',()=>console.log('Open the link above in your browser.'))
})
server.on('error',e=>{
  console.error(e.code==='EADDRINUSE'?'Port 4317 is in use. If SentinelAI is already running, open http://127.0.0.1:4317/':e.message)
  process.exitCode=1
})
