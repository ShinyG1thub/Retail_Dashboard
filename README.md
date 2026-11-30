# Retail Data Story Dashboard — Source Code

เปิด index.html ใน Chrome หรือ VS Code + Live Server ได้ทันที ไม่ต้องติดตั้ง library หรือเชื่อมต่ออินเทอร์เน็ต

- index.html: โครงสร้างหน้าเว็บ
- style.css: รูปแบบเดิม
- script.js: ตัวกรองเดือน คำนวณ Growth (ค่าเฉลี่ย 12 เดือนเทียบค่าเฉลี่ย 2019), Population SD ของ MoM และกราฟ SVG
- data.js: ข้อมูลจริง 92 เดือนที่ฝังใน Dashboard เดิม (Series 23 และ 35)
- retail_index_tidy.csv: ข้อมูลต้นทางจากชุดงานเดิม
- dashboard_original.html: หน้าเดิมแบบไฟล์เดียว สำหรับเปรียบเทียบ
- analysis.py และ dashboard_template.html: โค้ด Python และ template เดิมสำหรับสร้างผลวิเคราะห์ใหม่

เลือกเดือนตั้งแต่ ธ.ค. 2020 ถึง ส.ค. 2026 (estimate) เพื่อเปลี่ยนกราฟทั้งสามบนหน้าหลัก กราฟ advanced เปิดผ่าน index.html?view=advanced ตามการออกแบบเดิม ซึ่งแสดงช่วงข้อมูลเต็ม ไม่เปลี่ยนตามตัวกรอง ไม่มี hover tooltip หรือ KPI cards ในต้นฉบับ

ข้อมูล: ธปท. EC_EI_032_S3; ดัชนีไม่ใช่ส่วนแบ่งตลาด
