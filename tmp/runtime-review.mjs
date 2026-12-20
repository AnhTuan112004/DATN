process.env.NODE_ENV='test'
const {createApp}=await import('../backend/src/app.js')
const {createServer}=await import('vite')
const api=createApp().listen(0,'127.0.0.1')
await new Promise(r=>api.once('listening',r))
const server=await createServer({root:'frontend',server:{host:'127.0.0.1',port:5198,proxy:{'/api':{target:'http://127.0.0.1:'+api.address().port}}}})
await server.listen()
for(const path of ['/','/careers','/kiosk','/src/App.tsx','/api/health','/api/users','/api/payrolls','/api/attendance','/api/kiosk/identify','/api/ai/chat','/api/auth/login']){
 const res=await fetch(server.resolvedUrls.local[0]+path.slice(1),path.includes('identify')||path.includes('chat')||path.includes('login')?{method:'POST',headers:{'content-type':'application/json'},body:'{}'}:{})
 console.log(path,res.status,res.headers.get('content-type'))
}
await server.close()
api.close()
process.exit(0)
