// 0. ดึงชื่อผู้ใช้ที่ล็อกอินอยู่มาแสดงบน Navbar ทุกหน้า
const currentUser = localStorage.getItem('rmutp_username') || 'username';
const userBadges = document.querySelectorAll('.user-badge');
userBadges.forEach(badge => {
    badge.textContent = currentUser;
});

// 1. จัดการ Dropdown โปรไฟล์มุมขวาบน และปุ่มออกจากระบบ
const dropdownBtn = document.getElementById('profileDropdownBtn');
const dropdownMenu = document.getElementById('dropdownMenu');

if (dropdownBtn && dropdownMenu) {
    dropdownBtn.addEventListener('click', function(event) {
        event.stopPropagation();
        dropdownMenu.classList.toggle('show');
    });

    window.addEventListener('click', function() {
        if (dropdownMenu.classList.contains('show')) {
            dropdownMenu.classList.remove('show');
        }
    });

    const dropdownItems = dropdownMenu.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        if (item.textContent.includes('ออกจากระบบ')) {
            item.addEventListener('click', function(e) {
                e.preventDefault();
                localStorage.removeItem('rmutp_username');
                window.location.href = 'index.html';
            });
        }
    });
}

// ฟังก์ชันย่อขนาดรูปภาพอัตโนมัติ
function compressImage(file, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// 2. จัดการหน้าแจ้งปัญหา (แสดงพรีวิว + ปุ่มกากบาทลบรูป + บันทึกข้อมูล)
const reportForm = document.getElementById('reportForm');
if (reportForm) {
    let uploadedImages = ["", "", ""];

    const uploadBoxes = document.querySelectorAll('.upload-box');
    uploadBoxes.forEach((box, index) => {
        const fileInput = box.querySelector('input[type="file"]');
        if (fileInput) {
            fileInput.addEventListener('change', async function(e) {
                const file = e.target.files[0];
                if (file) {
                    const compressedData = await compressImage(file);
                    uploadedImages[index] = compressedData;

                    // ซ่อนไอคอนเดิม
                    const oldIcon = box.querySelector('i');
                    if (oldIcon) oldIcon.style.display = 'none';

                    // สร้าง/อัปเดตรูปพรีวิว
                    let previewImg = box.querySelector('img.preview-img');
                    if (!previewImg) {
                        previewImg = document.createElement('img');
                        previewImg.className = 'preview-img';
                        box.appendChild(previewImg);
                    }
                    previewImg.src = compressedData;

                    // สร้างปุ่มกากบาทลบรูป (ถ้ายังไม่มี)
                    let removeBtn = box.querySelector('.remove-img-btn');
                    if (!removeBtn) {
                        removeBtn = document.createElement('button');
                        removeBtn.type = 'button';
                        removeBtn.className = 'remove-img-btn';
                        removeBtn.innerHTML = '×';
                        removeBtn.title = 'ลบรูปภาพนี้';

                        removeBtn.addEventListener('click', function(ev) {
                            ev.preventDefault();   // กันไม่ให้เด้งเปิดหน้าต่างเลือกไฟล์ซ้ำ
                            ev.stopPropagation();

                            uploadedImages[index] = ""; // ล้างข้อมูลรูปในช่องนี้
                            fileInput.value = "";       // รีเซ็ต input เพื่อให้เลือกไฟล์เดิมซ้ำได้
                            previewImg.remove();        // ลบรูปพรีวิวออก
                            removeBtn.remove();         // ลบปุ่มกากบาทออก
                            if (oldIcon) oldIcon.style.display = ''; // แสดงไอคอนรูปภาพกลับมาเหมือนเดิม
                        });

                        box.appendChild(removeBtn);
                    }
                }
            });
        }
    });

    reportForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const activeUser = localStorage.getItem('rmutp_username') || 'username';
        const location = document.getElementById('location').value.trim();
        const details = document.getElementById('details').value.trim();
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const validImages = uploadedImages.filter(img => img !== "");

        const now = new Date();
        const dateStr = now.toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }) + ' น.';

        const issueData = {
            ticketId: `หมายเลขการแจ้ง 2026-${randomNum}`,
            details: `${details} (สถานที่ ${location})`,
            images: validImages,
            statusStep: 1,
            createdAt: dateStr
        };

        localStorage.setItem(`latestIssue_${activeUser}`, JSON.stringify(issueData));

        const historyKey = `issueHistory_${activeUser}`;
        const existingHistory = JSON.parse(localStorage.getItem(historyKey)) || [];
        existingHistory.unshift(issueData);
        localStorage.setItem(historyKey, JSON.stringify(existingHistory));

        window.location.href = 'status.html';
    });
}

// 3. จัดการหน้าติดตามสถานะ (status.html)
window.addEventListener('DOMContentLoaded', () => {
    const displayTicketId = document.getElementById('display-ticket-id');
    const displayDetails = document.getElementById('display-details');
    const imagesContainer = document.getElementById('display-images-container');

    if (displayTicketId && displayDetails) {
        const activeUser = localStorage.getItem('rmutp_username') || 'username';
        const savedData = localStorage.getItem(`latestIssue_${activeUser}`);
        let currentStep = 0;

        if (savedData) {
            const issue = JSON.parse(savedData);
            displayTicketId.value = issue.ticketId;
            displayDetails.value = issue.details;
            currentStep = issue.statusStep || 1;

            if (imagesContainer) {
                imagesContainer.innerHTML = "";
                const imgList = issue.images || (issue.image ? [issue.image] : []);

                if (imgList.length > 0) {
                    imagesContainer.style.display = 'flex';
                    if (imgList.length === 1) {
                        imagesContainer.classList.add('single-img');
                    } else {
                        imagesContainer.classList.remove('single-img');
                    }

                    imgList.forEach(src => {
                        const box = document.createElement('div');
                        box.className = 'issue-image-box';
                        const img = document.createElement('img');
                        img.src = src;
                        img.alt = 'รูปภาพหลักฐาน';
                        box.appendChild(img);
                        imagesContainer.appendChild(box);
                    });
                } else {
                    imagesContainer.style.display = 'none';
                }
            }
        } else {
            displayTicketId.value = "";
            displayTicketId.placeholder = "ยังไม่มีรายการแจ้งปัญหา";
            displayDetails.value = "";
            displayDetails.placeholder = "คุณยังไม่มีประวัติการแจ้งปัญหาในระบบ";
            if (imagesContainer) {
                imagesContainer.style.display = 'none';
            }
        }

        for (let i = 1; i <= 3; i++) {
            const stepEl = document.getElementById(`step-${i}`);
            if (stepEl) {
                if (i <= currentStep) {
                    stepEl.classList.add('completed');
                } else {
                    stepEl.classList.remove('completed');
                }
            }
        }
    }

    // 4. จัดการหน้าประวัติการแจ้ง (historyreport.html)
    const historyListEl = document.getElementById('history-list');
    if (historyListEl) {
        renderHistoryList('all');
    }
});

// แสดงรายการประวัติทั้งหมดของแอคเคาท์ปัจจุบัน
function renderHistoryList(filterStep) {
    const historyListEl = document.getElementById('history-list');
    if (!historyListEl) return;

    const activeUser = localStorage.getItem('rmutp_username') || 'username';
    const historyKey = `issueHistory_${activeUser}`;
    let historyData = JSON.parse(localStorage.getItem(historyKey)) || [];

    if (historyData.length === 0) {
        const latest = localStorage.getItem(`latestIssue_${activeUser}`);
        if (latest) {
            historyData = [JSON.parse(latest)];
            localStorage.setItem(historyKey, JSON.stringify(historyData));
        }
    }

    const filtered = filterStep === 'all'
        ? historyData
        : historyData.filter(item => (item.statusStep || 1) === filterStep);

    if (filtered.length === 0) {
        historyListEl.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-folder-open"></i>
                <p>ยังไม่มีประวัติการแจ้งปัญหาในหมวดหมู่นี้</p>
                <a href="report.html" class="new-report-link">
                    <i class="fa-solid fa-plus"></i> แจ้งปัญหาใหม่
                </a>
            </div>
        `;
        return;
    }

    const statusMap = {
        1: { text: 'รับเรื่องแล้ว', class: 'status-step-1', icon: 'fa-clock' },
        2: { text: 'กำลังดำเนินการ', class: 'status-step-2', icon: 'fa-screwdriver-wrench' },
        3: { text: 'เสร็จสิ้น (ปิดงาน)', class: 'status-step-3', icon: 'fa-circle-check' }
    };

    historyListEl.innerHTML = '';
    filtered.forEach(item => {
        const step = item.statusStep || 1;
        const st = statusMap[step] || statusMap[1];
        const imgList = item.images || (item.image ? [item.image] : []);
        const thumbHtml = imgList.length > 0
            ? `<img src="${imgList[0]}" alt="รูปหลักฐาน" class="card-thumb">`
            : '';

        const card = document.createElement('div');
        card.className = 'history-card';
        card.innerHTML = `
            <div class="card-info">
                <div class="card-top-row">
                    <span class="ticket-code">${item.ticketId}</span>
                    <span class="status-badge ${st.class}">
                        <i class="fa-solid ${st.icon}"></i> ${st.text}
                    </span>
                </div>
                <div class="card-detail-text">${item.details}</div>
                <div class="ticket-date">
                    <i class="fa-regular fa-calendar"></i> แจ้งเมื่อ: ${item.createdAt || 'ไม่ระบุวันที่'}
                </div>
            </div>
            <div class="card-right">
                ${thumbHtml}
                <button class="view-status-btn" onclick="openTicketStatus('${item.ticketId}')">
                    ดูสถานะ <i class="fa-solid fa-chevron-right"></i>
                </button>
            </div>
        `;
        historyListEl.appendChild(card);
    });
}

// กรองรายการตามสถานะ
function filterHistory(step, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderHistoryList(step);
}

// กดปุ่ม "ดูสถานะ" จากหน้าประวัติ -> ไปเปิดใบงานนั้นใน status.html
function openTicketStatus(ticketId) {
    const activeUser = localStorage.getItem('rmutp_username') || 'username';
    const historyData = JSON.parse(localStorage.getItem(`issueHistory_${activeUser}`)) || [];
    const target = historyData.find(item => item.ticketId === ticketId);
    if (target) {
        localStorage.setItem(`latestIssue_${activeUser}`, JSON.stringify(target));
        window.location.href = 'status.html';
    }
}