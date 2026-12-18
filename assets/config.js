/*
 * WE อะไหล่ NetaV — ค่าตั้งค่าเว็บทั้งหมดอยู่ที่ไฟล์นี้ไฟล์เดียว
 * ใส่ค่าจริงแล้วอัปโหลดทับได้เลย ไม่ต้องแก้ HTML
 * ค่าที่ว่างไว้ ("") = ยังไม่เปิดใช้ ปุ่มที่เกี่ยวข้องจะพาไปหน้า "ติดต่อเรา" แทน
 * ฟอร์มทุกฟอร์มจะ POST ไปที่ HUB_URL ตาม AI_TEAM/CONTRACT.md
 * ถ้า HUB_URL ว่าง: ข้อมูลจะเก็บไว้ในเครื่องลูกค้า (localStorage) และขึ้นปุ่มให้ทัก LINE
 */
window.VP_CONFIG = {
  // URL Web App ของ Google Apps Script (AI_TEAM/backoffice) เช่น "https://script.google.com/macros/s/XXXX/exec"
  HUB_URL: "https://script.google.com/macros/s/AKfycbxQ63j_IJSIrbAgLa048deklxNXcK4lFSW00tcuJLIhR_kk_9qpCC7vGyl2f6NS7btpAQ/exec",

  // LINE Official Account เช่น "https://lin.ee/xxxxxxx" หรือ "https://line.me/R/ti/p/@xxxxxxx"
  LINE_OA_URL: "https://line.me/R/ti/p/@512orwpb",
  // Basic ID ของ LINE OA (มี @ นำหน้า) ใช้สร้างลิงก์ส่งข้อความพร้อมชื่ออะไหล่ เช่น "@xxxxxxx"
  LINE_OA_ID: "@512orwpb",

  // Facebook Messenger เช่น "https://m.me/ชื่อเพจ"
  MESSENGER_URL: "https://m.me/61597357126931",
  // เพจ Facebook เช่น "https://www.facebook.com/ชื่อเพจ"
  FB_PAGE_URL: "https://www.facebook.com/profile.php?id=61597357126931",

  // เบอร์โทร/อีเมลฝ่ายขาย (เว้นว่างได้ — จะซ่อนปุ่มโทร)
  PHONE: "",
  EMAIL: "",

  // Meta Pixel ID (ตัวเลข) — ว่าง = ไม่โหลด Pixel เลย
  PIXEL_ID: "",

  // ระบบเรียนออนไลน์ (LMS) ของ AI_TEAM/backoffice เช่น "https://script.google.com/macros/s/XXXX/exec?page=lms"
  LMS_URL: "https://script.google.com/macros/s/AKfycbyvSa6yiKpz6-C6Yn_5xR_QYc1_a31Neayxg0CsZCA0sL6XuLWbXuEjs48s4toqPVnF/exec?page=lms",

  // โดเมนหลักของเว็บ ว่าง = ยังไม่มีโดเมน · ห้ามแก้มือ: perl _tools/build.pl https://โดเมนจริง จะเขียนบรรทัดนี้ให้
  DOMAIN: "https://neta.weevthai.com",

  // เวลารอ HUB ตอบ (มิลลิวินาที)
  TIMEOUT_MS: 15000
};
