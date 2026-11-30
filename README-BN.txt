RFL CALL — TWO USER WEBRTC AUDIO CALL STARTER

এই প্যাকেজে Node.js + Express + Socket.IO signaling server এবং browser WebRTC audio client আছে।

চালানোর নিয়ম (যে ব্যক্তি সার্ভার সেটআপ করবেন):
1) Node.js 20 বা তার পরের LTS ইনস্টল করুন।
2) এই ফোল্ডারে terminal খুলুন।
3) npm install
4) npm start
5) একই কম্পিউটারে http://localhost:3000 খুলে দুইটি আলাদা browser/profile দিয়ে দুইটি User ID ব্যবহার করে পরীক্ষা করুন।

গুরুত্বপূর্ণ:
- localhost-এ browser mic access কাজ করতে পারে। অন্য ডিভাইস থেকে ব্যবহারের জন্য HTTPS domain/hosting লাগবে।
- STUN fallback হিসেবে আছে; বাস্তব নেটওয়ার্কে নির্ভরযোগ্যতার জন্য TURN server (যেমন Coturn) যোগ করতে হবে এবং iceServers-এ credentials নিরাপদভাবে দিতে হবে।
- এই prototype-এ production authentication নেই; যে কেউ User ID claim করতে পারে। Public release-এর আগে authentication, database, authorization, rate limiting, abuse controls, privacy policy এবং security review বাধ্যতামূলক।
- Signaling server-এ বর্তমানে in-memory user registry; server restart হলে সবাই disconnect হবে।
- এটি app-to-app internet audio call; PSTN/mobile number calling নয়। সেটির জন্য অনুমোদিত telecom/VoIP provider, SIP trunk/account ও প্রযোজ্য বাংলাদেশি অনুমোদন/চুক্তি প্রয়োজন।
- একাধিক আলাদা কলের signaling flow-এর ভিত্তি আছে, তবে production concurrency, TURN, reconnect এবং load testing বাকি।

অডিও সমস্যা সমাধান নোট:
- index.html-এ ICE candidate queue এবং remote audio playback fallback যোগ করা হয়েছে।
- এখনও শুধু Google STUN server আছে। কিছু মোবাইল নেটওয়ার্ক/রাউটার/NAT-এ নির্ভরযোগ্য কলের জন্য TURN server (যেমন Coturn) আবশ্যক। TURN URL, username ও credential নিজের সার্ভার থেকে নিয়ে কনফিগার করতে হবে; এখানে কোনো ভুয়া credential দেওয়া হয়নি।
- কলের সময় audio player দেখা গেলে Play চাপুন। Browser microphone permission Allow থাকতে হবে।
