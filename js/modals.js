// ===== Modal =====
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

function closeModal() {
    modal.classList.remove('active');
    const content = modal.querySelector('.modal-content');
    if (content) content.style.maxWidth = '';
}
document.getElementById('modal-close').onclick = closeModal;
modal.onclick = e => { if (e.target === modal) closeModal(); };

// ===== Room Modal =====
function openRoomModal(room = null, index = -1) {
    modalTitle.textContent = room ? 'Sửa phòng' : 'Thêm phòng';
    const r = room || { id: '', name: '', area: '', price: '', electricity: 0, water: 0, usage: [], status: 'empty' };
    modalBody.innerHTML = `
        <div class="form-group">
            <label>Mã phòng</label>
            <input id="f-room-id" value="${r.id}" placeholder="VD: P101">
        </div>
        <div class="form-group">
            <label>Tên phòng</label>
            <input id="f-room-name" value="${r.name}" placeholder="VD: Phòng 101">
        </div>
        <div class="form-group">
            <label>Giá thuê (đ)</label>
            <input id="f-room-price" type="number" value="${r.price}" placeholder="VD: 3000000">
        </div>
        <div class="form-group">
            <label>Trạng thái</label>
            <select id="f-room-status">
                <option value="empty" ${r.status === 'empty' ? 'selected' : ''}>Trống</option>
                <option value="rented" ${r.status === 'rented' ? 'selected' : ''}>Đã thuê</option>
            </select>
        </div>
        <div class="form-actions">
            <button class="btn btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn btn-primary" id="btn-save-room">Lưu</button>
        </div>
    `;
    modal.classList.add('active');

    document.getElementById('btn-save-room').onclick = () => {
        const data = {
            id: document.getElementById('f-room-id').value.trim(),
            name: document.getElementById('f-room-name').value.trim(),
            createdAt: r.createdAt || currentLocalDate(),
            area: r.area ?? '',
            price: +document.getElementById('f-room-price').value,
            electricity: r.electricity ?? 0,
            water: r.water ?? 0,
            usage: r.usage || [],
            status: document.getElementById('f-room-status').value
        };
        if (!data.id || !data.name) {
            alert('Vui lòng nhập mã và tên phòng!');
            return;
        }
        if (index >= 0) rooms[index] = data;
        else rooms.push(data);
        save(); renderAll(); closeModal();
    };
}

// ===== Tenant Modal =====
function openTenantModal(tenant = null, index = -1, roomId = '') {
    modalTitle.textContent = tenant ? 'Sửa khách thuê' : 'Thêm khách thuê';
    const t = tenant || { name: '', phone: '', cccd: '', roomId, startDate: new Date().toISOString().slice(0, 10) };
    const roomOptions = rooms.map(r =>
        `<option value="${r.id}" ${t.roomId === r.id ? 'selected' : ''}>${r.name}</option>`
    ).join('');

    modalBody.innerHTML = `
        <div class="form-group">
            <label>Họ tên</label>
            <input id="f-t-name" value="${t.name}" placeholder="Nguyễn Văn A">
        </div>
        <div class="form-group">
            <label>Số điện thoại</label>
            <input id="f-t-phone" value="${t.phone}" placeholder="09xxxxxxxx">
        </div>
        <div class="form-group">
            <label>CCCD</label>
            <input id="f-t-cccd" value="${t.cccd || ''}" placeholder="012345678901">
        </div>
        <div class="form-group">
            <label>Phòng</label>
            <select id="f-t-room">
                <option value="">-- Chọn phòng --</option>
                ${roomOptions}
            </select>
        </div>
        <div class="form-group">
            <label>Ngày vào</label>
            <input id="f-t-date" type="date" value="${t.startDate}">
        </div>
        <div class="form-actions">
            <button class="btn btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn btn-primary" id="btn-save-tenant">Lưu</button>
        </div>
    `;
    modal.classList.add('active');

    document.getElementById('btn-save-tenant').onclick = () => {
        const data = {
            id: t.id || genId('KT'),
            status: t.status || 'active',
            departedAt: t.departedAt,
            departureOrder: t.departureOrder,
            name: document.getElementById('f-t-name').value.trim(),
            phone: document.getElementById('f-t-phone').value.trim(),
            cccd: document.getElementById('f-t-cccd').value.trim(),
            roomId: document.getElementById('f-t-room').value,
            startDate: document.getElementById('f-t-date').value
        };
        if (!data.name || !data.phone) {
            alert('Vui lòng nhập tên và số điện thoại!');
            return;
        }
        if (index >= 0) tenants[index] = data;
        else tenants.push(data);
        // Cập nhật trạng thái phòng
        if (data.roomId && data.status !== 'departed') {
            const room = rooms.find(r => r.id === data.roomId);
            if (room) room.status = 'rented';
        }
        save(); renderAll(); closeModal();
    };
}

// ===== Invoice Modal =====
function openInvoiceModal(initialRoomId = '') {
    modalTitle.textContent = 'Tạo hóa đơn';
    const now = new Date();
    const defaultMonth = `${now.getMonth() + 1}/${now.getFullYear()}`;
    const roomOptions = getSortedRoomEntries().map(({ room: r }) =>
        `<option value="${r.id}" ${r.id === initialRoomId ? 'selected' : ''}>${r.name} - ${fmtMoney(r.price)}</option>`
    ).join('');

    modalBody.innerHTML = `
        <div class="form-group">
            <label>Mã hóa đơn</label>
            <input id="f-i-id" value="${genId('HD')}">
        </div>
        <div class="form-group">
            <label>Phòng</label>
            <select id="f-i-room">
                <option value="">-- Chọn phòng --</option>
                ${roomOptions}
            </select>
        </div>
        <div class="form-group">
            <label>Tháng (MM/YYYY)</label>
            <input id="f-i-month" value="${defaultMonth}" placeholder="12/2026">
        </div>
        <div class="form-group">
            <label>Số liệu điện từ quản lý phòng</label>
            <div id="f-i-electric-info" class="usage-empty" style="padding:8px 0">Chọn phòng và tháng để lấy số liệu.</div>
        </div>
        <div class="form-group">
            <label>Đơn giá điện (đ/kWh)</label>
            <input id="f-i-electric-price" type="number" min="0" value="0">
        </div>
        <div class="form-group">
            <label>Tiền điện (đ)</label>
            <input id="f-i-electric" type="number" value="0" readonly>
        </div>
        <div class="form-group">
            <label>Số liệu nước từ quản lý phòng</label>
            <div id="f-i-water-info" class="usage-empty" style="padding:8px 0">Chọn phòng và tháng để lấy số liệu.</div>
        </div>
        <div class="form-group">
            <label>Tiền phòng (đ)</label>
            <input id="f-i-roomfee" type="number" value="0">
        </div>
        <div class="form-group">
            <label>Tiền nước (đ)</label>
            <input id="f-i-water" type="number" value="0">
        </div>
        <div class="form-group">
            <label>Trạng thái</label>
            <select id="f-i-status">
                <option value="unpaid">Chưa thanh toán</option>
                <option value="paid">Đã thanh toán</option>
            </select>
        </div>
        <div class="form-actions">
            <button class="btn btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="btn btn-primary" id="btn-save-invoice">Lưu</button>
        </div>
    `;

    const parseReading = value => (value === '' || value == null) ? null : Number(value);
    const formatReading = value => value == null || Number.isNaN(value) ? 'Chưa có' : value;
    let currentElectric = { prevIndex: null, currentIndex: null, usage: 0 };
    let currentWater = { prevIndex: null, currentIndex: null, usage: 0 };

    const updateFromRoomUsage = () => {
        const roomId = document.getElementById('f-i-room').value;
        const month = document.getElementById('f-i-month').value.trim();
        const room = rooms.find(x => x.id === roomId);
        const electricInfo = document.getElementById('f-i-electric-info');
        const waterInfo = document.getElementById('f-i-water-info');

        if (!room) {
            document.getElementById('f-i-roomfee').value = 0;
            electricInfo.textContent = 'Chọn phòng và tháng để lấy số liệu.';
            waterInfo.textContent = 'Chọn phòng và tháng để lấy số liệu.';
            currentElectric = { prevIndex: null, currentIndex: null, usage: 0 };
            currentWater = { prevIndex: null, currentIndex: null, usage: 0 };
            document.getElementById('f-i-electric').value = 0;
            return;
        }

        document.getElementById('f-i-roomfee').value = room.price || 0;
        const idx = monthIndex(month);
        const prevMonth = idx == null ? '' : monthLabel(idx - 1);
        const currentItem = (room.usage || []).find(item => item.month === month);
        const prevItem = (room.usage || []).find(item => item.month === prevMonth);

        const prevElectric = parseReading(prevItem?.electric);
        const currElectric = parseReading(currentItem?.electric);
        const electricUsage = (prevElectric != null && currElectric != null) ? Math.max(0, currElectric - prevElectric) : 0;
        currentElectric = { prevIndex: prevElectric, currentIndex: currElectric, usage: electricUsage, prevMonth, month };
        electricInfo.textContent = idx == null
            ? 'Tháng không hợp lệ. Nhập theo định dạng MM/YYYY.'
            : `Tháng ${prevMonth}: ${formatReading(prevElectric)} kWh · Tháng ${month}: ${formatReading(currElectric)} kWh · Sử dụng: ${electricUsage} kWh`;

        const prevWater = parseReading(prevItem?.water);
        const currWater = parseReading(currentItem?.water);
        const waterUsage = (prevWater != null && currWater != null) ? Math.max(0, currWater - prevWater) : 0;
        currentWater = { prevIndex: prevWater, currentIndex: currWater, usage: waterUsage, prevMonth, month };
        waterInfo.textContent = idx == null
            ? 'Tháng không hợp lệ. Nhập theo định dạng MM/YYYY.'
            : `Tháng ${prevMonth}: ${formatReading(prevWater)} · Tháng ${month}: ${formatReading(currWater)} · Sử dụng: ${waterUsage}`;

        const electricPrice = +document.getElementById('f-i-electric-price').value || 0;
        document.getElementById('f-i-electric').value = Math.round(electricUsage * electricPrice);
    };

    document.getElementById('f-i-room').onchange = updateFromRoomUsage;
    document.getElementById('f-i-month').addEventListener('input', updateFromRoomUsage);
    document.getElementById('f-i-electric-price').addEventListener('input', updateFromRoomUsage);

    if (initialRoomId) {
        const roomSelect = document.getElementById('f-i-room');
        roomSelect.value = initialRoomId;
    }
    updateFromRoomUsage();

    modal.classList.add('active');

    document.getElementById('btn-save-invoice').onclick = () => {
        const roomFee = +document.getElementById('f-i-roomfee').value || 0;
        const electricPrice = +document.getElementById('f-i-electric-price').value || 0;
        const electric = Math.round((currentElectric.usage || 0) * electricPrice);
        const water = +document.getElementById('f-i-water').value || 0;
        const data = {
            id: document.getElementById('f-i-id').value.trim(),
            roomId: document.getElementById('f-i-room').value,
            month: document.getElementById('f-i-month').value.trim(),
            roomFee,
            electric,
            water,
            electricPrice,
            electricUsage: currentElectric.usage || 0,
            electricPrevIndex: currentElectric.prevIndex,
            electricIndex: currentElectric.currentIndex,
            waterUsage: currentWater.usage || 0,
            waterPrevIndex: currentWater.prevIndex,
            waterIndex: currentWater.currentIndex,
            total: roomFee + electric + water,
            status: document.getElementById('f-i-status').value
        };
        if (!data.roomId || !data.month) {
            alert('Vui lòng chọn phòng và nhập tháng!');
            return;
        }
        invoices.push(data);
        save(); renderAll(); closeModal();
    };
}

window.viewInvoice = index => {
    const inv = invoices[index];
    if (!inv) return;
    const room = rooms.find(r => r.id === inv.roomId);
    const roomLabel = room ? (room.name || room.id) : (inv.roomId || 'N/A');
    const reading = value => (value === '' || value == null || Number.isNaN(Number(value))) ? '-' : Number(value).toLocaleString('vi-VN');
    const usage = value => (value === '' || value == null || Number.isNaN(Number(value))) ? '-' : Number(value).toLocaleString('vi-VN');

    modalTitle.textContent = `Phiếu thu ${inv.id || ''}`.trim();
    modalBody.innerHTML = `
        <table class="invoice-receipt">
            <tr>
                <th class="receipt-title" colspan="4">PHIẾU THU TIỀN PHÒNG ${String(roomLabel).toUpperCase()}${inv.month ? ` - THÁNG ${inv.month}` : ''}</th>
            </tr>
            <tr>
                <th colspan="2">TIỀN PHÒNG</th>
                <td class="receipt-right" colspan="2">${fmtMoney(inv.roomFee)}</td>
            </tr>
            <tr>
                <th>SỐ ĐIỆN CŨ</th>
                <th>SỐ ĐIỆN MỚI</th>
                <th>SỐ ĐIỆN</th>
                <th>TIỀN ĐIỆN</th>
            </tr>
            <tr>
                <td class="receipt-right">${reading(inv.electricPrevIndex)}</td>
                <td class="receipt-right">${reading(inv.electricIndex)}</td>
                <td class="receipt-right">${usage(inv.electricUsage)}</td>
                <td class="receipt-right">${fmtMoney(inv.electric)}</td>
            </tr>
            <tr>
                <th colspan="2">TIỀN NƯỚC</th>
                <td class="receipt-right" colspan="2">${fmtMoney(inv.water)}</td>
            </tr>
            <tr>
                <th colspan="2">TIỀN RÁC</th>
                <td class="receipt-right" colspan="2">${fmtMoney(inv.garbageFee || 0)}</td>
            </tr>
            <tr>
                <th colspan="2">NỢ</th>
                <td class="receipt-right" colspan="2">${inv.debt != null && inv.debt !== '' ? fmtMoney(inv.debt) : ''}</td>
            </tr>
            <tr class="receipt-total">
                <th colspan="2">TỔNG CỘNG</th>
                <td class="receipt-right" colspan="2">${fmtMoney(inv.total)}</td>
            </tr>
        </table>
        <div class="form-actions">
            <button class="btn btn-cancel" onclick="closeModal()">Đóng</button>
        </div>
    `;
    const content = modal.querySelector('.modal-content');
    if (content) content.style.maxWidth = '700px';
    modal.classList.add('active');
};




