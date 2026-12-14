// Run from the repository root with FFMPEG_PATH pointing to FFmpeg with libx264.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';

const dir = 'frontend/public/media';
mkdirSync(dir, { recursive: true });
const images = ['team-concepts/wireframes', 'hrtech-demo/15-careers-portal', 'hrtech-demo/08-recruitment',
  'hrtech-demo/01-dashboard', 'hrtech-demo/07-people-analytics', 'team-concepts/engineering'].map(name =>
  'data:image/webp;base64,' + readFileSync('frontend/public/images/art-v1-6/' + name + '.webp').toString('base64'));
const fps = 24, seconds = 24, rate = 48000;
const music = Buffer.alloc(seconds * rate * 4);
const chords = [[50,57,61,64],[45,52,59,61],[47,54,57,62],[43,50,57,59],[50,57,61,66],[45,52,59,64],[43,50,57,59],[50,57,61,64]];
const wave = (note,t) => Math.sin(2*Math.PI*440*2**((note-69)/12)*t);
for (let i=0;i<seconds*rate;i++) {
  const t=i/rate;
  let sample=0;
  for (let beat=Math.floor(t/.375); beat>=Math.max(0,Math.floor(t/.375)-7);beat--) {
    const a=t-beat*.375, chord=chords[Math.floor(beat/8)], step=beat%8;
    const note=chord[[0,2,1,3,2,1,3,2][step]]+12;
    const env=(1-Math.exp(-a*85))*Math.exp(-a*3.9);
    sample+=.14*env*(wave(note,a)+.2*wave(note+12,a)+.1*wave(note+19,a));
    if (!step) sample+=.16*wave(chord[0]-12,a)*Math.sin(Math.PI*a/3);
  }
  sample*=Math.min(1,t*3,(seconds-t)/1.5);
  music.writeFloatLE(sample,i*4);
}
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page = await browser.newPage();
  await page.evaluate(async images=>{
    const photos=await Promise.all(images.map(async src=>{const photo=new Image();photo.src=src;await photo.decode();return photo;}));
    const canvas=document.createElement('canvas');
    canvas.width=1280; canvas.height=720;
    const ctx=canvas.getContext('2d');
    const chapters=[
      ['PEOPLEINSIGHT    /    01','PeopleInsight AI','Từ ứng viên đến thành viên trong nhóm.'],
      ['CAREERS    /    02','Tìm việc phù hợp','Khám phá đội nhóm và so sánh vị trí.'],
      ['RECRUITMENT    /    03','Theo dõi ứng tuyển','Từ tiếp nhận hồ sơ đến hẹn phỏng vấn.'],
      ['WORKSPACE    /    04','Một ngày làm việc','Xem lịch, chấm công và theo dõi đơn từ.'],
      ['ANALYTICS    /    05','Hiểu đội ngũ','Xem chỉ số nhân sự theo phòng ban.'],
      ['PEOPLEINSIGHT    /    06','Cùng phát triển','Khám phá cơ hội tại PeopleInsight AI.'],
    ];
    const clamp=x=>Math.max(0,Math.min(1,x));
    const ease=x=>1-(1-clamp(x))**3;
    window.frame=(t,poster=false)=>{
      const index=Math.floor(t/4), a=t%4, p=photos[index], [label,title,body]=chapters[index];
      const photo=index===0||index===5;
      const text=(str,x,y,size,color,weight=500)=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Segoe UI", Arial';ctx.fillText(str,x,y)};
      ctx.fillStyle='#0d1030';ctx.fillRect(0,0,1280,720);
      if(photo){
        const scale=Math.max(1280/p.width,720/p.height);
        ctx.drawImage(p,(1280-p.width*scale)/2,(720-p.height*scale)/2,p.width*scale,p.height*scale);
        const shade=ctx.createLinearGradient(0,100,0,720);
        shade.addColorStop(0,'#0b10300a');shade.addColorStop(.7,'#0b1030b8');shade.addColorStop(1,'#080b24fa');
        ctx.fillStyle=shade;ctx.fillRect(0,0,1280,720);
      } else {
        const grad=ctx.createRadialGradient(1010,170,5,1010,170,960);
        grad.addColorStop(0,'#5048bf');grad.addColorStop(1,'#101435');
        ctx.fillStyle=grad;ctx.fillRect(0,0,1280,720);
        for(let i=0;i<7;i++){
          ctx.beginPath();ctx.ellipse(905,365,430+i*40,230+i*25,-.45+.05*a,0,Math.PI*2);
          ctx.strokeStyle='#c9d6ff36';ctx.lineWidth=1.5;ctx.stroke();
          const q=a*.35+i*1.3;ctx.fillStyle='#a9fff2';ctx.beginPath();
          ctx.arc(900+Math.cos(q)*410,380+Math.sin(q)*280,3,0,Math.PI*2);ctx.fill();
        }
        ctx.save();
        const y=185+(1-ease(a/.8))*100;
        ctx.beginPath();ctx.roundRect(75,y,1130,470,20);ctx.clip();
        const h=1130*p.height/p.width;
        ctx.fillStyle='#ffffff';ctx.fillRect(75,y,1130,470);
        ctx.drawImage(p,75,y-Math.max(0,h-470)*.35*ease((a-.6)/3.3),1130,h);
        ctx.restore();
      }
      ctx.save();ctx.translate(0,25*(1-ease(a/.65)));
      ctx.globalAlpha=ease(a/.5);
      const top=photo?452:48;
      text(label,76,top,19,'#a7fff0',700);
      text(title,72,top+(photo?83:57),photo?76:50,'#ffffff',700);
      text(body,76,top+(photo?135:100),photo?34:28,'#e6e9ff');
      ctx.restore();
      text(photo?'Ảnh minh họa tạo bằng AI':'Giao diện minh họa với dữ liệu mẫu',76,688,18,'#c5cbee');
      ctx.fillStyle='#a7fff0';ctx.fillRect(0,714,1280*t/24,6);
      const alpha=1-Math.min(1,a/.24,(4-a)/.28);
      ctx.fillStyle='rgba(10,12,37,'+alpha+')';ctx.fillRect(0,0,1280,720);
      return canvas.toDataURL(poster?'image/webp':'image/jpeg',.92).split(',')[1];
    };
  },images);
  writeFileSync(dir+'/peopleinsight-v16.webp',Buffer.from(await page.evaluate(()=>window.frame(2,true)),'base64'));
  const encoder=spawn(process.env.FFMPEG_PATH || resolve('.taste-skill/ffmpeg-peopleinsight.exe'),
    ['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:3',
     '-c:v','libx264','-preset','fast','-threads','4','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',dir+'/peopleinsight-v16.mp4'],
    {windowsHide:true,stdio:['pipe','ignore','inherit','pipe']});
  const done=once(encoder,'close');
  encoder.stdio[3].end(music);
  for(let i=0;i<seconds*fps;i++){
    const frame=await page.evaluate(t=>window.frame(t),i/fps);
    if(!encoder.stdin.write(Buffer.from(frame,'base64'))) await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [exit]=await done;
  if(exit)throw Error('Video encoding failed '+exit);
  console.log('Created 24s 1280x720 H.264 video and poster');
} finally {await browser.close();}
