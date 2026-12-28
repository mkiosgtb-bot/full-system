// ==========================================
// 1. الإعدادات الأساسية والبيانات ونظام الدخول
// ==========================================
let COMPANY_INFO = JSON.parse(localStorage.getItem('erp_company_info')) || {
    name: "محل الشرقاوي",
    owner: "نبيل الشرقاوي",
    phone: "01110185200 / 01009182214"
};

let SYSTEM_PASSWORDS = JSON.parse(localStorage.getItem('erp_sys_passwords')) || {
    cashier: "1",
    admin: "1234"
};

let currentUserRole = sessionStorage.getItem('erp_logged_role') || null;

let products = JSON.parse(localStorage.getItem('erp_products')) || [];
let invoices = JSON.parse(localStorage.getItem('erp_invoices')) || [];
let parties = JSON.parse(localStorage.getItem('erp_parties')) || [];
let treasury = JSON.parse(localStorage.getItem('erp_treasury')) || { cash: 0, vodafone: 0, instapay: 0, transactions: [] };
let employees = JSON.parse(localStorage.getItem('erp_employees')) || [];
let wasteRecords = JSON.parse(localStorage.getItem('erp_waste_records')) || [];
let openingRecords = JSON.parse(localStorage.getItem('erp_opening_records')) || [];
let stockTransfers = JSON.parse(localStorage.getItem('erp_stock_transfers')) || [];
let installmentsList = JSON.parse(localStorage.getItem('erp_installments')) || [];
let productBundles = JSON.parse(localStorage.getItem('erp_product_bundles')) || [];
let heldSaleItems = JSON.parse(localStorage.getItem('erp_held_sale_items')) || [];
let shopDailyNotes = JSON.parse(localStorage.getItem('erp_shop_notes')) || [];

let currentTab = localStorage.getItem('erp_active_tab') || 'dashboard';
let carts = JSON.parse(localStorage.getItem('erp_open_carts')) || { sale: [], purchase: [], saleReturn: [], purchaseReturn: [] };

let barcodeSettings = Object.assign({
    widthMm: 50,
    heightMm: 25,
    barWidth: 1.5,
    barHeight: 28,
    companyFontSize: 8.5,
    nameFontSize: 10,
    footerFontSize: 8.5,
    showCompany: true,
    showName: true,
    showCode: true,
    showPrice: true,
    orientationMode: 'horizontal'
}, JSON.parse(localStorage.getItem('erp_barcode_settings') || '{}'));

let activePageNum = {
    purchase: localStorage.getItem('erp_open_page_purchase') || '1',
    sale: localStorage.getItem('erp_open_page_sale') || '1',
    saleReturn: localStorage.getItem('erp_open_page_saleReturn') || '1',
    purchaseReturn: localStorage.getItem('erp_open_page_purchaseReturn') || '1'
};

const tabToMode = { sales: 'sale', purchases: 'purchase', saleReturns: 'saleReturn', purchaseReturns: 'purchaseReturn' };
const modeToTypeMap = { purchase: 'مشتريات', sale: 'مبيعات', saleReturn: 'مرتجع مبيعات', purchaseReturn: 'مرتجع مشتريات' };
// ==========================================
// 2. شاشة تسجيل الدخول والصلاحيات والتبويبات
// ==========================================
function handleSystemLogin() {
    const input = document.getElementById('loginPasswordInput');
    const err = document.getElementById('loginErrorMsg');
    if (!input) return;
    const pass = input.value.trim();

    if (pass === SYSTEM_PASSWORDS.admin) {
        currentUserRole = 'admin';
    } else if (pass === SYSTEM_PASSWORDS.cashier) {
        currentUserRole = 'cashier';
    } else {
        if (err) err.innerText = '❌ كلمة المرور غير صحيحة! حاول مرة أخرى.';
        input.value = '';
        input.focus();
        return;
    }

    sessionStorage.setItem('erp_logged_role', currentUserRole);
    if (err) err.innerText = '';
    input.value = '';
    applyRolePermissionsAndShowApp();
}

function logoutSystem() {
    sessionStorage.removeItem('erp_logged_role');
    currentUserRole = null;
    document.getElementById('mainAppWrapper').style.display = 'none';
    document.getElementById('loginOverlay').style.display = 'flex';
    const inp = document.getElementById('loginPasswordInput');
    if (inp) { inp.value = ''; inp.focus(); }
}

function applyRolePermissionsAndShowApp() {
    if (!currentUserRole) return;
    document.getElementById('loginOverlay').style.display = 'none';
    document.getElementById('mainAppWrapper').style.display = 'block';

    const isAdmin = currentUserRole === 'admin';
    document.querySelectorAll('.admin-only').forEach(function(el) {
        el.style.display = isAdmin ? '' : 'none';
    });

    const badge = document.getElementById('currentRoleBadge');
    if (badge) {
        badge.innerText = isAdmin ? '👑 مدير النظام (صلاحية كاملة)' : '👤 كاشير / موظف';
        badge.style.color = isAdmin ? '#fbbf24' : '#38bdf8';
    }

    document.getElementById('headerCompanyName').innerText = COMPANY_INFO.name;
    document.getElementById('loginCompanyTitle').innerText = COMPANY_INFO.name;

    if (!isAdmin && ['treasury', 'employees', 'reports'].indexOf(currentTab) !== -1) {
        currentTab = 'sales';
    }

    const targetBtn = document.querySelector('.tab-btn[onclick*="\'' + currentTab + '\'"]');
    openTab(currentTab, targetBtn);
    renderAll();
}

function openTab(tabId, btn) {
    if (currentUserRole !== 'admin' && ['treasury', 'employees', 'reports'].indexOf(tabId) !== -1) {
        return alert('🔒 هذا القسم متاح لمدير النظام فقط!');
    }
    currentTab = tabId;
    localStorage.setItem('erp_active_tab', tabId);

    document.querySelectorAll('.tab-content').forEach(function(el) { el.classList.remove('active'); });
    document.querySelectorAll('.tab-btn').forEach(function(el) { el.classList.remove('active'); });

    const sec = document.getElementById(tabId);
    if (sec) sec.classList.add('active');
    if (btn) btn.classList.add('active');

    const nav = document.getElementById('mainNavTabs');
    if (nav) nav.classList.remove('mobile-open');

    const footer = document.getElementById('invoiceFooter');
    if (footer) {
        if (tabToMode[tabId]) {
            footer.style.display = 'flex';
            updateFooterTotals();
        } else {
            footer.style.display = 'none';
        }
    }
    if (tabId === 'dashboard') updateDashboardStats();
}

function openTabByName(tabId) {
    const btn = document.querySelector('.tab-btn[onclick*="\'' + tabId + '\'"]');
    openTab(tabId, btn);
}

function toggleMobileNav() {
    const nav = document.getElementById('mainNavTabs');
    if (nav) nav.classList.toggle('mobile-open');
}

function openUniversalModal(title, subtitle, toolbarHtml, bodyHtml) {
    document.getElementById('uModalTitle').innerText = title || '';
    document.getElementById('uModalSubtitle').innerText = subtitle || '';
    document.getElementById('uModalToolbar').innerHTML = toolbarHtml || '';
    document.getElementById('uModalBody').innerHTML = bodyHtml || '';
    document.getElementById('universalModal').style.display = 'flex';
}

function closeUniversalModal() {
    document.getElementById('universalModal').style.display = 'none';
}
// ==========================================
// 3. الحفظ التلقائي وحساب الخزينة والأرباح
// ==========================================
function getProductAvgCost(prod) {
    if (!prod) return 0;
    return prod.avgCost !== undefined ? (parseFloat(prod.avgCost) || 0) : (parseFloat(prod.buyPrice) || 0);
}

function recalculateTreasuryFromTransactions() {
    let cash = 0, vodafone = 0, instapay = 0;
    const inflowTypes = ['وارد مبيعات', 'إيداع', 'تحصيل آجل', 'مرتجع مشتريات'];
    const outflowTypes = ['صرف مشتريات', 'مرتجع مبيعات', 'مصروفات', 'صرف', 'سداد آجل', 'سلفة عامل', 'صرف راتب'];

    (treasury.transactions || []).forEach(function(t) {
        const amt = parseFloat(t.amount) || 0;
        let delta = 0;
        if (inflowTypes.indexOf(t.type) !== -1) delta = amt;
        else if (outflowTypes.indexOf(t.type) !== -1) delta = -amt;

        if (t.method === 'cash') cash += delta;
        else if (t.method === 'vodafone') vodafone += delta;
        else if (t.method === 'instapay') instapay += delta;
    });

    treasury.cash = Math.abs(cash) < 0.005 ? 0 : cash;
    treasury.vodafone = Math.abs(vodafone) < 0.005 ? 0 : vodafone;
    treasury.instapay = Math.abs(instapay) < 0.005 ? 0 : instapay;
}

let isSavingLock = false;
function saveAll() {
    if (isSavingLock) return;
    isSavingLock = true;
    try {
        recalculateTreasuryFromTransactions();
        localStorage.setItem('erp_products', JSON.stringify(products));
        localStorage.setItem('erp_invoices', JSON.stringify(invoices));
        localStorage.setItem('erp_parties', JSON.stringify(parties));
        localStorage.setItem('erp_treasury', JSON.stringify(treasury));
        localStorage.setItem('erp_employees', JSON.stringify(employees));
        localStorage.setItem('erp_waste_records', JSON.stringify(wasteRecords));
        localStorage.setItem('erp_opening_records', JSON.stringify(openingRecords));
        localStorage.setItem('erp_stock_transfers', JSON.stringify(stockTransfers));
        localStorage.setItem('erp_open_carts', JSON.stringify(carts));
        renderAll();
    } finally {
        isSavingLock = false;
    }
}

function calculateFinancialSummary() {
    recalculateTreasuryFromTransactions();
    const totalCash = (treasury.cash || 0) + (treasury.vodafone || 0) + (treasury.instapay || 0);
    let grossSales = 0, saleReturnsTotal = 0, salesGrossProfit = 0;

    (invoices || []).forEach(function(inv) {
        if (inv.type === 'مبيعات') {
            grossSales += (parseFloat(inv.total) || 0);
            let pSum = 0;
            (inv.items || []).forEach(function(it) {
                pSum += it.itemProfit !== undefined ? (parseFloat(it.itemProfit) || 0) : ((parseFloat(it.netTotal) || 0) - ((parseFloat(it.qty) || 0) * (parseFloat(it.costPrice) || 0)));
            });
            salesGrossProfit += (pSum - (parseFloat(inv.invDiscCash) || 0));
        } else if (inv.type === 'مرتجع مبيعات') {
            saleReturnsTotal += (parseFloat(inv.total) || 0);
            let rSum = 0;
            (inv.items || []).forEach(function(it) {
                rSum += it.itemProfit !== undefined ? (parseFloat(it.itemProfit) || 0) : ((parseFloat(it.netTotal) || 0) - ((parseFloat(it.qty) || 0) * (parseFloat(it.costPrice) || 0)));
            });
            salesGrossProfit -= (rSum - (parseFloat(inv.invDiscCash) || 0));
        }
    });

    let operatingExpenses = 0;
    (treasury.transactions || []).forEach(function(t) {
        if (t.type === 'مصروفات' || t.type === 'صرف راتب') operatingExpenses += (parseFloat(t.amount) || 0);
    });
    const wasteLoss = (wasteRecords || []).reduce(function(s, w) { return s + (parseFloat(w.totalLoss) || 0); }, 0);
    const totalExpenses = operatingExpenses + wasteLoss;
    return {
        totalCash: totalCash,
        netSales: grossSales - saleReturnsTotal,
        totalExpenses: totalExpenses,
        salesGrossProfit: salesGrossProfit,
        actualNetProfit: salesGrossProfit - totalExpenses
    };
}
// ==========================================
// 4. قفل تسلسل الفواتير والبحث عن الأصناف والخصومات
// ==========================================
function getStrictMaxPage(mode) { return getNextStrictLedger(mode); }
function enforceStrictLedgerLimit(mode) {
    const el = document.getElementById(mode + 'Ledger');
    if (el) el.max = getNextStrictLedger(mode);
}

function loadPageToCart(mode) {
    const ledgerInput = document.getElementById(mode + 'Ledger');
    const pageNum = ledgerInput ? ledgerInput.value.trim() : '1';
    activePageNum[mode] = pageNum;
    localStorage.setItem('erp_open_page_' + mode, pageNum);

    const invType = modeToTypeMap[mode];
    const savedInv = invoices.find(function(inv) { return inv.type === invType && String(inv.ledger).trim() === pageNum; });
    const cashEl = document.getElementById(mode + 'InvDiscCash');

    if (savedInv) {
        if (cashEl) cashEl.value = savedInv.invDiscCash || 0;
        carts[mode] = JSON.parse(JSON.stringify(savedInv.items));
        document.getElementById(mode + 'Party').value = savedInv.partyName.indexOf('نقدي') !== -1 ? '' : savedInv.partyName;
        document.getElementById(mode + 'Payment').value = savedInv.method || 'cash';
        if (document.getElementById(mode + 'Warehouse')) document.getElementById(mode + 'Warehouse').value = savedInv.warehouse || 'main';
        const paidEl = document.getElementById(mode + 'Paid');
        if (paidEl) paidEl.value = savedInv.method === 'credit' ? (savedInv.paid > 0 ? savedInv.paid : '') : savedInv.paid.toFixed(2);
    } else {
        if (cashEl) cashEl.value = '0';
        carts[mode] = [];
        document.getElementById(mode + 'Party').value = '';
        document.getElementById(mode + 'Payment').value = 'cash';
        if (document.getElementById(mode + 'Paid')) document.getElementById(mode + 'Paid').value = '';
    }
    renderCart(mode);
}


function getInvoiceDiscountDetails(mode) {
    const items = carts[mode] || [];
    const itemsSubtotal = items.reduce(function(s, it) { return s + (parseFloat(it.netTotal) || 0); }, 0);
    const itemsLineDiscount = items.reduce(function(s, it) { return s + (parseFloat(it.discount) || 0); }, 0);
    const cashEl = document.getElementById(mode + 'InvDiscCash');
    const invDiscCash = cashEl ? (parseFloat(cashEl.value) || 0) : 0;
    const finalNetTotal = Math.max(0, itemsSubtotal - invDiscCash);
    return { itemsSubtotal: itemsSubtotal, invDiscCash: invDiscCash, totalDiscount: itemsLineDiscount + invDiscCash, finalNetTotal: finalNetTotal };
}

function syncAutoPaidAmount(mode) {
    const methodEl = document.getElementById(mode + 'Payment');
    const paidEl = document.getElementById(mode + 'Paid');
    if (!methodEl || !paidEl) return;
    const details = getInvoiceDiscountDetails(mode);
    paidEl.value = methodEl.value === 'credit' ? '' : (details.finalNetTotal > 0 ? details.finalNetTotal.toFixed(2) : '');
}

function handleInvoiceDiscountChange(mode) {
    syncAutoPaidAmount(mode);
    if ((carts[mode] || []).length > 0) syncCurrentInvoiceToSystem(mode);
    else updateFooterTotals();
}

function handlePaymentMethodChange(mode) {
    syncAutoPaidAmount(mode);
    if ((carts[mode] || []).length > 0) syncCurrentInvoiceToSystem(mode);
}

function handlePaidInputChange(mode) {
    if ((carts[mode] || []).length > 0) syncCurrentInvoiceToSystem(mode);
}

function toggleSaleCost() {
    const inp = document.getElementById('sale_secretCost');
    if (inp) inp.style.display = inp.style.display === 'none' ? 'inline-block' : 'none';
}

// ==========================================
// 5. البحث عن الأصناف وإضافتها للفاتورة
// ==========================================
function generateNextProductCode() {
    let maxNum = 1000;
    products.forEach(function(p) { const n = parseInt(p.code); if (!isNaN(n) && n > maxNum) maxNum = n; });
    carts.purchase.forEach(function(i) { const n = parseInt(i.code); if (!isNaN(n) && n > maxNum) maxNum = n; });
    return String(maxNum + 1);
}

function handlePurchaseNameInput() {
    const nameInput = document.getElementById('purchase_name').value.trim();
    const warehouse = document.getElementById('purchaseWarehouse').value;
    if (!nameInput) {
        document.getElementById('purchase_code').value = '';
        document.getElementById('purchase_stock').value = '0';
        return;
    }
    const prod = products.find(function(p) { return String(p.name).trim().toLowerCase() === nameInput.toLowerCase(); });
    if (prod) {
        document.getElementById('purchase_code').value = prod.code;
        document.getElementById('purchase_stock').value = warehouse === 'main' ? (prod.stockMain || 0) : (prod.stockSub || 0);
        document.getElementById('purchase_buyPrice').value = prod.buyPrice;
        document.getElementById('purchase_wholesalePrice').value = prod.wholesalePrice || prod.sellPrice;
        document.getElementById('purchase_sellPrice').value = prod.sellPrice;
        return;
    }
    document.getElementById('purchase_code').value = generateNextProductCode();
    document.getElementById('purchase_stock').value = '0';
}

function lookupProduct(mode) {
    const code = document.getElementById(mode + '_code').value.trim().toLowerCase();
    const warehouse = document.getElementById(mode + 'Warehouse').value;
    const prod = products.find(function(p) { return String(p.code).trim().toLowerCase() === code; });
    if (prod) {
        document.getElementById(mode + '_name').value = prod.name;
        document.getElementById(mode + '_stock').value = warehouse === 'main' ? (prod.stockMain || 0) : (prod.stockSub || 0);
        if (mode === 'purchase') {
            document.getElementById('purchase_buyPrice').value = prod.buyPrice;
            document.getElementById('purchase_wholesalePrice').value = prod.wholesalePrice || prod.sellPrice;
            document.getElementById('purchase_sellPrice').value = prod.sellPrice;
        } else if (mode === 'purchaseReturn') {
            document.getElementById('purchaseReturn_price').value = prod.buyPrice;
        } else if (mode === 'sale') {
            const pType = document.getElementById('salePriceType').value;
            document.getElementById('sale_price').value = pType === 'wholesale' ? (prod.wholesalePrice || prod.sellPrice) : prod.sellPrice;
            if (document.getElementById('sale_secretCost')) document.getElementById('sale_secretCost').value = (prod.buyPrice || 0).toFixed(2) + ' ج.م';
        } else {
            document.getElementById(mode + '_price').value = prod.sellPrice;
        }
    } else {
        document.getElementById(mode + '_stock').value = '0';
    }
}

function lookupProductByName(mode) {
    const name = document.getElementById(mode + '_name').value.trim().toLowerCase();
    const prod = products.find(function(p) { return String(p.name).trim().toLowerCase() === name; });
    if (prod) {
        document.getElementById(mode + '_code').value = prod.code;
        lookupProduct(mode);
    }
}

function stepEnter(e, nextTarget) {
    if (e.key !== 'Enter') return;
    if (e.target && e.target.id === 'sale_code') {
        const typed = e.target.value.trim();
        const foundBundle = productBundles.find(function(b) { return String(b.code).trim().toLowerCase() === typed.toLowerCase(); });
        if (foundBundle) {
            e.preventDefault();
            e.target.value = '';
            applyBundleToSale(foundBundle.code);
            return;
        }
    }
    e.preventDefault();
    if (nextTarget.indexOf('ADD_') === 0) return addEntryToCart(nextTarget.replace('ADD_', ''));
    const nextEl = document.getElementById(nextTarget);
    if (nextEl) { nextEl.focus(); if (typeof nextEl.select === 'function') nextEl.select(); }
}

function addEntryToCart(mode) {
    let code = document.getElementById(mode + '_code').value.trim();
    const name = document.getElementById(mode + '_name').value.trim();
    const qty = parseFloat(document.getElementById(mode + '_qty').value) || 0;
    const discount = parseFloat(document.getElementById(mode + '_discount').value) || 0;

    if (mode === 'purchase' && !code && name) code = generateNextProductCode();
    if (!code || !name) return alert('⚠️ أدخل اسم الصنف أولاً!');
    if (qty <= 0) return alert('⚠️ الكمية يجب أن تكون أكبر من صفر!');

    if (mode === 'sale') {
        const price = parseFloat(document.getElementById('sale_price').value) || 0;
        const warehouse = document.getElementById('saleWarehouse').value;
        const prod = products.find(function(p) { return String(p.code).trim() === code || String(p.name).trim().toLowerCase() === name.toLowerCase(); });
        if (prod) {
            const avail = warehouse === 'main' ? (prod.stockMain || 0) : (prod.stockSub || 0);
            const avgCost = getProductAvgCost(prod);
            if (qty > avail && !confirm('⚠️ الرصيد المتاح (' + avail + ') أقل من الكمية المطلوبة (' + qty + '). هل تريد المتابعة؟')) return;
            if (avgCost > 0 && price < avgCost && !confirm('🚨 تحذير: سعر البيع أقل من التكلفة (' + avgCost.toFixed(2) + '). متابعة؟')) return;
        }
    }

    if (mode === 'purchase') {
        const buyPrice = parseFloat(document.getElementById('purchase_buyPrice').value) || 0;
        const wholesalePrice = parseFloat(document.getElementById('purchase_wholesalePrice').value) || 0;
        const sellPrice = parseFloat(document.getElementById('purchase_sellPrice').value) || 0;
        const prod = products.find(function(p) { return String(p.code).trim() === code; });
        const oldQty = prod ? Math.max(0, (prod.stockMain || 0) + (prod.stockSub || 0)) : 0;
        const oldAvg = prod ? getProductAvgCost(prod) : buyPrice;
        const newAvgCost = (oldQty + qty) > 0 ? ((oldQty * oldAvg) + (qty * buyPrice)) / (oldQty + qty) : buyPrice;
        const netTotal = (qty * buyPrice) - discount;

        carts.purchase.push({ code: code, name: name, qty: qty, buyPrice: buyPrice, avgCost: newAvgCost, wholesalePrice: wholesalePrice, sellPrice: sellPrice, discount: discount, netTotal: netTotal });
        ['purchase_code', 'purchase_name', 'purchase_stock', 'purchase_buyPrice', 'purchase_wholesalePrice', 'purchase_sellPrice'].forEach(function(id) { document.getElementById(id).value = ''; });
    } else {
        const price = parseFloat(document.getElementById(mode + '_price').value) || 0;
        const prod = products.find(function(p) { return String(p.code).trim() === code || String(p.name).trim().toLowerCase() === name.toLowerCase(); });
        const frozenCost = prod ? getProductAvgCost(prod) : 0;
        const netTotal = (qty * price) - discount;
        const itemProfit = netTotal - (qty * frozenCost);

        carts[mode].push({ code: code, name: name, qty: qty, price: price, costPrice: frozenCost, itemProfit: itemProfit, discount: discount, netTotal: netTotal });
        [mode + '_code', mode + '_name', mode + '_stock', mode + '_price'].forEach(function(id) { document.getElementById(id).value = ''; });
        if (mode === 'sale' && document.getElementById('sale_secretCost')) document.getElementById('sale_secretCost').value = '';
    }

    document.getElementById(mode + '_qty').value = '1';
    document.getElementById(mode + '_discount').value = '0';
    syncAutoPaidAmount(mode);
    syncCurrentInvoiceToSystem(mode);
    document.getElementById(mode === 'purchase' ? 'purchase_name' : mode + '_code').focus();
}

// ==========================================
// 6. عرض وتعديل وحذف البنود وترحيل الفواتير (مع الساعة)
// ==========================================
function renderCart(mode) {
    const tbody = document.getElementById(mode + 'ItemsBody');
    if (!tbody) return;

    if (mode === 'purchase') {
        tbody.innerHTML = (carts.purchase || []).map(function(item, index) {
            return '<tr>' +
                '<td>' + item.code + '</td>' +
                '<td><strong>' + item.name + '</strong></td>' +
                '<td>' + item.qty + '</td>' +
                '<td>' + item.buyPrice.toFixed(2) + '</td>' +
                '<td style="color:#0369a1; font-weight:bold;">' + (item.avgCost || item.buyPrice).toFixed(2) + '</td>' +
                '<td>' + (item.wholesalePrice || item.sellPrice).toFixed(2) + '</td>' +
                '<td>' + item.sellPrice.toFixed(2) + '</td>' +
                '<td>' + item.discount.toFixed(2) + '</td>' +
                '<td><strong>' + item.netTotal.toFixed(2) + '</strong></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px;" onclick="editCartItem(\'purchase\', ' + index + ')">✏️</button></td>' +
                '<td><button class="btn-save" style="padding:4px 8px;" onclick="printProductBarcode(\'' + item.code + '\', \'' + String(item.name).replace(/'/g, "\\'") + '\', ' + item.qty + ')">🏷️</button></td>' +
                '<td><button class="btn-clear" style="padding:4px 8px;" onclick="removeCartItem(\'purchase\', ' + index + ')">🗑️</button></td>' +
            '</tr>';
        }).join('');
    } else if (mode === 'sale') {
        tbody.innerHTML = (carts.sale || []).map(function(item, index) {
            return '<tr>' +
                '<td>' + item.code + '</td>' +
                '<td><strong>' + item.name + '</strong></td>' +
                '<td>' + item.qty + '</td>' +
                '<td>' + item.price.toFixed(2) + '</td>' +
                '<td>' + item.discount.toFixed(2) + '</td>' +
                '<td><strong>' + item.netTotal.toFixed(2) + '</strong></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px;" onclick="editCartItem(\'sale\', ' + index + ')">✏️</button></td>' +
                '<td><button class="btn-clear" style="padding:4px 8px;" onclick="removeCartItem(\'sale\', ' + index + ')">🗑️</button></td>' +
                '<td><div style="display:flex; gap:4px; justify-content:center;">' +
                    '<button type="button" class="btn-primary" style="padding:4px 7px; font-size:0.78rem; background:#d97706;" onclick="holdSingleSaleItem(' + index + ')">تعليق</button>' +
                    '<button type="button" class="btn-save" style="padding:4px 7px; font-size:0.78rem; background:#0284c7;" onclick="calcSingleSaleItemChange(' + index + ')">باقي</button>' +
                '</div></td>' +
            '</tr>';
        }).join('');
    } else {
        tbody.innerHTML = (carts[mode] || []).map(function(item, index) {
            return '<tr>' +
                '<td>' + item.code + '</td>' +
                '<td><strong>' + item.name + '</strong></td>' +
                '<td>' + item.qty + '</td>' +
                '<td>' + item.price.toFixed(2) + '</td>' +
                '<td>' + item.discount.toFixed(2) + '</td>' +
                '<td><strong>' + item.netTotal.toFixed(2) + '</strong></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px;" onclick="editCartItem(\'' + mode + '\', ' + index + ')">✏️</button></td>' +
                '<td><button class="btn-clear" style="padding:4px 8px;" onclick="removeCartItem(\'' + mode + '\', ' + index + ')">🗑️</button></td>' +
            '</tr>';
        }).join('');
    }
    updateFooterTotals();
}

function editCartItem(mode, index) {
    const item = carts[mode][index];
    if (!item) return;
    const newQty = parseFloat(prompt('تعديل الكمية لـ (' + item.name + '):', item.qty));
    if (isNaN(newQty) || newQty <= 0) return;

    if (mode === 'purchase') {
        const newBuy = parseFloat(prompt('تعديل سعر الشراء:', item.buyPrice));
        if (isNaN(newBuy) || newBuy < 0) return;
        const newSell = parseFloat(prompt('تعديل سعر البيع:', item.sellPrice));
        if (isNaN(newSell) || newSell < 0) return;
        item.qty = newQty; item.buyPrice = newBuy; item.sellPrice = newSell;
        item.netTotal = (newQty * newBuy) - (item.discount || 0);
    } else {
        const newPrice = parseFloat(prompt('تعديل السعر:', item.price));
        if (isNaN(newPrice) || newPrice < 0) return;
        item.qty = newQty; item.price = newPrice;
        item.netTotal = (newQty * newPrice) - (item.discount || 0);
        item.itemProfit = item.netTotal - (item.qty * (parseFloat(item.costPrice) || 0));
    }
    syncAutoPaidAmount(mode);
    syncCurrentInvoiceToSystem(mode);
}

function removeCartItem(mode, index) {
    carts[mode].splice(index, 1);
    syncAutoPaidAmount(mode);
    syncCurrentInvoiceToSystem(mode);
}

function updateFooterTotals() {
    const mode = tabToMode[currentTab];
    if (!mode) return;
    const items = carts[mode] || [];
    const details = getInvoiceDiscountDetails(mode);
    document.getElementById('footerCount').innerText = items.length;
    document.getElementById('footerDiscount').innerText = details.totalDiscount.toFixed(2);
    document.getElementById('footerTotal').innerText = details.finalNetTotal.toFixed(2);
}

function getOrCreateParty(nameInput, partyType, defaultCashName) {
    const cleanName = nameInput.trim() || defaultCashName;
    if (cleanName === defaultCashName) return null;
    let party = parties.find(function(p) { return p.name === cleanName && p.type === partyType; });
    if (!party) {
        party = { id: Date.now(), name: cleanName, type: partyType, phone: '-', balance: 0, payments: [] };
        parties.push(party);
    }
    return party;
}

function revertInvoiceEffects(savedInv) {
    const wh = savedInv.warehouse || 'main';
    savedInv.items.forEach(function(item) {
        const prod = products.find(function(p) { return String(p.code).trim() === String(item.code).trim(); });
        if (!prod) return;
        if (savedInv.type === 'مشتريات' || savedInv.type === 'مرتجع مبيعات') {
            if (wh === 'main') prod.stockMain -= item.qty;
            else prod.stockSub -= item.qty;
        } else {
            if (wh === 'main') prod.stockMain += item.qty;
            else prod.stockSub += item.qty;
        }
    });

    const targetRef = savedInv.type + '_' + savedInv.ledger;
    treasury.transactions = (treasury.transactions || []).filter(function(t) { return t.invRef !== targetRef; });

    if (savedInv.remaining !== 0 && savedInv.partyName) {
        const party = parties.find(function(p) { return p.name === savedInv.partyName && p.type === savedInv.partyType; });
        if (party) {
            if (savedInv.type === 'مشتريات' || savedInv.type === 'مبيعات') party.balance -= savedInv.remaining;
            else party.balance += savedInv.remaining;
        }
    }
    recalculateTreasuryFromTransactions();
}
// ==========================================
// 7. ترحيل وحذف الفواتير مع تسجيل التاريخ والساعة
// ==========================================
function syncCurrentInvoiceToSystem(mode) {
    const invType = modeToTypeMap[mode];
    const ledger = document.getElementById(mode + 'Ledger').value.trim() || '1';
    const items = carts[mode] || [];

    const existingIdx = invoices.findIndex(function(inv) { return inv.type === invType && String(inv.ledger).trim() === ledger; });
    let existingDate = new Date().toLocaleDateString('ar-EG');
    let existingTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    let existingId = Date.now();

    if (existingIdx !== -1) {
        existingDate = invoices[existingIdx].date;
        existingTime = invoices[existingIdx].time || existingTime;
        existingId = invoices[existingIdx].id;
        revertInvoiceEffects(invoices[existingIdx]);
        invoices.splice(existingIdx, 1);
    }

    if (!items.length) {
        enforceStrictLedgerLimit(mode);
        saveAll();
        renderCart(mode);
        return;
    }

    const details = getInvoiceDiscountDetails(mode);
    const total = details.finalNetTotal;
    const warehouse = document.getElementById(mode + 'Warehouse').value;
    const method = document.getElementById(mode + 'Payment').value;
    const paidInputRaw = document.getElementById(mode + 'Paid').value.trim();

    let paid = method === 'credit'
        ? (paidInputRaw !== '' ? Math.max(0, parseFloat(paidInputRaw) || 0) : 0)
        : (paidInputRaw !== '' ? Math.max(0, parseFloat(paidInputRaw) || 0) : total);
    if (paid > total) paid = total;

    const remaining = total - paid;
    const paidMethod = method === 'credit' ? 'cash' : method;
    const isSupplierMode = (mode === 'purchase' || mode === 'purchaseReturn');
    const partyType = isSupplierMode ? 'supplier' : 'customer';
    const defaultCashName = isSupplierMode ? 'مورد نقدي' : 'عميل نقدي';
    const party = getOrCreateParty(document.getElementById(mode + 'Party').value, partyType, defaultCashName);
    const partyName = party ? party.name : defaultCashName;

    items.forEach(function(i) {
        let p = products.find(function(prod) { return String(prod.code).trim() === String(i.code).trim(); });
        if (!p && mode === 'purchase') {
            p = {
                code: i.code,
                name: i.name,
                buyPrice: i.buyPrice,
                avgCost: i.avgCost !== undefined ? i.avgCost : i.buyPrice,
                wholesalePrice: i.wholesalePrice || i.sellPrice,
                sellPrice: i.sellPrice,
                stockMain: 0,
                stockSub: 0
            };
            products.push(p);
        }
        if (p) {
            if (mode === 'purchase' || mode === 'saleReturn') {
                if (warehouse === 'main') p.stockMain += i.qty;
                else p.stockSub += i.qty;
            } else {
                if (warehouse === 'main') p.stockMain -= i.qty;
                else p.stockSub -= i.qty;
            }
            if (mode === 'purchase') {
                p.name = i.name;
                p.buyPrice = i.buyPrice;
                if (i.avgCost !== undefined) p.avgCost = i.avgCost;
                p.wholesalePrice = i.wholesalePrice || i.sellPrice;
                p.sellPrice = i.sellPrice;
            }
        }
    });

    const invRef = invType + '_' + ledger;
    const transTypeMap = { purchase: 'صرف مشتريات', sale: 'وارد مبيعات', saleReturn: 'مرتجع مبيعات', purchaseReturn: 'مرتجع مشتريات' };
    if (paid > 0) {
        treasury.transactions.unshift({
            date: existingDate,
            time: existingTime,
            type: transTypeMap[mode],
            method: paidMethod,
            amount: paid,
            note: invType + ' - ' + partyName + ' (فاتورة ' + ledger + ')',
            invRef: invRef
        });
    }

    if (remaining > 0 && party) {
        if (mode === 'purchase' || mode === 'sale') party.balance += remaining;
        else party.balance -= remaining;
    }

    invoices.unshift({
        id: existingId,
        type: invType,
        partyName: partyName,
        partyType: partyType,
        warehouse: warehouse,
        ledger: ledger,
        items: JSON.parse(JSON.stringify(items)),
        itemsSubtotal: details.itemsSubtotal,
        invDiscCash: details.invDiscCash,
        total: total,
        paid: paid,
        remaining: remaining,
        method: method,
        paidMethod: paidMethod,
        date: existingDate,
        time: existingTime
    });

    enforceStrictLedgerLimit(mode);
    saveAll();
    renderCart(mode);
}

function clearCurrentCart() {
    const mode = tabToMode[currentTab];
    if (!mode) return;
    const invType = modeToTypeMap[mode];
    const pageNum = document.getElementById(mode + 'Ledger').value.trim() || '1';
    const savedIndex = invoices.findIndex(function(inv) { return inv.type === invType && String(inv.ledger).trim() === pageNum; });

    if (!confirm('⚠️ هل تريد حذف الفاتورة رقم (' + pageNum + ') نهائياً وعكس تأثيرها من المخزن والخزينة؟')) return;

    if (savedIndex !== -1) {
        revertInvoiceEffects(invoices[savedIndex]);
        invoices.splice(savedIndex, 1);
    }

    carts[mode] = [];
    document.getElementById(mode + 'Party').value = '';
    document.getElementById(mode + 'Payment').value = 'cash';
    if (document.getElementById(mode + 'Paid')) document.getElementById(mode + 'Paid').value = '';
    if (document.getElementById(mode + 'InvDiscCash')) document.getElementById(mode + 'InvDiscCash').value = '0';
    enforceStrictLedgerLimit(mode);
    saveAll();
    renderCart(mode);
}
// ==========================================
// 8. إدارة المخزن والأصناف وسجل حركة الأصناف العام
// ==========================================
function switchInventoryView(view) {
    const sections = {
        stock: document.getElementById('invStockSection'),
        opening: document.getElementById('invOpeningSection'),
        transfer: document.getElementById('invTransferSection'),
        waste: document.getElementById('invWasteSection'),
        history: document.getElementById('invHistorySection')
    };
    const buttons = {
        stock: document.getElementById('btnInvStockView'),
        opening: document.getElementById('btnInvOpeningView'),
        transfer: document.getElementById('btnInvTransferView'),
        waste: document.getElementById('btnInvWasteView'),
        history: document.getElementById('btnInvHistoryView')
    };

    Object.keys(sections).forEach(function(k) {
        if (sections[k]) sections[k].style.display = (k === view) ? 'block' : 'none';
        if (buttons[k]) buttons[k].className = (k === view) ? 'btn-save' : 'btn-primary';
    });

    if (view === 'stock') filterInventory();
    else if (view === 'opening') renderOpeningRecords();
    else if (view === 'transfer') renderStockTransfers();
    else if (view === 'waste') renderWasteRecords();
    else if (view === 'history') renderItemHistory();
}

function filterInventory() {
    const tbody = document.getElementById('inventoryBody');
    if (!tbody) return;

    const query = (document.getElementById('inventorySearch') ? document.getElementById('inventorySearch').value : '').trim().toLowerCase();
    const whFilter = document.getElementById('inventoryWhFilter') ? document.getElementById('inventoryWhFilter').value : 'all';
    const isAdmin = currentUserRole === 'admin';

    const matched = (products || []).filter(function(p) {
        const mainQ = parseFloat(p.stockMain) || 0;
        const subQ = parseFloat(p.stockSub) || 0;
        const totQ = mainQ + subQ;
        if (whFilter === 'main' && mainQ <= 0) return false;
        if (whFilter === 'sub' && subQ <= 0) return false;
        if (whFilter === 'low' && totQ > 5) return false;
        return !query || String(p.code).toLowerCase().indexOf(query) !== -1 || String(p.name).toLowerCase().indexOf(query) !== -1;
    });

    tbody.innerHTML = matched.slice(0, 150).map(function(p) {
        const mainQ = parseFloat(p.stockMain) || 0;
        const subQ = parseFloat(p.stockSub) || 0;
        const totQ = mainQ + subQ;
        const safeName = String(p.name || '').replace(/'/g, "\\'");
        const rowBg = totQ <= 5 ? 'background:#fef2f2;' : '';

        return '<tr style="' + rowBg + '">' +
            '<td>' + p.code + '</td>' +
            '<td><strong>' + p.name + '</strong></td>' +
            '<td>' + mainQ + '</td>' +
            '<td>' + subQ + '</td>' +
            '<td><strong style="color:' + (totQ <= 5 ? '#dc2626' : '#1e3a8a') + ';">' + totQ + '</strong></td>' +
            (isAdmin ? '<td>' + (p.buyPrice || 0).toFixed(2) + '</td>' : '') +
            '<td>' + (p.wholesalePrice || p.sellPrice || 0).toFixed(2) + '</td>' +
            '<td><strong>' + (p.sellPrice || 0).toFixed(2) + '</strong></td>' +
            '<td><button class="btn-save" style="padding:4px 8px;" onclick="printProductBarcode(\'' + p.code + '\', \'' + safeName + '\', ' + Math.max(1, totQ) + ')">🏷️</button></td>' +
            '<td><button class="btn-primary" style="padding:4px 8px; background:#0f4c81;" onclick="openProductMovementCard(\'' + p.code + '\')">📊</button></td>' +
                 (isAdmin ? '<td><button class="btn-primary" style="padding:4px 8px;" title="تعديل" onclick="editInventoryItem(\'' + p.code + '\')">✏️</button> <button class="btn-sm" style="background:#f59e0b; color:#fff; padding:4px 7px;" title="تصفير الرصيد" onclick="zeroProductStock(\'' + p.code + '\')">0</button></td>' : '') +
            (isAdmin ? '<td><button class="btn-clear" style="padding:4px 8px;" title="حذف الصنف" onclick="deleteInventoryItem(\'' + p.code + '\')">🗑️</button></td>' : '') +

        '</tr>';
    }).join('') || '<tr><td colspan="12" style="color:#64748b; padding:15px;">لا توجد أصناف مطابقة.</td></tr>';
}

function renderItemHistory() {
    const tbody = document.getElementById('itemHistoryBody');
    if (!tbody) return;

    const query = (document.getElementById('itemHistorySearch') ? document.getElementById('itemHistorySearch').value : '').trim().toLowerCase();
    const typeFilter = document.getElementById('itemHistoryTypeFilter') ? document.getElementById('itemHistoryTypeFilter').value : '';

    let rows = [];
    for (let i = 0; i < (invoices || []).length; i++) {
        const inv = invoices[i];
        if (typeFilter && inv.type !== typeFilter) continue;

        for (let j = 0; j < (inv.items || []).length; j++) {
            const item = inv.items[j];
            const match = !query ||
                String(item.name).toLowerCase().indexOf(query) !== -1 ||
                String(item.code).toLowerCase().indexOf(query) !== -1 ||
                String(inv.partyName).toLowerCase().indexOf(query) !== -1;

            if (match) {
                const unitPrice = item.buyPrice !== undefined ? item.buyPrice : (item.price || 0);
                const color = inv.type === 'مشتريات' ? '#16a34a' : (inv.type === 'مبيعات' ? '#2563eb' : '#d97706');
                rows.push('<tr>' +
                    '<td>' + inv.date + '</td>' +
                    '<td><span style="color:' + color + '; font-weight:bold;">' + inv.type + '</span></td>' +
                    '<td><strong>#' + (inv.ledger || '1') + '</strong></td>' +
                    '<td><strong>' + inv.partyName + '</strong></td>' +
                    '<td>' + item.code + '</td>' +
                    '<td><strong>' + item.name + '</strong></td>' +
                    '<td><strong>' + item.qty + '</strong></td>' +
                    '<td>' + unitPrice.toFixed(2) + '</td>' +
                    '<td><strong>' + item.netTotal.toFixed(2) + '</strong></td>' +
                '</tr>');
                if (rows.length >= 150) break;
            }
        }
        if (rows.length >= 150) break;
    }

    tbody.innerHTML = rows.join('') || '<tr><td colspan="9" style="color:#64748b; padding:15px;">لا توجد حركات مسجلة مطابقة للبحث.</td></tr>';
}

function printItemHistory() {
    setDynamicPageRule('@page { size: A4 portrait; margin: 8mm; } html, body, #printArea { width: 100% !important; }');
    const tableHtml = document.getElementById('itemHistoryTableWrapper').innerHTML;
    const filterText = document.getElementById('itemHistoryTypeFilter').value || 'الكل';

    let printDiv = document.getElementById('printArea') || Object.assign(document.createElement('div'), { id: 'printArea' });
    document.body.appendChild(printDiv);
    printDiv.innerHTML = '<div style="font-family:Tahoma, Arial; color:#000; direction:rtl;">' +
        '<div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">' +
            '<h1 style="margin:0;">' + COMPANY_INFO.name + '</h1>' +
            '<p>تليفون: ' + COMPANY_INFO.phone + '</p>' +
        '</div>' +
        '<div style="text-align:center; margin-bottom:12px;">' +
            '<h2 style="margin:0;">سجل حركة الأصناف الشامل</h2>' +
            '<p>التاريخ: ' + new Date().toLocaleDateString('ar-EG') + ' | الفلتر: <strong>' + filterText + '</strong></p>' +
        '</div>' + tableHtml + '</div>';

    setTimeout(function() { window.print(); }, 120);
}
// ==========================================
// 9. تعديل وحذف الأصناف وبضاعة أول المدة والتحويلات والهالك
// ==========================================
function editInventoryItem(code) {
    if (currentUserRole !== 'admin') return;
    const prod = products.find(function(p) { return String(p.code) === String(code); });
    if (!prod) return;
    const newName = prompt('تعديل اسم الصنف:', prod.name);
    if (!newName) return;
    const newMain = parseFloat(prompt('رصيد المخزن الرئيسي:', prod.stockMain || 0));
    if (isNaN(newMain)) return;
    const newSub = parseFloat(prompt('رصيد المخزن الفرعي:', prod.stockSub || 0));
    if (isNaN(newSub)) return;
    const newBuy = parseFloat(prompt('سعر الشراء:', prod.buyPrice || 0));
    if (isNaN(newBuy)) return;
    const newWholesale = parseFloat(prompt('سعر الجملة:', prod.wholesalePrice || prod.sellPrice || 0));
    if (isNaN(newWholesale)) return;
    const newSell = parseFloat(prompt('سعر البيع:', prod.sellPrice || 0));
    if (isNaN(newSell)) return;

    prod.name = newName.trim();
    prod.stockMain = newMain;
    prod.stockSub = newSub;
    prod.buyPrice = newBuy;
    prod.wholesalePrice = newWholesale;
    prod.sellPrice = newSell;
    saveAll();
}

function deleteInventoryItem(code) {
    if (currentUserRole !== 'admin') return;
    const prod = products.find(function(p) { return String(p.code) === String(code); });
    if (!prod || !confirm('⚠️ هل تريد حذف "' + prod.name + '" نهائياً من المخزن؟')) return;
    products = products.filter(function(p) { return String(p.code) !== String(code); });
    saveAll();
}

// --- بضاعة أول المدة ---
function handleOpeningNameInput() {
    const name = document.getElementById('opening_name').value.trim();
    if (!name) { document.getElementById('opening_code').value = ''; return; }
    const prod = products.find(function(p) { return String(p.name).trim().toLowerCase() === name.toLowerCase(); });
    document.getElementById('opening_code').value = prod ? prod.code : generateNextProductCode();
}

function addOpeningStockItem() {
    let code = document.getElementById('opening_code').value.trim();
    const name = document.getElementById('opening_name').value.trim();
    const warehouse = document.getElementById('openingWarehouse').value;
    const qty = parseFloat(document.getElementById('opening_qty').value) || 0;
    const buyPrice = parseFloat(document.getElementById('opening_buyPrice').value) || 0;
    const wholesalePrice = parseFloat(document.getElementById('opening_wholesalePrice').value) || 0;
    const sellPrice = parseFloat(document.getElementById('opening_sellPrice').value) || 0;

    if (!code && name) code = generateNextProductCode();
    if (!code || !name || qty <= 0) return alert('⚠️ أكمل بيانات الصنف والكمية!');

    let prod = products.find(function(p) { return String(p.code).trim() === code; });
    if (!prod) {
        prod = { code: code, name: name, buyPrice: buyPrice, avgCost: buyPrice, wholesalePrice: wholesalePrice || sellPrice, sellPrice: sellPrice, stockMain: 0, stockSub: 0 };
        products.push(prod);
    }
    if (warehouse === 'main') prod.stockMain += qty;
    else prod.stockSub += qty;
    prod.name = name; prod.buyPrice = buyPrice; prod.avgCost = buyPrice; prod.wholesalePrice = wholesalePrice || sellPrice; prod.sellPrice = sellPrice;

    openingRecords.unshift({ id: Date.now(), date: new Date().toLocaleDateString('ar-EG'), warehouse: warehouse, code: code, name: name, qty: qty, buyPrice: buyPrice, sellPrice: sellPrice });
    ['opening_code', 'opening_name', 'opening_buyPrice', 'opening_wholesalePrice', 'opening_sellPrice'].forEach(function(id) { document.getElementById(id).value = ''; });
    document.getElementById('opening_qty').value = '1';
    saveAll();
}

function deleteOpeningRecord(id) {
    const idx = openingRecords.findIndex(function(o) { return o.id === id; });
    if (idx === -1 || !confirm('حذف السجل؟')) return;
    openingRecords.splice(idx, 1);
    saveAll();
}

function renderOpeningRecords() {
    const tbody = document.getElementById('openingStockBody');
    if (!tbody) return;
    tbody.innerHTML = openingRecords.map(function(o) {
        const safeName = String(o.name || '').replace(/'/g, "\\'");
        return '<tr><td>' + o.date + '</td><td>' + (o.warehouse === 'main' ? 'الرئيسي' : 'الفرعي') + '</td><td>' + o.code + '</td><td><strong>' + o.name + '</strong></td><td>' + o.qty + '</td><td>' + o.buyPrice.toFixed(2) + '</td><td>' + o.sellPrice.toFixed(2) + '</td><td><button class="btn-save" style="padding:4px 8px;" onclick="printProductBarcode(\'' + o.code + '\', \'' + safeName + '\', ' + o.qty + ')">🏷️</button></td><td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteOpeningRecord(' + o.id + ')">🗑️</button></td></tr>';
    }).join('') || '<tr><td colspan="9" style="color:#64748b; padding:12px;">لا توجد سجلات.</td></tr>';
}

// --- تحويلات المخزن ---
function syncTransferWarehouses(side) {
    const fromEl = document.getElementById('transferFrom');
    const toEl = document.getElementById('transferTo');
    if (side === 'from') toEl.value = fromEl.value === 'main' ? 'sub' : 'main';
    else fromEl.value = toEl.value === 'main' ? 'sub' : 'main';
    lookupTransferProduct();
}

function lookupTransferProduct() {
    const code = document.getElementById('transfer_code').value.trim().toLowerCase();
    const fromWh = document.getElementById('transferFrom').value;
    const prod = products.find(function(p) { return String(p.code).trim().toLowerCase() === code; });
    if (prod) {
        document.getElementById('transfer_name').value = prod.name;
        document.getElementById('transfer_stock').value = fromWh === 'main' ? (prod.stockMain || 0) : (prod.stockSub || 0);
    } else {
        document.getElementById('transfer_stock').value = '0';
    }
}

function lookupTransferProductByName() {
    const name = document.getElementById('transfer_name').value.trim().toLowerCase();
    const prod = products.find(function(p) { return String(p.name).trim().toLowerCase() === name; });
    if (prod) { document.getElementById('transfer_code').value = prod.code; lookupTransferProduct(); }
}

function executeStockTransfer() {
    const fromWh = document.getElementById('transferFrom').value;
    const toWh = document.getElementById('transferTo').value;
    const code = document.getElementById('transfer_code').value.trim();
    const qty = parseFloat(document.getElementById('transfer_qty').value) || 0;
    const prod = products.find(function(p) { return String(p.code).trim() === code; });
    if (!prod || qty <= 0) return alert('⚠️ تأكد من الصنف والكمية!');

    const avail = fromWh === 'main' ? (prod.stockMain || 0) : (prod.stockSub || 0);
    if (qty > avail) return alert('⚠️ الرصيد المتاح (' + avail + ') لا يكفي للتحويل!');

    if (fromWh === 'main') { prod.stockMain -= qty; prod.stockSub = (prod.stockSub || 0) + qty; }
    else { prod.stockSub -= qty; prod.stockMain = (prod.stockMain || 0) + qty; }

    stockTransfers.unshift({ id: Date.now(), date: new Date().toLocaleDateString('ar-EG'), fromWh: fromWh, toWh: toWh, code: prod.code, name: prod.name, qty: qty });
    ['transfer_code', 'transfer_name', 'transfer_stock'].forEach(function(id) { document.getElementById(id).value = ''; });
    document.getElementById('transfer_qty').value = '1';
    saveAll();
}

function deleteStockTransfer(id) {
    const idx = stockTransfers.findIndex(function(t) { return t.id === id; });
    if (idx === -1 || !confirm('عكس التحويل؟')) return;
    const tr = stockTransfers[idx];
    const prod = products.find(function(p) { return p.code === tr.code; });
    if (prod) {
        if (tr.fromWh === 'main') { prod.stockMain += tr.qty; prod.stockSub -= tr.qty; }
        else { prod.stockSub += tr.qty; prod.stockMain -= tr.qty; }
    }
    stockTransfers.splice(idx, 1);
    saveAll();
}

function renderStockTransfers() {
    const tbody = document.getElementById('transfersBody');
    if (!tbody) return;
    tbody.innerHTML = stockTransfers.map(function(t) {
        return '<tr><td>' + t.date + '</td><td>' + (t.fromWh === 'main' ? 'الرئيسي' : 'الفرعي') + '</td><td>' + (t.toWh === 'main' ? 'الرئيسي' : 'الفرعي') + '</td><td>' + t.code + '</td><td><strong>' + t.name + '</strong></td><td>' + t.qty + '</td><td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteStockTransfer(' + t.id + ')">↩</button></td></tr>';
    }).join('') || '<tr><td colspan="7" style="color:#64748b; padding:12px;">لا توجد تحويلات.</td></tr>';
}

// ==========================================
// 10. الهالك وإدارة العملاء والموردين والخزينة والعمال
// ==========================================
function lookupWasteProduct() {
    const code = document.getElementById('waste_code').value.trim().toLowerCase();
    const prod = products.find(function(p) { return String(p.code).trim().toLowerCase() === code; });
    if (prod) document.getElementById('waste_name').value = prod.name;
}

function lookupWasteProductByName() {
    const name = document.getElementById('waste_name').value.trim().toLowerCase();
    const prod = products.find(function(p) { return String(p.name).trim().toLowerCase() === name; });
    if (prod) document.getElementById('waste_code').value = prod.code;
}

function addWasteItem() {
    const code = document.getElementById('waste_code').value.trim();
    const warehouse = document.getElementById('wasteWarehouse').value;
    const qty = parseFloat(document.getElementById('waste_qty').value) || 0;
    const note = document.getElementById('waste_note').value.trim() || 'تالف';
    const prod = products.find(function(p) { return String(p.code).trim() === code; });
    if (!prod || qty <= 0) return alert('⚠️ تأكد من الصنف والكمية!');

    if (warehouse === 'main') prod.stockMain -= qty;
    else prod.stockSub -= qty;

    wasteRecords.unshift({ id: Date.now(), date: new Date().toLocaleDateString('ar-EG'), warehouse: warehouse, code: prod.code, name: prod.name, qty: qty, totalLoss: qty * (prod.buyPrice || 0), note: note });
    ['waste_code', 'waste_name', 'waste_note'].forEach(function(id) { document.getElementById(id).value = ''; });
    document.getElementById('waste_qty').value = '1';
    saveAll();
}

function deleteWasteRecord(id) {
    const idx = wasteRecords.findIndex(function(w) { return w.id === id; });
    if (idx === -1 || !confirm('حذف سجل الإهلاك وإرجاع الكمية للمخزن؟')) return;
    const w = wasteRecords[idx];
    const prod = products.find(function(p) { return p.code === w.code; });
    if (prod) {
        if (w.warehouse === 'main') prod.stockMain += w.qty;
        else prod.stockSub += w.qty;
    }
    wasteRecords.splice(idx, 1);
    saveAll();
}

function renderWasteRecords() {
    const tbody = document.getElementById('wasteBody');
    if (!tbody) return;
    tbody.innerHTML = wasteRecords.map(function(w) {
        return '<tr><td>' + w.date + '</td><td>' + (w.warehouse === 'main' ? 'الرئيسي' : 'الفرعي') + '</td><td>' + w.code + '</td><td><strong>' + w.name + '</strong></td><td>' + w.qty + '</td><td style="color:#dc2626; font-weight:bold;">' + w.totalLoss.toFixed(2) + '</td><td>' + w.note + '</td><td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteWasteRecord(' + w.id + ')">🗑️</button></td></tr>';
    }).join('') || '<tr><td colspan="8" style="color:#64748b; padding:12px;">لا توجد سجلات هالك.</td></tr>';
}

// --- العملاء والموردين ---
function addParty(type) {
    const prefix = type === 'customer' ? 'cust' : 'supp';
    const name = document.getElementById(prefix + 'Name').value.trim();
    const phone = document.getElementById(prefix + 'Phone').value.trim() || '-';
    const balance = parseFloat(document.getElementById(prefix + 'Balance').value) || 0;
    if (!name) return alert('⚠️ أدخل الاسم!');
    parties.push({ id: Date.now(), name: name, type: type, phone: phone, balance: balance, payments: [] });
    document.getElementById(prefix + 'Name').value = '';
    document.getElementById(prefix + 'Phone').value = '';
    document.getElementById(prefix + 'Balance').value = '';
    saveAll();
}

function settleParty(id) {
    const party = parties.find(function(p) { return p.id === id; });
    if (!party) return;
    const amount = parseFloat(prompt('مبلغ ' + (party.type === 'customer' ? 'التحصيل من ' : 'السداد لـ ') + party.name + ' (المتبقي: ' + party.balance.toFixed(2) + '):')) || 0;
    if (amount <= 0) return;

    const methodChoice = prompt('طريقة الدفع: 1 = كاش | 2 = فودافون كاش | 3 = إنستا باي', '1');
    const methodMap = { '1': 'cash', '2': 'vodafone', '3': 'instapay' };
    const payMethod = methodMap[methodChoice] || 'cash';
    const date = new Date().toLocaleDateString('ar-EG');

    party.balance -= amount;
    if (!party.payments) party.payments = [];
    party.payments.unshift({ date: date, method: payMethod, amount: amount });

    if (party.type === 'customer') {
        treasury.transactions.unshift({ date: date, type: 'تحصيل آجل', method: payMethod, amount: amount, note: 'تحصيل من العميل ' + party.name });
    } else {
        treasury.transactions.unshift({ date: date, type: 'سداد آجل', method: payMethod, amount: amount, note: 'سداد للمورد ' + party.name });
    }
    saveAll();
}

function editParty(id) {
    if (currentUserRole !== 'admin') return;
    const party = parties.find(function(p) { return p.id === id; });
    if (!party) return;
    const newName = prompt('تعديل الاسم:', party.name);
    if (!newName) return;
    const newPhone = prompt('تعديل الهاتف:', party.phone);
    const newBal = parseFloat(prompt('تعديل الرصيد:', party.balance));
    if (isNaN(newBal)) return;
    party.name = newName.trim(); party.phone = (newPhone || '-').trim(); party.balance = newBal;
    saveAll();
}

function deleteParty(id) {
    if (currentUserRole !== 'admin') return;
    if (!confirm('⚠️ حذف هذا الحساب نهائياً؟')) return;
    parties = parties.filter(function(p) { return p.id !== id; });
    saveAll();
}

function sortPartiesByHighestBalance(partyType) {
    const others = parties.filter(function(p) { return p.type !== partyType; });
    const target = parties.filter(function(p) { return p.type === partyType; }).sort(function(a, b) { return (b.balance || 0) - (a.balance || 0); });
    parties = others.concat(target);
    renderAll();
}

let currentStatementPartyId = null;

function showPartyDetails(id) {
    currentStatementPartyId = id;
    const party = parties.find(function(p) { return p.id === id; });
    if (!party) return;

    const toolbar =
        '<div style="display:flex; gap:8px; flex-wrap:wrap; background:#f8fafc; padding:10px; border-radius:10px; border:1px solid #cbd5e1; margin-bottom:10px;">' +
            '<input type="text" id="stmtSearchInv" placeholder="🔍 ابحث برقم الفاتورة..." oninput="renderFilteredPartyStatement()" style="flex:1; min-width:130px;">' +
            '<input type="text" id="stmtSearchDate" placeholder="📅 ابحث بالتاريخ (مثال 28/12)..." oninput="renderFilteredPartyStatement()" style="flex:1; min-width:150px;">' +
            '<input type="text" id="stmtSearchItem" placeholder="📦 ابحث باسم الصنف..." oninput="renderFilteredPartyStatement()" style="flex:1; min-width:150px;">' +
            '<button type="button" class="btn-primary" onclick="printCurrentPartyStatement()">🖨️ طباعة الكشف</button>' +
        '</div>' +
        '<div id="stmtMoneySummary" style="display:flex; gap:14px; flex-wrap:wrap; justify-content:space-around; background:#eff6ff; padding:10px; border-radius:8px; font-weight:bold; border:1px solid #93c5fd;"></div>';

    openUniversalModal(
        'كشف حساب تفصيلي: ' + party.name + ' (' + (party.type === 'customer' ? 'عميل' : 'مورد') + ')',
        'الهاتف: ' + (party.phone || '-') + ' | الرصيد المتبقي المسجل: ' + (party.balance || 0).toFixed(2) + ' ج.م',
        toolbar,
        '<div id="stmtDynamicContent"></div>'
    );

    renderFilteredPartyStatement();
}

function renderFilteredPartyStatement() {
    const party = parties.find(function(p) { return p.id === currentStatementPartyId; });
    if (!party) return;

    const qInv = (document.getElementById('stmtSearchInv') ? document.getElementById('stmtSearchInv').value : '').trim();
    const qDate = (document.getElementById('stmtSearchDate') ? document.getElementById('stmtSearchDate').value : '').trim();
    const qItem = (document.getElementById('stmtSearchItem') ? document.getElementById('stmtSearchItem').value : '').trim().toLowerCase();

    let partyInvs = (invoices || []).filter(function(inv) {
        return inv.partyName === party.name && inv.partyType === party.type;
    });

    if (qInv) {
        partyInvs = partyInvs.filter(function(inv) { return String(inv.ledger).trim() === qInv; });
    }
    if (qDate) {
        partyInvs = partyInvs.filter(function(inv) { return String(inv.date).indexOf(qDate) !== -1; });
    }

    let totalDeals = 0;
    let totalReturns = 0;
    let totalPaidInvs = 0;
    let itemsRowsHtml = '';

    partyInvs.forEach(function(inv) {
        const isMainDeal = (inv.type === 'مبيعات' || inv.type === 'مشتريات');
        if (!qItem) {
            if (isMainDeal) totalDeals += (parseFloat(inv.total) || 0);
            else totalReturns += (parseFloat(inv.total) || 0);
            totalPaidInvs += (parseFloat(inv.paid) || 0);
        }

        (inv.items || []).forEach(function(it) {
            if (qItem && String(it.name).toLowerCase().indexOf(qItem) === -1 && String(it.code).toLowerCase().indexOf(qItem) === -1) {
                return;
            }
            if (qItem) {
                if (isMainDeal) totalDeals += (parseFloat(it.netTotal) || 0);
                else totalReturns += (parseFloat(it.netTotal) || 0);
            }

            const unitPrice = it.buyPrice !== undefined ? it.buyPrice : (it.price || 0);
            const badgeColor = isMainDeal ? '#1e3a8a' : '#ea580c';

            itemsRowsHtml += '<tr>' +
                '<td>' + inv.date + '</td>' +
                '<td><strong style="color:#1e3a8a;">#' + (inv.ledger || '1') + '</strong></td>' +
                '<td><span style="color:' + badgeColor + '; font-weight:bold;">' + inv.type + '</span></td>' +
                '<td>' + (it.code || '-') + '</td>' +
                '<td style="text-align:right;"><strong>' + it.name + '</strong></td>' +
                '<td><strong>' + it.qty + '</strong></td>' +
                '<td>' + unitPrice.toFixed(2) + '</td>' +
                '<td>' + (it.discount || 0).toFixed(2) + '</td>' +
                '<td><strong style="color:#16a34a;">' + (parseFloat(it.netTotal) || 0).toFixed(2) + ' ج.م</strong></td>' +
            '</tr>';
        });
    });

    const directPaymentsSum = (!qInv && !qDate && !qItem && party.payments)
        ? party.payments.reduce(function(s, p) { return s + (parseFloat(p.amount) || 0); }, 0)
        : 0;

    const totalAllPaid = totalPaidInvs + directPaymentsSum;

    document.getElementById('stmtMoneySummary').innerHTML =
        '<span style="color:#1e3a8a;">إجمالي الفواتير: ' + totalDeals.toFixed(2) + ' ج.م</span>' +
        '<span style="color:#ea580c;">المرتجعات: ' + totalReturns.toFixed(2) + ' ج.م</span>' +
        '<span style="color:#16a34a;">إجمالي المدفوع: ' + totalAllPaid.toFixed(2) + ' ج.م</span>' +
        '<span style="color:#dc2626; font-size:1.05rem;">الباقي النهائي: ' + (party.balance || 0).toFixed(2) + ' ج.م</span>';

    let html = '<h4 style="margin:10px 0; color:#0f172a;">📦 تفاصيل الأصناف والفواتير (' + partyInvs.length + ' فاتورة):</h4>';
    html += '<table style="margin-bottom:18px;"><thead><tr><th>التاريخ</th><th>الفاتورة</th><th>النوع</th><th>الكود</th><th>اسم الصنف</th><th>الكمية</th><th>السعر</th><th>الخصم</th><th>الصافي</th></tr></thead><tbody>';
    html += itemsRowsHtml || '<tr><td colspan="9" style="color:#64748b; padding:15px;">لا توجد أصناف أو فواتير مطابقة للبحث.</td></tr>';
    html += '</tbody></table>';

    if (!qInv && !qDate && !qItem && party.payments && party.payments.length > 0) {
        const methodNames = { cash: 'كاش', vodafone: 'فودافون كاش', instapay: 'إنستا باي' };
        html += '<h4 style="margin:10px 0; color:#15803d;">💵 سجل الدفعات النقدية المسددة:</h4>';
        html += '<table><thead><tr><th>التاريخ</th><th>طريقة الدفع</th><th>المبلغ المسدد</th></tr></thead><tbody>';
        html += party.payments.map(function(pay) {
            return '<tr><td>' + pay.date + '</td><td>' + (methodNames[pay.method] || pay.method) + '</td><td style="color:#16a34a; font-weight:bold;">' + (parseFloat(pay.amount) || 0).toFixed(2) + ' ج.م</td></tr>';
        }).join('');
        html += '</tbody></table>';
    }

    document.getElementById('stmtDynamicContent').innerHTML = html;
}

function printCurrentPartyStatement() {
    const party = parties.find(function(p) { return p.id === currentStatementPartyId; });
    if (!party) return;

    setDynamicPageRule('@page { size: A4 portrait; margin: 8mm; } html, body, #printArea { width: 100% !important; }');
    const summaryHtml = document.getElementById('stmtMoneySummary').innerHTML;
    const contentHtml = document.getElementById('stmtDynamicContent').innerHTML;

    let printDiv = document.getElementById('printArea') || Object.assign(document.createElement('div'), { id: 'printArea' });
    document.body.appendChild(printDiv);
    printDiv.innerHTML = '<div style="font-family:Tahoma, Arial; color:#000; direction:rtl;">' +
        '<div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">' +
            '<h1 style="margin:0;">' + COMPANY_INFO.name + '</h1>' +
            '<p>تليفون: ' + COMPANY_INFO.phone + '</p>' +
        '</div>' +
        '<div style="text-align:center; margin-bottom:12px;">' +
            '<h2 style="margin:0 0 6px 0;">كشف حساب: ' + party.name + '</h2>' +
            '<div style="display:flex; justify-content:space-around; border:1.5px solid #000; padding:8px; background:#f1f5f9;">' + summaryHtml + '</div>' +
        '</div>' + contentHtml + '</div>';

    setTimeout(function() { window.print(); }, 120);
}

// ==========================================
// 11. الخزينة والعمال ولوحة التحكم (Dashboard)
// ==========================================
function addTreasuryTransaction() {
    if (currentUserRole !== 'admin') return;
    const type = document.getElementById('transType').value;
    const method = document.getElementById('transMethod').value;
    const amount = parseFloat(document.getElementById('transAmount').value) || 0;
    const note = document.getElementById('transNote').value.trim() || 'حركة يدوية';
    if (amount <= 0) return alert('⚠️ أدخل مبلغاً صحيحاً!');

    treasury.transactions.unshift({
        date: new Date().toLocaleDateString('ar-EG'),
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        type: type === 'in' ? 'إيداع' : 'مصروفات',
        method: method,
        amount: amount,
        note: note
    });
    document.getElementById('transAmount').value = '';
    document.getElementById('transNote').value = '';
    saveAll();
}

function deleteTreasuryTransaction(idx) {
    if (currentUserRole !== 'admin') return;
    if (!confirm('⚠️ حذف هذه الحركة من الخزينة؟')) return;
    treasury.transactions.splice(idx, 1);
    saveAll();
}

function resetAllTreasuryAndProfit() {
    if (currentUserRole !== 'admin') return;
    if (!confirm('⚠️ هل تريد تصفير الخزينة وسجل الحركات لبداية دورة جديدة؟')) return;
    treasury = { cash: 0, vodafone: 0, instapay: 0, transactions: [] };
    saveAll();
    alert('✅ تم تصفير الخزينة بنجاح!');
}

function addEmployee() {
    if (currentUserRole !== 'admin') return;
    const name = document.getElementById('empName').value.trim();
    const baseSalary = parseFloat(document.getElementById('empSalary').value) || 0;
    if (!name || baseSalary <= 0) return alert('⚠️ أدخل اسم العامل والمرتب!');
    employees.push({ id: Date.now(), name: name, baseSalary: baseSalary, absences: 0, advances: 0 });
    document.getElementById('empName').value = '';
    document.getElementById('empSalary').value = '';
    saveAll();
}

function empAction(id, action) {
    if (currentUserRole !== 'admin') return;
    const emp = employees.find(function(e) { return e.id === id; });
    if (!emp) return;

    if (action === 'absence') emp.absences += 1;
    else if (action === 'advance') {
        const val = parseFloat(prompt('أدخل قيمة السلفة:')) || 0;
        if (val > 0) {
            emp.advances += val;
            treasury.transactions.unshift({ date: new Date().toLocaleDateString('ar-EG'), type: 'سلفة عامل', method: 'cash', amount: val, note: 'سلفة لـ ' + emp.name });
        }
    } else if (action === 'pay') {
        const net = emp.baseSalary - (emp.absences * (emp.baseSalary / 30)) - emp.advances;
        if (confirm('صرف صافي راتب (' + net.toFixed(2) + ' ج.م) لـ ' + emp.name + '؟')) {
            treasury.transactions.unshift({ date: new Date().toLocaleDateString('ar-EG'), type: 'صرف راتب', method: 'cash', amount: net, note: 'راتب ' + emp.name });
            emp.absences = 0; emp.advances = 0;
        }
    } else if (action === 'delete') {
        if (confirm('⚠️ حذف العامل "' + emp.name + '" نهائياً؟')) {
            employees = employees.filter(function(e) { return e.id !== id; });
        }
    }
    saveAll();
}

function updateDashboardStats() {
    const todayStr = new Date().toLocaleDateString('ar-EG');
    const dateEl = document.getElementById('todayDateDisplay');
    if (dateEl) dateEl.innerText = '📅 اليوم: ' + todayStr;

    let todaySales = 0, todaySalesCount = 0, todayProfit = 0;
    (invoices || []).forEach(function(inv) {
        if (inv.date === todayStr && inv.type === 'مبيعات') {
            todaySales += (parseFloat(inv.total) || 0);
            todaySalesCount++;
            let pSum = 0;
            (inv.items || []).forEach(function(it) {
                pSum += it.itemProfit !== undefined ? (parseFloat(it.itemProfit) || 0) : ((parseFloat(it.netTotal) || 0) - ((parseFloat(it.qty) || 0) * (parseFloat(it.costPrice) || 0)));
            });
            todayProfit += (pSum - (parseFloat(inv.invDiscCash) || 0));
        }
    });

    const fin = calculateFinancialSummary();
    const lowCount = (products || []).filter(function(p) { return ((p.stockMain || 0) + (p.stockSub || 0)) <= 5; }).length;
    const custDebt = (parties || []).filter(function(p) { return p.type === 'customer' && p.balance > 0; }).reduce(function(s, p) { return s + p.balance; }, 0);
    const suppDebt = (parties || []).filter(function(p) { return p.type === 'supplier' && p.balance > 0; }).reduce(function(s, p) { return s + p.balance; }, 0);

    if (document.getElementById('dashTodaySales')) document.getElementById('dashTodaySales').innerText = todaySales.toFixed(2) + ' ج.م';
    if (document.getElementById('dashTodaySalesCount')) document.getElementById('dashTodaySalesCount').innerText = todaySalesCount + ' فاتورة اليوم';
    if (document.getElementById('dashTotalCash')) document.getElementById('dashTotalCash').innerText = fin.totalCash.toFixed(2) + ' ج.م';
    if (document.getElementById('dashTodayProfit')) document.getElementById('dashTodayProfit').innerText = todayProfit.toFixed(2) + ' ج.م';
    if (document.getElementById('dashLowStock')) document.getElementById('dashLowStock').innerText = lowCount + ' صنف';
    if (document.getElementById('dashCustDebt')) document.getElementById('dashCustDebt').innerText = custDebt.toFixed(2) + ' ج.م';
    if (document.getElementById('dashSuppDebt')) document.getElementById('dashSuppDebt').innerText = suppDebt.toFixed(2) + ' ج.م';
}
// ==========================================
// 12. محرك الباركود الأوفلاين والطباعة الاحترافية
// ==========================================
function setDynamicPageRule(cssRule) {
    let pageStyle = document.getElementById('dynamicPrintPageRule');
    if (!pageStyle) {
        pageStyle = document.createElement('style');
        pageStyle.id = 'dynamicPrintPageRule';
        document.head.appendChild(pageStyle);
    }
    pageStyle.innerHTML = '@media print { ' + cssRule + ' }';
}

const CODE128_PATTERNS = [
    "11011001100","11001101100","11001100110","10010011000","10010001100","10001001100",
    "10011001000","10011000100","10001100100","11001001000","11001000100","11000100100",
    "10110011100","10011011100","10011001110","10111001100","10011101100","10011100110",
    "11001110010","11001011100","11001001110","11011100100","11001110100","11101101110",
    "11101001100","11100101100","11100100110","11101100100","11100110100","11100110010",
    "11011011000","11011000110","11000110110","10100011000","10001011000","10001000110",
    "10110001000","10001101000","10001100010","11010001000","11000101000","11000100010",
    "10110111000","10110001110","10001101110","10111011000","10111000110","10001110110",
    "11101110110","11010001110","11000101110","11011101000","11011100010","11011101110",
    "11101011000","11101000110","11100010110","11101101000","11101100010","11100011010",
    "11101111010","11001000010","11110001010","10100110000","10100001100","10010110000",
    "10010000110","10000101100","10000100110","10110010000","10110000100","10011010000",
    "10011000010","10000110100","10000110010","11000010010","11001010000","11110111010",
    "11000010100","10001111010","10100111100","10010111100","10010011110","10111100100",
    "10011110100","10011110010","11110100100","11110010100","11110010010","11011011110",
    "11011110110","11110110110","10101111000","10100011110","10001011110","10111101000",
    "10111100010","11110101000","11110100010","10111011110","10111101110","11101011110",
    "11110101110","11010000100","11010010000","11010011100","1100011101011"
];

function encodeCode128B(text) {
    const str = String(text || '100001').replace(/[^\x20-\x7E]/g, '0');
    let checksum = 104;
    let bits = CODE128_PATTERNS[104];
    for (let i = 0; i < str.length; i++) {
        const val = str.charCodeAt(i) - 32;
        checksum += val * (i + 1);
        bits += CODE128_PATTERNS[val];
    }
    bits += CODE128_PATTERNS[checksum % 103];
    bits += CODE128_PATTERNS[106];
    return bits;
}

function buildBarcodeDataUrl(codeText) {
    const bits = encodeCode128B(codeText);
    const unitW = Math.max(1, Math.round(parseFloat(barcodeSettings.barWidth) || 2));
    const height = Math.max(20, parseInt(barcodeSettings.barHeight) || 30);
    const quietZone = 10 * unitW;
    const canvas = document.createElement('canvas');
    canvas.width = (bits.length * unitW) + (quietZone * 2);
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    for (let i = 0; i < bits.length; i++) {
        if (bits[i] === '1') ctx.fillRect(quietZone + (i * unitW), 0, unitW, height);
    }
    return canvas.toDataURL('image/png');
}

function generateSingleStickerHtml(code, itemName, itemPrice) {
    const s = barcodeSettings;
    const imgSrc = buildBarcodeDataUrl(code);
    const footerParts = [];
    if (s.showCode) footerParts.push(code);
    if (s.showPrice) footerParts.push(itemPrice + ' ج.م');

    const barWidthPct = Math.min(95, Math.max(30, Math.round((parseFloat(s.barWidth) || 1.5) * 50)));
    const barHeightPx = Math.min(70, Math.max(12, parseInt(s.barHeight) || 28));

    return '<div class="single-barcode-sticker" style="font-family:Tahoma, Arial, sans-serif; color:#000; background:#fff; overflow:hidden;">' +
        (s.showCompany ? '<div style="font-size:' + s.companyFontSize + 'px; font-weight:bold; line-height:1.1; white-space:nowrap; width:100%; text-align:center;">' + COMPANY_INFO.name + '</div>' : '') +
        (s.showName ? '<div style="font-size:' + s.nameFontSize + 'px; font-weight:900; line-height:1.15; margin:0.4mm 0; white-space:nowrap; width:100%; text-align:center;">' + itemName + '</div>' : '') +
        '<div style="width:100%; text-align:center; line-height:0;"><img src="' + imgSrc + '" style="display:inline-block; width:' + barWidthPct + '% !important; height:' + barHeightPx + 'px !important; object-fit:fill !important;"></div>' +
        (footerParts.length > 0 ? '<div style="font-size:' + (s.footerFontSize || 8.5) + 'px; font-weight:900; line-height:1.1; margin-top:0.4mm; width:100%; text-align:center;">' + footerParts.join(' | ') + '</div>' : '') +
    '</div>';
}

function printProductBarcode(code, name, defaultQty) {
    const prod = (products || []).find(function(p) { return String(p.code).trim() === String(code).trim(); });
    const itemName = name || (prod ? prod.name : 'صنف');
    const itemPrice = prod ? (parseFloat(prod.sellPrice) || 0).toFixed(2) : '0.00';

    const qtyInput = prompt('طباعة باركود للصنف: ' + itemName + '\nأدخل عدد الاستيكرات:', defaultQty && defaultQty > 0 ? String(defaultQty) : '1');
    if (qtyInput === null) return;
    const copies = Math.max(1, parseInt(qtyInput) || 1);

    const rawW = parseFloat(barcodeSettings.widthMm) || 50;
    const rawH = parseFloat(barcodeSettings.heightMm) || 25;
    const mode = barcodeSettings.orientationMode || 'horizontal';
    const pageW = mode === 'swap_dims' ? rawH : rawW;
    const pageH = mode === 'swap_dims' ? rawW : rawH;

    setDynamicPageRule(
        '@page { size: ' + pageW + 'mm ' + pageH + 'mm !important; margin: 0mm !important; }' +
        'html, body, #printArea { width: ' + pageW + 'mm !important; height: auto !important; margin: 0 !important; padding: 0 !important; }' +
        '.single-barcode-sticker { width: ' + pageW + 'mm !important; height: ' + pageH + 'mm !important; box-sizing: border-box !important; padding: 1mm 1.5mm !important; margin: 0 !important; overflow: hidden !important; display: flex !important; flex-direction: column !important; justify-content: center !important; align-items: center !important; text-align: center !important; page-break-after: always !important; break-after: page !important; page-break-inside: avoid !important; break-inside: avoid !important; ' + (mode === 'vertical_rotate' ? 'transform: rotate(90deg) !important;' : '') + ' }' +
        '.single-barcode-sticker:last-child { page-break-after: auto !important; break-after: auto !important; }'
    );

    let printDiv = document.getElementById('printArea') || Object.assign(document.createElement('div'), { id: 'printArea' });
    document.body.appendChild(printDiv);
    let html = '';
    for (let i = 0; i < copies; i++) html += generateSingleStickerHtml(code, itemName, itemPrice);
    printDiv.innerHTML = html;
    setTimeout(function() { window.print(); }, 150);
}
// ==========================================
// 13. مصمم الباركود وطباعة الفواتير (A4 + 80mm)
// ==========================================
function openBarcodeDesignerModal() {
    const s = barcodeSettings;
    const body =
        '<div style="background:#f1f5f9; padding:12px; border-radius:10px; margin-bottom:12px; text-align:center; border:1px dashed #64748b;">' +
            '<div style="font-size:0.82rem; color:#475569; margin-bottom:6px; font-weight:bold;">معاينة حية للاستيكر:</div>' +
            '<div id="bcPreviewBox" style="display:inline-flex; justify-content:center; align-items:center; background:#fff; border:1.5px solid #000; border-radius:4px; overflow:hidden;"></div>' +
        '</div>' +
        '<div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-bottom:12px;">' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">العرض (مم):</label><input type="number" id="bc_w" value="' + s.widthMm + '" oninput="refreshBcPreview()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">الارتفاع (مم):</label><input type="number" id="bc_h" value="' + s.heightMm + '" oninput="refreshBcPreview()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">ارتفاع الشرط:</label><input type="number" id="bc_bh" value="' + s.barHeight + '" oninput="refreshBcPreview()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">سُمك الشرط:</label><input type="number" id="bc_bw" value="' + s.barWidth + '" step="0.1" oninput="refreshBcPreview()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">خط الشركة:</label><input type="number" id="bc_cs" value="' + s.companyFontSize + '" step="0.5" oninput="refreshBcPreview()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.82rem; font-weight:bold;">خط الصنف:</label><input type="number" id="bc_ns" value="' + s.nameFontSize + '" step="0.5" oninput="refreshBcPreview()" style="width:100%;"></div>' +
        '</div>' +
        '<div style="display:flex; gap:14px; justify-content:center; flex-wrap:wrap; margin-bottom:14px;">' +
            '<label><input type="checkbox" id="bc_sc"' + (s.showCompany ? ' checked' : '') + ' onchange="refreshBcPreview()"> اسم الشركة</label>' +
            '<label><input type="checkbox" id="bc_sn"' + (s.showName ? ' checked' : '') + ' onchange="refreshBcPreview()"> اسم الصنف</label>' +
            '<label><input type="checkbox" id="bc_sk"' + (s.showCode ? ' checked' : '') + ' onchange="refreshBcPreview()"> الكود</label>' +
            '<label><input type="checkbox" id="bc_sp"' + (s.showPrice ? ' checked' : '') + ' onchange="refreshBcPreview()"> السعر</label>' +
        '</div>' +
        '<div style="text-align:center;"><button type="button" class="btn-save" onclick="saveBcDesigner()">💾 حفظ الإعدادات</button></div>';

    openUniversalModal('🏷️ مصمم ومقاس استيكر الباركود', 'اضبط المقاس بالملي حسب رول الاستيكرات لديك', '', body);
    refreshBcPreview();
}

function refreshBcPreview() {
    barcodeSettings.widthMm = parseFloat(document.getElementById('bc_w').value) || 50;
    barcodeSettings.heightMm = parseFloat(document.getElementById('bc_h').value) || 25;
    barcodeSettings.barHeight = parseInt(document.getElementById('bc_bh').value) || 28;
    barcodeSettings.barWidth = parseFloat(document.getElementById('bc_bw').value) || 1.5;
    barcodeSettings.companyFontSize = parseFloat(document.getElementById('bc_cs').value) || 8.5;
    barcodeSettings.nameFontSize = parseFloat(document.getElementById('bc_ns').value) || 10;
    barcodeSettings.showCompany = document.getElementById('bc_sc').checked;
    barcodeSettings.showName = document.getElementById('bc_sn').checked;
    barcodeSettings.showCode = document.getElementById('bc_sk').checked;
    barcodeSettings.showPrice = document.getElementById('bc_sp').checked;

    const box = document.getElementById('bcPreviewBox');
    if (!box) return;
    box.style.width = barcodeSettings.widthMm + 'mm';
    box.style.height = barcodeSettings.heightMm + 'mm';
    box.innerHTML = generateSingleStickerHtml('100025', 'صنف تجريبي', '150.00');
}

function saveBcDesigner() {
    refreshBcPreview();
    localStorage.setItem('erp_barcode_settings', JSON.stringify(barcodeSettings));
    closeUniversalModal();
    alert('✅ تم حفظ إعدادات الباركود بنجاح!');
}

function printCurrentInvoice(paperType) {
    const mode = tabToMode[currentTab];
    if (!mode) return alert('⚠️ افتح تبويب فاتورة للطباعة!');
    const items = carts[mode] || [];
    if (!items.length) return alert('⚠️ الفاتورة فارغة!');

    const titleMap = {
        sale: 'فاتورة مبيعات',
        purchase: 'فاتورة مشتريات',
        saleReturn: 'إشعار مرتجع مبيعات',
        purchaseReturn: 'إشعار مرتجع مشتريات'
    };
    const partyName = document.getElementById(mode + 'Party').value.trim() || (mode.indexOf('purchase') !== -1 ? 'مورد نقدي' : 'عميل نقدي');
    const ledger = document.getElementById(mode + 'Ledger').value.trim() || '1';
    const paySelect = document.getElementById(mode + 'Payment');
    const paymentText = paySelect ? paySelect.options[paySelect.selectedIndex].text.replace(/[^\u0600-\u06FF\s]/g, '').trim() : 'كاش';

    const details = getInvoiceDiscountDetails(mode);
    const total = details.finalNetTotal;
    const paidRaw = document.getElementById(mode + 'Paid') ? document.getElementById(mode + 'Paid').value.trim() : '';
    const paid = paidRaw !== '' ? Math.min(total, Math.max(0, parseFloat(paidRaw) || 0)) : (paySelect && paySelect.value === 'credit' ? 0 : total);
    const remaining = Math.max(0, total - paid);

    const nowDate = new Date().toLocaleDateString('ar-EG');
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    let printDiv = document.getElementById('printArea') || Object.assign(document.createElement('div'), { id: 'printArea' });
    document.body.appendChild(printDiv);

             if (paperType === 'thermal') {
        setDynamicPageRule('@page { margin: 2mm !important; } html, body, #printArea { width: 100% !important; margin: 0 !important; padding: 0 !important; }');

        const rows = items.map(function(i) {
            const p = mode === 'purchase' ? i.buyPrice : i.price;
            return '<tr>' +
                '<td style="text-align:right; padding:10px 6px; border:2px solid #000; font-weight:900; font-size:16px;">' + i.name + '</td>' +
                '<td style="text-align:center; padding:10px 4px; border:2px solid #000; font-weight:900; font-size:16px;">' + i.qty + '</td>' +
                '<td style="text-align:center; padding:10px 4px; border:2px solid #000; font-weight:bold; font-size:15px;">' + p.toFixed(2) + '</td>' +
                '<td style="text-align:center; padding:10px 4px; border:2px solid #000; font-weight:900; font-size:16px;">' + i.netTotal.toFixed(2) + '</td>' +
            '</tr>';
        }).join('');

        printDiv.innerHTML =
            '<div style="width:100%; padding:10px; border:3px solid #000; box-sizing:border-box; font-family:Tahoma, Arial, sans-serif; color:#000; direction:rtl;">' +
                '<div style="text-align:center; border-bottom:2.5px solid #000; padding-bottom:8px; margin-bottom:10px;">' +
                    '<div style="font-size:24px; font-weight:900;">' + COMPANY_INFO.name + '</div>' +
                    '<div style="font-size:14px; font-weight:bold; margin-top:4px;">ت: ' + COMPANY_INFO.phone + '</div>' +
                '</div>' +
                '<div style="font-size:14px; font-weight:bold; margin-bottom:10px; line-height:1.8;">' +
                    '<div style="display:flex; justify-content:space-between;"><span>' + titleMap[mode] + ' #' + ledger + '</span><span>(' + paymentText + ')</span></div>' +
                    '<div>العميل/المورد: ' + partyName + '</div>' +
                    '<div style="display:flex; justify-content:space-between;"><span>التاريخ: ' + nowDate + '</span><span>' + nowTime + '</span></div>' +
                '</div>' +
                '<table style="width:100%; border-collapse:collapse; table-layout:fixed; margin-bottom:12px;">' +
                    '<colgroup><col style="width:43%;"><col style="width:15%;"><col style="width:20%;"><col style="width:22%;"></colgroup>' +
                    '<thead><tr style="background:#e2e8f0; font-size:15px; font-weight:900;">' +
                        '<th style="text-align:right; padding:10px 6px; border:2px solid #000;">الصنف</th>' +
                        '<th style="text-align:center; padding:10px 4px; border:2px solid #000;">الكمية</th>' +
                        '<th style="text-align:center; padding:10px 4px; border:2px solid #000;">السعر</th>' +
                        '<th style="text-align:center; padding:10px 4px; border:2px solid #000;">الإجمالي</th>' +
                    '</tr></thead>' +
                    '<tbody>' + rows + '</tbody>' +
                '</table>' +
                (details.totalDiscount > 0 ? '<div style="display:flex; justify-content:space-between; font-size:16px; font-weight:bold; margin-bottom:6px;"><span>الخصم:</span><span>-' + details.totalDiscount.toFixed(2) + ' ج.م</span></div>' : '') +
                '<div style="display:flex; justify-content:space-between; font-size:20px; font-weight:900; border-top:2.5px solid #000; border-bottom:2.5px solid #000; padding:10px 4px; margin:6px 0;">' +
                    '<span>الصافي المطلوب:</span><span>' + total.toFixed(2) + ' ج.م</span>' +
                '</div>' +
                '<div style="display:flex; justify-content:space-between; font-size:16px; font-weight:900; margin-top:8px;">' +
                    '<span>المدفوع: ' + paid.toFixed(2) + '</span>' +
                    '<span>المتبقي: ' + remaining.toFixed(2) + '</span>' +
                '</div>' +
                '<div style="text-align:center; margin-top:12px; font-size:14px; font-weight:bold;">شكراً لتعاملكم معنا</div>' +
            '</div>';
    } else {

        setDynamicPageRule('@page { size: A4 portrait; margin: 8mm; } html, body, #printArea { width: 100% !important; }');
        const rows = items.map(function(i, idx) {
            const p = mode === 'purchase' ? i.buyPrice : i.price;
            return '<tr>' +
                '<td style="border:1.5px solid #000; padding:10px; font-weight:bold;">' + (idx + 1) + '</td>' +
                '<td style="border:1.5px solid #000; padding:10px; text-align:right; font-weight:900; font-size:16px;">' + i.name + '</td>' +
                '<td style="border:1.5px solid #000; padding:10px; font-weight:bold; font-size:16px;">' + i.qty + '</td>' +
                '<td style="border:1.5px solid #000; padding:10px; font-size:15px;">' + p.toFixed(2) + '</td>' +
                '<td style="border:1.5px solid #000; padding:10px; font-size:15px;">' + (i.discount || 0).toFixed(2) + '</td>' +
                '<td style="border:1.5px solid #000; padding:10px; font-weight:900; font-size:16px;">' + i.netTotal.toFixed(2) + '</td>' +
            '</tr>';
        }).join('');

        printDiv.innerHTML =
            '<div style="width:100%; font-family:Tahoma, Arial, sans-serif; color:#000; direction:rtl; box-sizing:border-box;">' +
                '<div style="display:flex; justify-content:space-between; align-items:center; border:2.5px solid #000; border-radius:10px; padding:14px 20px; margin-bottom:14px; background:#f8fafc;">' +
                    '<div><h1 style="margin:0; font-size:26px; font-weight:900;">' + COMPANY_INFO.name + '</h1><p style="margin:4px 0 0 0; font-size:15px;">إدارة: <strong>' + COMPANY_INFO.owner + '</strong> | تليفون: <strong>' + COMPANY_INFO.phone + '</strong></p></div>' +
                    '<div style="text-align:center; background:#0f172a; color:#fff; padding:10px 18px; border-radius:8px;"><div style="font-size:18px; font-weight:900;">' + titleMap[mode] + '</div><div style="font-size:15px; margin-top:3px;">رقم #' + ledger + '</div></div>' +
                '</div>' +
                '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; background:#f1f5f9; padding:10px 16px; border:1.5px solid #000; border-radius:8px; margin-bottom:14px; font-size:15px;">' +
                    '<span>الطرف: <strong>' + partyName + '</strong></span>' +
                    '<span>طريقة الدفع: <strong>' + paymentText + '</strong></span>' +
                    '<span>التاريخ: <strong>' + nowDate + '</strong></span>' +
                    '<span>الوقت: <strong>' + nowTime + '</strong></span>' +
                '</div>' +
                '<table style="width:100%; border-collapse:collapse; text-align:center;">' +
                    '<thead><tr style="background:#1e293b; color:#fff;"><th style="border:1.5px solid #000; padding:11px;">م</th><th style="border:1.5px solid #000; padding:11px;">بيان الصنف</th><th style="border:1.5px solid #000; padding:11px;">الكمية</th><th style="border:1.5px solid #000; padding:11px;">السعر</th><th style="border:1.5px solid #000; padding:11px;">الخصم</th><th style="border:1.5px solid #000; padding:11px;">الإجمالي</th></tr></thead>' +
                    '<tbody>' + rows + '</tbody>' +
                '</table>' +
                '<div style="margin-top:16px; border:2.5px solid #000; border-radius:10px; padding:14px 20px; background:#f8fafc; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">' +
                    '<div style="font-size:16px;">' +
                        '<div>إجمالي الخصومات: <strong>' + details.totalDiscount.toFixed(2) + ' ج.م</strong></div>' +
                        '<div style="margin-top:4px;">المدفوع: <strong>' + paid.toFixed(2) + ' ج.م</strong> | المتبقي: <strong>' + remaining.toFixed(2) + ' ج.م</strong></div>' +
                    '</div>' +
                    '<div style="font-size:24px; font-weight:900; background:#0f172a; color:#fff; padding:10px 18px; border-radius:8px;">' +
                        'الصافي النهائي: ' + total.toFixed(2) + ' ج.م' +
                    '</div>' +
                '</div>' +
            '</div>';
    }
    setTimeout(function() { window.print(); }, 120);
}

// ==========================================
// 14-أ. محرك البحث الزمني الدقيق (يوم / شهر / سنة / ساعة)
// ==========================================
function normalizeArabicDigits(str) {
    return String(str || '').replace(/[٠-٩]/g, function(d) {
        return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);
    }).trim();
}

function openAdvancedTimeSearchReport() {
    const toolbar =
        '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px; background:#f8fafc; padding:12px; border-radius:10px; border:1px solid #cbd5e1;">' +
            '<div><label style="font-size:0.8rem; font-weight:bold;">اليوم (مثال 28):</label><input type="text" id="ts_day" placeholder="الكل" oninput="runAdvancedTimeFilter()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.8rem; font-weight:bold;">الشهر (مثال 12):</label><input type="text" id="ts_month" placeholder="الكل" oninput="runAdvancedTimeFilter()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.8rem; font-weight:bold;">السنة (مثال 2026):</label><input type="text" id="ts_year" placeholder="الكل" oninput="runAdvancedTimeFilter()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.8rem; font-weight:bold;">الساعة (مثال 09 أو 21):</label><input type="text" id="ts_hour" placeholder="الكل" oninput="runAdvancedTimeFilter()" style="width:100%;"></div>' +
            '<div><label style="font-size:0.8rem; font-weight:bold;">نوع الحركة:</label>' +
                '<select id="ts_type" onchange="runAdvancedTimeFilter()" style="width:100%;">' +
                    '<option value="">الكل</option>' +
                    '<option value="مبيعات">مبيعات</option>' +
                    '<option value="مشتريات">مشتريات</option>' +
                    '<option value="مرتجع مبيعات">مرتجع مبيعات</option>' +
                    '<option value="مرتجع مشتريات">مرتجع مشتريات</option>' +
                '</select>' +
            '</div>' +
        '</div>' +
        '<div id="ts_summaryBar" style="display:flex; gap:15px; flex-wrap:wrap; justify-content:space-around; background:#eff6ff; padding:10px; border-radius:8px; margin-top:10px; font-weight:bold; border:1px solid #93c5fd;"></div>';

    const body =
        '<table><thead><tr><th>التاريخ</th><th>الساعة</th><th>النوع</th><th>الرقم</th><th>العميل / المورد</th><th>الأصناف</th><th>الإجمالي</th><th>الربح</th></tr></thead>' +
        '<tbody id="ts_resultsBody"></tbody></table>';

    openUniversalModal('⏰ البحث الزمني الدقيق في الفواتير والأرباح', 'ابحث باليوم أو الشهر أو السنة أو الساعة (أو اجمع بينهم)', toolbar, body);
    runAdvancedTimeFilter();
}

function runAdvancedTimeFilter() {
    const qDay = normalizeArabicDigits(document.getElementById('ts_day').value);
    const qMonth = normalizeArabicDigits(document.getElementById('ts_month').value);
    const qYear = normalizeArabicDigits(document.getElementById('ts_year').value);
    const qHour = normalizeArabicDigits(document.getElementById('ts_hour').value);
    const qType = document.getElementById('ts_type').value;

    let totalSales = 0, totalPurchases = 0, totalProfit = 0;

    const matched = (invoices || []).filter(function(inv) {
        if (qType && inv.type !== qType) return false;
        const cleanDate = normalizeArabicDigits(inv.date);
        const parts = cleanDate.split(/[\/\-]/);
        const d = parts[0] ? String(parseInt(parts[0], 10)) : '';
        const m = parts[1] ? String(parseInt(parts[1], 10)) : '';
        const y = parts[2] ? parts[2].trim() : '';

        if (qDay && d !== String(parseInt(qDay, 10))) return false;
        if (qMonth && m !== String(parseInt(qMonth, 10))) return false;
        if (qYear && y.indexOf(qYear) === -1) return false;

        if (qHour) {
            const cleanTime = normalizeArabicDigits(inv.time || '');
            const hourPart = cleanTime.split(':')[0] || '';
            if (hourPart.indexOf(qHour) === -1 && cleanTime.indexOf(qHour) === -1) return false;
        }
        return true;
    });

    const rowsHtml = matched.map(function(inv) {
        let invProfit = 0;
        if (inv.type === 'مبيعات' || inv.type === 'مرتجع مبيعات') {
            (inv.items || []).forEach(function(it) {
                const p = it.itemProfit !== undefined ? (parseFloat(it.itemProfit) || 0) : ((parseFloat(it.netTotal) || 0) - ((parseFloat(it.qty) || 0) * (parseFloat(it.costPrice) || 0)));
                invProfit += p;
            });
            invProfit -= (parseFloat(inv.invDiscCash) || 0);
            if (inv.type === 'مرتجع مبيعات') invProfit = -invProfit;
        }

        if (inv.type === 'مبيعات') totalSales += (parseFloat(inv.total) || 0);
        else if (inv.type === 'مشتريات') totalPurchases += (parseFloat(inv.total) || 0);
        totalProfit += invProfit;

        const itemsDesc = (inv.items || []).map(function(i) { return i.name + ' (' + i.qty + ')'; }).join('، ');
        return '<tr>' +
            '<td>' + inv.date + '</td>' +
            '<td><strong style="color:#0369a1;">' + (inv.time || '--:--') + '</strong></td>' +
            '<td><strong>' + inv.type + '</strong></td>' +
            '<td>#' + inv.ledger + '</td>' +
            '<td>' + inv.partyName + '</td>' +
            '<td style="font-size:0.82rem; max-width:200px;">' + itemsDesc + '</td>' +
            '<td><strong>' + (parseFloat(inv.total) || 0).toFixed(2) + '</strong></td>' +
            '<td style="color:' + (invProfit >= 0 ? '#16a34a' : '#dc2626') + '; font-weight:bold;">' + invProfit.toFixed(2) + '</td>' +
        '</tr>';
    }).join('');

    document.getElementById('ts_summaryBar').innerHTML =
        '<span>عدد الفواتير: <strong style="color:#1e3a8a;">' + matched.length + '</strong></span>' +
        '<span>إجمالي المبيعات: <strong style="color:#16a34a;">' + totalSales.toFixed(2) + ' ج.م</strong></span>' +
        '<span>إجمالي المشتريات: <strong style="color:#ea580c;">' + totalPurchases.toFixed(2) + ' ج.م</strong></span>' +
        '<span>صافي الربح في الفترة: <strong style="color:#7c3aed;">' + totalProfit.toFixed(2) + ' ج.م</strong></span>';

    document.getElementById('ts_resultsBody').innerHTML = rowsHtml || '<tr><td colspan="8" style="color:#64748b; padding:15px;">لا توجد فواتير مطابقة لهذا التوقيت.</td></tr>';
}
// ==========================================
// 14-ب. تقارير اليومية، الشهري، تحليل المبيعات، وكارت الصنف
// ==========================================
function showDailyClosingReport() {
    const todayStr = new Date().toLocaleDateString('ar-EG');
    const todayTrans = (treasury.transactions || []).filter(function(t) { return t.date === todayStr; });
    let totalIn = 0, totalOut = 0;

    todayTrans.forEach(function(t) {
        const amt = parseFloat(t.amount) || 0;
        if (['وارد مبيعات', 'تحصيل آجل', 'إيداع', 'مرتجع مشتريات'].indexOf(t.type) !== -1) totalIn += amt;
        else totalOut += amt;
    });

    const netToday = totalIn - totalOut;
    const body =
        '<div style="display:flex; gap:15px; justify-content:space-around; background:#f8fafc; padding:12px; border-radius:10px; margin-bottom:14px; font-weight:bold;">' +
            '<span style="color:#16a34a;">الوارد اليوم: +' + totalIn.toFixed(2) + ' ج.م</span>' +
            '<span style="color:#dc2626;">المنصرف اليوم: -' + totalOut.toFixed(2) + ' ج.م</span>' +
            '<span style="color:#1e3a8a;">صافي الدرج: ' + netToday.toFixed(2) + ' ج.م</span>' +
        '</div>' +
        '<table><thead><tr><th>النوع</th><th>الطريقة</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
        (todayTrans.map(function(t) {
            return '<tr><td><strong>' + t.type + '</strong></td><td>' + t.method + '</td><td>' + (parseFloat(t.amount) || 0).toFixed(2) + '</td><td>' + t.note + '</td></tr>';
        }).join('') || '<tr><td colspan="4">لا توجد حركات مسجلة اليوم.</td></tr>') +
        '</tbody></table>';

    openUniversalModal('📅 تقرير تقفيل اليومية (' + todayStr + ')', 'عدد حركات اليوم: ' + todayTrans.length, '', body);
}

function openTodayInvoicesAndProfitReport() {
    const todayStr = new Date().toLocaleDateString('ar-EG');
    const todayInvs = (invoices || []).filter(function(inv) { return inv.date === todayStr; });
    const rows = todayInvs.map(function(inv) {
        return '<tr><td><strong>' + inv.type + '</strong></td><td>#' + inv.ledger + '</td><td>' + (inv.time || '-') + '</td><td>' + inv.partyName + '</td><td><strong>' + (parseFloat(inv.total) || 0).toFixed(2) + ' ج.م</strong></td></tr>';
    }).join('');
    openUniversalModal('🧾 فواتير اليوم (' + todayStr + ')', 'إجمالي الفواتير: ' + todayInvs.length, '',
        '<table><thead><tr><th>النوع</th><th>الرقم</th><th>الساعة</th><th>الطرف</th><th>الإجمالي</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5">لا توجد فواتير اليوم.</td></tr>') + '</tbody></table>');
}

function showMonthlyReportModalNow() {
    const map = {};
    (invoices || []).forEach(function(inv) {
        if (inv.type !== 'مبيعات' && inv.type !== 'مرتجع مبيعات') return;
        const parts = String(inv.date || '').split(/[\/\-]/);
        const key = parts.length >= 3 ? (parts[1].padStart(2, '0') + ' / ' + parts[2]) : inv.date;
        if (!map[key]) map[key] = { key: key, sales: 0, profit: 0 };
        let pSum = 0;
        (inv.items || []).forEach(function(it) {
            pSum += it.itemProfit !== undefined ? (parseFloat(it.itemProfit) || 0) : ((parseFloat(it.netTotal) || 0) - ((parseFloat(it.qty) || 0) * (parseFloat(it.costPrice) || 0)));
        });
        if (inv.type === 'مبيعات') { map[key].sales += inv.total; map[key].profit += (pSum - (inv.invDiscCash || 0)); }
        else { map[key].sales -= inv.total; map[key].profit -= (pSum - (inv.invDiscCash || 0)); }
    });

    const rows = Object.values(map).map(function(r) {
        return '<tr><td><strong>' + r.key + '</strong></td><td>' + r.sales.toFixed(2) + ' ج.م</td><td style="color:#16a34a; font-weight:bold;">' + r.profit.toFixed(2) + ' ج.م</td></tr>';
    }).join('');
    openUniversalModal('📆 تقرير المبيعات والأرباح الشهري', 'ملخص الأداء لكل شهر', '',
        '<table><thead><tr><th>الشهر / السنة</th><th>صافي المبيعات</th><th>إجمالي ربح المبيعات</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="3">لا توجد بيانات شهرية بعد.</td></tr>') + '</tbody></table>');
}

function openSalesAnalyticsReport() {
    const stats = {};
    (products || []).forEach(function(p) { stats[p.code] = { code: p.code, name: p.name, stock: (p.stockMain || 0) + (p.stockSub || 0), sold: 0, rev: 0 }; });
    (invoices || []).forEach(function(inv) {
        if (inv.type === 'مبيعات') {
            (inv.items || []).forEach(function(it) {
                if (stats[it.code]) { stats[it.code].sold += it.qty; stats[it.code].rev += it.netTotal; }
            });
        }
    });
    const list = Object.values(stats).sort(function(a, b) { return b.sold - a.sold; });
    const rows = list.slice(0, 80).map(function(s, idx) {
        const badge = s.sold === 0 ? '<span style="color:#dc2626;">راكد</span>' : '<span style="color:#16a34a;">نشط</span>';
        return '<tr><td>#' + (idx + 1) + '</td><td>' + s.code + '</td><td><strong>' + s.name + '</strong></td><td>' + s.sold + '</td><td>' + s.rev.toFixed(2) + '</td><td>' + s.stock + '</td><td>' + badge + '</td></tr>';
    }).join('');
    openUniversalModal('🏆 تحليل حركة الأصناف والراكد', 'ترتيب الأصناف من الأكثر مبيعاً إلى الراكد', '',
        '<table><thead><tr><th>م</th><th>الكود</th><th>الصنف</th><th>المباع</th><th>الإيراد</th><th>الرصيد</th><th>الحالة</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="7">لا توجد أصناف.</td></tr>') + '</tbody></table>');
}

function showExpensesBreakdownModal() {
    const expList = (treasury.transactions || []).filter(function(t) { return t.type === 'مصروفات' || t.type === 'صرف راتب'; });
    const rows = expList.map(function(t) {
        return '<tr><td>' + t.date + '</td><td><strong>' + t.type + '</strong></td><td style="color:#dc2626; font-weight:bold;">' + (parseFloat(t.amount) || 0).toFixed(2) + ' ج.م</td><td>' + t.note + '</td></tr>';
    }).join('');
    openUniversalModal('💸 سجل المصروفات والرواتب', 'تفاصيل كل المصروفات المخصومة من الربح', '',
        '<table><thead><tr><th>التاريخ</th><th>النوع</th><th>المبلغ</th><th>البيان</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="4">لا توجد مصروفات مسجلة.</td></tr>') + '</tbody></table>');
}

function openProductMovementCard(code) {
    const prod = products.find(function(p) { return String(p.code) === String(code); });
    if (!prod) return;
    const moves = [];
    (invoices || []).forEach(function(inv) {
        (inv.items || []).forEach(function(it) {
            if (String(it.code) === String(code)) {
                moves.push('<tr><td>' + inv.date + '</td><td><strong>' + inv.type + '</strong></td><td>#' + inv.ledger + '</td><td>' + inv.partyName + '</td><td>' + it.qty + '</td><td>' + it.netTotal.toFixed(2) + '</td></tr>');
            }
        });
    });
    openUniversalModal('📊 كارت حركة الصنف: ' + prod.name, 'الرصيد الحالي: ' + ((prod.stockMain || 0) + (prod.stockSub || 0)), '',
        '<table><thead><tr><th>التاريخ</th><th>الحركة</th><th>الفاتورة</th><th>الطرف</th><th>الكمية</th><th>القيمة</th></tr></thead><tbody>' +
        (moves.join('') || '<tr><td colspan="6">لا توجد حركات مسجلة لهذا الصنف.</td></tr>') + '</tbody></table>');
}
// ==========================================
// 15-أ1. الأقساط، الباقات، والبنود المعلقة
// ==========================================
function openInstallmentsManager() {
    const toolbar = '<button type="button" class="btn-save" onclick="addNewInstallmentPrompt()">➕ إضافة قسط / ميعاد جديد</button>';
    const rows = installmentsList.map(function(inst) {
        return '<tr><td><strong>' + inst.dueDate + '</strong></td><td>' + (inst.partyType === 'customer' ? 'عميل' : 'مورد') + '</td><td><strong>' + inst.partyName + '</strong></td><td>' + inst.amount.toFixed(2) + ' ج.م</td><td>' + (inst.paid ? '✅ مسدد' : '⏳ معلق') + '</td><td>' +
            (!inst.paid ? '<button class="btn-save" style="padding:4px 8px;" onclick="payInstallmentItem(' + inst.id + ')">تحصيل/سداد</button> ' : '') +
            '<button class="btn-clear" style="padding:4px 8px;" onclick="deleteInstallmentItem(' + inst.id + ')">🗑️</button></td></tr>';
    }).join('');
    openUniversalModal('📅 دفتر مواعيد الأقساط', 'متابعة مواعيد التحصيل والسداد', toolbar,
        '<table><thead><tr><th>الميعاد</th><th>النوع</th><th>الاسم</th><th>المبلغ</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="6">لا توجد أقساط مسجلة.</td></tr>') + '</tbody></table>');
}

function addNewInstallmentPrompt() {
    const typeChoice = prompt('1 = تحصيل من عميل | 2 = سداد لمورد', '1');
    if (!typeChoice) return;
    const partyName = prompt('اسم العميل أو المورد:');
    if (!partyName) return;
    const amount = parseFloat(prompt('قيمة القسط (ج.م):')) || 0;
    if (amount <= 0) return;
    const dueDate = prompt('تاريخ الاستحقاق (مثال: 2026-12-30):', new Date().toISOString().slice(0, 10));
    if (!dueDate) return;
    installmentsList.push({ id: Date.now(), partyType: typeChoice === '2' ? 'supplier' : 'customer', partyName: partyName.trim(), amount: amount, dueDate: dueDate.trim(), paid: false });
    localStorage.setItem('erp_installments', JSON.stringify(installmentsList));
    openInstallmentsManager();
}

function payInstallmentItem(id) {
    const inst = installmentsList.find(function(i) { return i.id === id; });
    if (!inst) return;
    inst.paid = true;
    const date = new Date().toLocaleDateString('ar-EG');
    treasury.transactions.unshift({ date: date, type: inst.partyType === 'customer' ? 'تحصيل آجل' : 'سداد آجل', method: 'cash', amount: inst.amount, note: 'قسط - ' + inst.partyName });
    localStorage.setItem('erp_installments', JSON.stringify(installmentsList));
    saveAll();
    openInstallmentsManager();
}

function deleteInstallmentItem(id) {
    installmentsList = installmentsList.filter(function(i) { return i.id !== id; });
    localStorage.setItem('erp_installments', JSON.stringify(installmentsList));
    openInstallmentsManager();
}

function openBundlesManager() {
    const toolbar = '<button type="button" class="btn-save" onclick="createNewBundlePrompt()">➕ إنشاء عرض / باقة جديدة</button>';
    const rows = productBundles.map(function(b) {
        const desc = b.items.map(function(i) { return i.name + ' (' + i.qty + ')'; }).join(' + ');
        return '<tr><td><strong>' + b.code + '</strong></td><td>' + b.name + '</td><td>' + desc + '</td><td><strong>' + b.bundlePrice.toFixed(2) + '</strong></td><td>' +
            '<button class="btn-save" style="padding:4px 8px;" onclick="applyBundleToSale(\'' + b.code + '\')">إدراج</button> ' +
            '<button class="btn-clear" style="padding:4px 8px;" onclick="deleteBundle(\'' + b.code + '\')">🗑️</button></td></tr>';
    }).join('');
    openUniversalModal('🎁 العروض والباقات المجمعة', 'اكتب كود العرض في شاشة المبيعات لنزول أصنافه تلقائياً', toolbar,
        '<table><thead><tr><th>الكود</th><th>اسم العرض</th><th>المكونات</th><th>السعر</th><th>إجراء</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5">لا توجد عروض مسجلة.</td></tr>') + '</tbody></table>');
}

function createNewBundlePrompt() {
    const code = prompt('كود العرض (مثال: OFF1):');
    if (!code) return;
    const name = prompt('اسم العرض:');
    if (!name) return;
    const items = [];
    while (true) {
        const ic = prompt('أدخل كود الصنف للإضافة (أو اضغط Cancel للانتهاء):');
        if (!ic) break;
        const prod = products.find(function(p) { return String(p.code).trim() === ic.trim(); });
        if (!prod) { alert('⚠️ الصنف غير موجود!'); continue; }
        const q = parseFloat(prompt('الكمية لـ ' + prod.name + ':', '1')) || 1;
        items.push({ code: prod.code, name: prod.name, qty: q });
    }
    if (!items.length) return;
    const price = parseFloat(prompt('سعر الباقة بالكامل:')) || 0;
    if (price <= 0) return;
    productBundles.push({ code: code.trim(), name: name.trim(), items: items, bundlePrice: price });
    localStorage.setItem('erp_product_bundles', JSON.stringify(productBundles));
    openBundlesManager();
}

function applyBundleToSale(bundleCode) {
    const b = productBundles.find(function(x) { return String(x.code).toLowerCase() === String(bundleCode).toLowerCase(); });
    if (!b) return;
    const unitShare = b.bundlePrice / b.items.length;
    b.items.forEach(function(it) {
        document.getElementById('sale_code').value = it.code;
        document.getElementById('sale_name').value = it.name;
        document.getElementById('sale_qty').value = it.qty;
        document.getElementById('sale_price').value = (unitShare / it.qty).toFixed(2);
        document.getElementById('sale_discount').value = '0';
        addEntryToCart('sale');
    });
    closeUniversalModal();
}

function deleteBundle(code) {
    productBundles = productBundles.filter(function(b) { return b.code !== code; });
    localStorage.setItem('erp_product_bundles', JSON.stringify(productBundles));
    openBundlesManager();
}
// ==========================================
// 15-أ2. البنود المعلقة، المفكرة، والبحث الشامل
// ==========================================
function holdSingleSaleItem(index) {
    const item = (carts.sale || [])[index];
    if (!item) return;
    const note = prompt('ملاحظة لتعليق الصنف (' + item.name + '):', document.getElementById('saleParty').value || 'عميل');
    if (note === null) return;
    heldSaleItems.unshift({ id: Date.now(), customer: note, item: JSON.parse(JSON.stringify(item)) });
    carts.sale.splice(index, 1);
    localStorage.setItem('erp_held_sale_items', JSON.stringify(heldSaleItems));
    syncAutoPaidAmount('sale');
    syncCurrentInvoiceToSystem('sale');
}

function showIndependentHeldItemsModal() {
    const rows = heldSaleItems.map(function(h, idx) {
        return '<tr><td><strong>' + h.customer + '</strong></td><td>' + h.item.name + '</td><td>' + h.item.qty + '</td><td>' + h.item.netTotal.toFixed(2) + '</td><td>' +
            '<button class="btn-save" style="padding:4px 8px;" onclick="restoreHeldItem(' + idx + ')">إرجاع للفاتورة</button> ' +
            '<button class="btn-clear" style="padding:4px 8px;" onclick="deleteHeldItem(' + idx + ')">🗑️</button></td></tr>';
    }).join('');
    openUniversalModal('⏸️ البنود المعلقة', 'إرجاع أي بند معلق إلى فاتورة المبيعات الحالية', '',
        '<table><thead><tr><th>العميل</th><th>الصنف</th><th>الكمية</th><th>الصافي</th><th>إجراء</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="5">لا توجد بنود معلقة.</td></tr>') + '</tbody></table>');
}

function restoreHeldItem(idx) {
    const h = heldSaleItems[idx];
    if (!h) return;
    carts.sale.push(h.item);
    heldSaleItems.splice(idx, 1);
    localStorage.setItem('erp_held_sale_items', JSON.stringify(heldSaleItems));
    syncAutoPaidAmount('sale');
    syncCurrentInvoiceToSystem('sale');
    showIndependentHeldItemsModal();
}

function deleteHeldItem(idx) {
    heldSaleItems.splice(idx, 1);
    localStorage.setItem('erp_held_sale_items', JSON.stringify(heldSaleItems));
    showIndependentHeldItemsModal();
}

function calcSingleSaleItemChange(index) {
    const item = (carts.sale || [])[index];
    if (!item) return;
    const paid = parseFloat(prompt('المطلوب: ' + item.netTotal.toFixed(2) + ' ج.م\nأدخل المبلغ المدفوع:'));
    if (isNaN(paid)) return;
    alert('💰 الباقي للعميل: ' + (paid - item.netTotal).toFixed(2) + ' ج.م');
}

function openShopNotesManager() {
    const toolbar = '<button type="button" class="btn-save" onclick="addShopNote()">➕ إضافة ملاحظة</button>';
    const rows = shopDailyNotes.map(function(n) {
        return '<tr><td>' + n.date + '</td><td style="text-align:right;"><strong>' + n.text + '</strong></td><td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteShopNote(' + n.id + ')">🗑️</button></td></tr>';
    }).join('');
    openUniversalModal('📝 مفكرة وملاحظات المحل', 'سجل نواقص البضاعة والتنبيهات اليومية', toolbar,
        '<table><thead><tr><th>التاريخ</th><th>الملاحظة</th><th>حذف</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="3">المفكرة فارغة.</td></tr>') + '</tbody></table>');
}

function addShopNote() {
    const t = prompt('اكتب الملاحظة:');
    if (!t || !t.trim()) return;
    shopDailyNotes.unshift({ id: Date.now(), date: new Date().toLocaleDateString('ar-EG'), text: t.trim() });
    localStorage.setItem('erp_shop_notes', JSON.stringify(shopDailyNotes));
    updateBadges();
    openShopNotesManager();
}

function deleteShopNote(id) {
    shopDailyNotes = shopDailyNotes.filter(function(n) { return n.id !== id; });
    localStorage.setItem('erp_shop_notes', JSON.stringify(shopDailyNotes));
    updateBadges();
    openShopNotesManager();
}

function openGlobalInvoiceSearch() {
    const toolbar = '<input type="text" id="gInvSearch" placeholder="ابحث برقم الفاتورة أو اسم العميل أو الصنف..." oninput="runGlobalInvSearch()" style="width:100%;">';
    openUniversalModal('🔍 البحث الشامل في الفواتير', 'اضغط فتح للانتقال مباشرة إلى الفاتورة', toolbar,
        '<table><thead><tr><th>النوع</th><th>الرقم</th><th>التاريخ</th><th>الطرف</th><th>الإجمالي</th><th>فتح</th></tr></thead><tbody id="gInvBody"></tbody></table>');
    runGlobalInvSearch();
}

function runGlobalInvSearch() {
    const q = (document.getElementById('gInvSearch') ? document.getElementById('gInvSearch').value : '').trim().toLowerCase();
    const matched = (invoices || []).filter(function(inv) {
        return !q || String(inv.ledger).indexOf(q) !== -1 || String(inv.partyName).toLowerCase().indexOf(q) !== -1 || (inv.items || []).some(function(i) { return String(i.name).toLowerCase().indexOf(q) !== -1; });
    });
    document.getElementById('gInvBody').innerHTML = matched.slice(0, 80).map(function(inv) {
        return '<tr><td><strong>' + inv.type + '</strong></td><td>#' + inv.ledger + '</td><td>' + inv.date + '</td><td>' + inv.partyName + '</td><td>' + inv.total.toFixed(2) + '</td><td><button class="btn-primary" style="padding:4px 8px;" onclick="jumpToInv(\'' + inv.type + '\', \'' + inv.ledger + '\')">فتح</button></td></tr>';
    }).join('') || '<tr><td colspan="6">لا توجد نتائج.</td></tr>';
}

function jumpToInv(type, ledger) {
    const map = { 'مبيعات': ['sales', 'sale'], 'مشتريات': ['purchases', 'purchase'], 'مرتجع مبيعات': ['saleReturns', 'saleReturn'], 'مرتجع مشتريات': ['purchaseReturns', 'purchaseReturn'] };
    const t = map[type];
    if (!t) return;
    closeUniversalModal();
    openTabByName(t[0]);
    document.getElementById(t[1] + 'Ledger').value = ledger;
    loadPageToCart(t[1]);
}
// ==========================================
// 15-ب1. الإعدادات والنسخ الاحتياطي وتصدير/استيراد الإكسيل
// ==========================================
function openSystemSettingsModal() {
    if (currentUserRole !== 'admin') return;
    const body =
        '<div style="display:grid; gap:12px;">' +
            '<div><label><strong>اسم المحل / الشركة:</strong></label><input type="text" id="set_compName" value="' + COMPANY_INFO.name + '" style="width:100%;"></div>' +
            '<div><label><strong>اسم الإدارة / المدير:</strong></label><input type="text" id="set_compOwner" value="' + COMPANY_INFO.owner + '" style="width:100%;"></div>' +
            '<div><label><strong>أرقام التليفون:</strong></label><input type="text" id="set_compPhone" value="' + COMPANY_INFO.phone + '" style="width:100%;"></div>' +
            '<hr>' +
            '<div><label><strong>باسورد الكاشير / الموظف:</strong></label><input type="text" id="set_cashierPass" value="' + SYSTEM_PASSWORDS.cashier + '" style="width:100%;"></div>' +
            '<div><label><strong>باسورد المدير (الأدمن):</strong></label><input type="text" id="set_adminPass" value="' + SYSTEM_PASSWORDS.admin + '" style="width:100%;"></div>' +
            '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:8px;">' +
                '<button type="button" class="btn-save" onclick="saveSystemSettings()">💾 حفظ الإعدادات</button>' +
                '<button type="button" class="btn-primary" onclick="exportFullBackup()">📥 تحميل نسخة احتياطية</button>' +
                '<button type="button" class="btn-primary" style="background:#0f766e;" onclick="document.getElementById(\'restoreBackupInput\').click()">📤 استعادة نسخة</button>' +
                '<input type="file" id="restoreBackupInput" accept=".json" style="display:none;" onchange="importFullBackup(event)">' +
            '</div>' +
        '</div>';
    openUniversalModal('⚙️ إعدادات النظام والنسخ الاحتياطي', 'تخصيص بيانات الشركة وكلمات المرور', '', body);
}

function saveSystemSettings() {
    COMPANY_INFO.name = document.getElementById('set_compName').value.trim() || COMPANY_INFO.name;
    COMPANY_INFO.owner = document.getElementById('set_compOwner').value.trim() || COMPANY_INFO.owner;
    COMPANY_INFO.phone = document.getElementById('set_compPhone').value.trim() || COMPANY_INFO.phone;
    SYSTEM_PASSWORDS.cashier = document.getElementById('set_cashierPass').value.trim() || '1';
    SYSTEM_PASSWORDS.admin = document.getElementById('set_adminPass').value.trim() || '1234';

    localStorage.setItem('erp_company_info', JSON.stringify(COMPANY_INFO));
    localStorage.setItem('erp_sys_passwords', JSON.stringify(SYSTEM_PASSWORDS));
    document.getElementById('headerCompanyName').innerText = COMPANY_INFO.name;
    closeUniversalModal();
    alert('✅ تم حفظ إعدادات النظام وكلمات المرور بنجاح!');
}

function exportFullBackup() {
    const data = { company: COMPANY_INFO, products: products, invoices: invoices, parties: parties, treasury: treasury, employees: employees, wasteRecords: wasteRecords, openingRecords: openingRecords, stockTransfers: stockTransfers, installments: installmentsList };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'نسخة_احتياطية_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
}

function importFullBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        try {
            const d = JSON.parse(ev.target.result);
            if (d.products) products = d.products;
            if (d.invoices) invoices = d.invoices;
            if (d.parties) parties = d.parties;
            if (d.treasury) treasury = d.treasury;
            if (d.employees) employees = d.employees;
            saveAll();
            alert('✅ تم استعادة النسخة الاحتياطية بنجاح!');
        } catch (err) { alert('❌ ملف غير صالح!'); }
    };
    reader.readAsText(file);
}

function exportInventoryToExcelCSV() {
    const headers = ['الكود', 'اسم الصنف', 'الرئيسي', 'الفرعي', 'سعر الشراء', 'سعر الجملة', 'سعر البيع'];
    const rows = products.map(function(p) { return [p.code, '"' + p.name + '"', p.stockMain || 0, p.stockSub || 0, p.buyPrice || 0, p.wholesalePrice || 0, p.sellPrice || 0].join(','); });
    const blob = new Blob(['\uFEFF' + headers.join(',') + '\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'المخزن_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
}

function importInventoryCSV(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        const lines = ev.target.result.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
        for (let i = 1; i < lines.length; i++) {
            const c = lines[i].split(',');
            if (!c[1]) continue;
            const code = c[0].trim() || String(1000 + i);
            const name = c[1].replace(/^"|"$/g, '').trim();
            const qM = parseFloat(c[2]) || 0, qS = parseFloat(c[3]) || 0, buy = parseFloat(c[4]) || 0, whole = parseFloat(c[5]) || 0, sell = parseFloat(c[6]) || 0;
            const ex = products.find(function(p) { return String(p.code) === code; });
            if (ex) { ex.name = name; ex.stockMain += qM; ex.stockSub += qS; ex.buyPrice = buy; ex.wholesalePrice = whole; ex.sellPrice = sell; }
            else products.push({ code: code, name: name, stockMain: qM, stockSub: qS, buyPrice: buy, avgCost: buy, wholesalePrice: whole, sellPrice: sell });
        }
        saveAll();
        alert('✅ تم استيراد الأصناف بنجاح!');
    };
    reader.readAsText(file);
}

function exportPartiesToExcelCSV(type) {
    const list = parties.filter(function(p) { return p.type === type; });
    const rows = list.map(function(p) { return ['"' + p.name + '"', p.phone, p.balance.toFixed(2)].join(','); });
    const blob = new Blob(['\uFEFFالاسم,الهاتف,الرصيد\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (type === 'customer' ? 'العملاء' : 'الموردين') + '.csv';
    a.click();
}

function exportTreasuryToExcelCSV() {
    const rows = (treasury.transactions || []).map(function(t) { return [t.date, t.type, t.method, t.amount, '"' + t.note + '"'].join(','); });
    const blob = new Blob(['\uFEFFالتاريخ,النوع,الطريقة,المبلغ,البيان\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'حركات_الخزينة.csv';
    a.click();
}
// ==========================================
// 15-ب2. التحديث الشامل للواجهات وربط زرار البحث الزمني وتشغيل النظام
// ==========================================
function updateBadges() {
    const nBtn = document.getElementById('btnNotesCount');
    if (nBtn) nBtn.innerText = '📝 مفكرة (' + shopDailyNotes.length + ')';
    const hBtn = document.getElementById('btnOpenHeldSales');
    if (hBtn) hBtn.innerText = '⏸️ البنود المعلقة (' + heldSaleItems.length + ')';
}

function renderAll() {
    filterInventory();
    renderOpeningRecords();
    renderStockTransfers();
    renderWasteRecords();
    renderItemHistory();
    updateDashboardStats();
    updateBadges();


    
    const isAdmin = currentUserRole === 'admin';
    const custBody = document.getElementById('customersBody');
    if (custBody) {
        custBody.innerHTML = parties.filter(function(p) { return p.type === 'customer'; }).map(function(p) {
            return '<tr><td><strong>' + p.name + '</strong></td><td>' + p.phone + '</td><td><strong>' + p.balance.toFixed(2) + '</strong></td>' +
                '<td><button class="btn-save" style="padding:4px 8px;" onclick="showPartyDetails(' + p.id + ')">كشف حساب</button></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px;" onclick="settleParty(' + p.id + ')">تحصيل</button></td>' +
                (isAdmin ? '<td><button class="btn-primary" style="padding:4px 8px; background:#0284c7;" onclick="editParty(' + p.id + ')">✏️</button></td>' : '') +
                (isAdmin ? '<td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteParty(' + p.id + ')">🗑️</button></td>' : '') + '</tr>';
        }).join('');
    }

    const suppBody = document.getElementById('suppliersBody');
    if (suppBody) {
        suppBody.innerHTML = parties.filter(function(p) { return p.type === 'supplier'; }).map(function(p) {
            return '<tr><td><strong>' + p.name + '</strong></td><td>' + p.phone + '</td><td><strong>' + p.balance.toFixed(2) + '</strong></td>' +
                '<td><button class="btn-save" style="padding:4px 8px;" onclick="showPartyDetails(' + p.id + ')">كشف حساب</button></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px;" onclick="settleParty(' + p.id + ')">سداد</button></td>' +
                (isAdmin ? '<td><button class="btn-primary" style="padding:4px 8px; background:#0284c7;" onclick="editParty(' + p.id + ')">✏️</button></td>' : '') +
                (isAdmin ? '<td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteParty(' + p.id + ')">🗑️</button></td>' : '') + '</tr>';
        }).join('');
    }

    

    if (document.getElementById('productsDatalist')) document.getElementById('productsDatalist').innerHTML = products.slice(0, 150).map(function(p) { return '<option value="' + p.name + '">'; }).join('');
    if (document.getElementById('customersDatalist')) document.getElementById('customersDatalist').innerHTML = parties.filter(function(p) { return p.type === 'customer'; }).map(function(c) { return '<option value="' + c.name + '">'; }).join('');
    if (document.getElementById('suppliersDatalist')) document.getElementById('suppliersDatalist').innerHTML = parties.filter(function(p) { return p.type === 'supplier'; }).map(function(s) { return '<option value="' + s.name + '">'; }).join('');

    const fin = calculateFinancialSummary();
    if (document.getElementById('balCash')) document.getElementById('balCash').innerText = (treasury.cash || 0).toFixed(2) + ' ج.م';
    if (document.getElementById('balVodafone')) document.getElementById('balVodafone').innerText = (treasury.vodafone || 0).toFixed(2) + ' ج.م';
    if (document.getElementById('balInstapay')) document.getElementById('balInstapay').innerText = (treasury.instapay || 0).toFixed(2) + ' ج.م';
    if (document.getElementById('totalSalesDisplay')) document.getElementById('totalSalesDisplay').innerText = fin.netSales.toFixed(2) + ' ج.م';
    if (document.getElementById('totalExpensesDisplay')) document.getElementById('totalExpensesDisplay').innerText = fin.totalExpenses.toFixed(2) + ' ج.م';
    if (document.getElementById('monthlyProfitDisplay')) document.getElementById('monthlyProfitDisplay').innerText = fin.actualNetProfit.toFixed(2) + ' ج.م';

    const trBody = document.getElementById('treasuryBody');
    if (trBody) {
        trBody.innerHTML = (treasury.transactions || []).map(function(t, idx) {
            return '<tr><td>' + t.date + '</td><td><strong>' + t.type + '</strong></td><td>' + t.method + '</td><td><strong>' + (parseFloat(t.amount) || 0).toFixed(2) + '</strong></td><td>' + t.note + '</td><td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteTreasuryTransaction(' + idx + ')">🗑️</button></td></tr>';
        }).join('');
    }

    const empBody = document.getElementById('employeesBody');
    if (empBody) {
        empBody.innerHTML = employees.map(function(e) {
            const net = e.baseSalary - (e.absences * (e.baseSalary / 30)) - e.advances;
            return '<tr><td><strong>' + e.name + '</strong></td><td>' + e.baseSalary + '</td><td>' + e.absences + ' يوم</td><td>' + e.advances + '</td><td><strong>' + net.toFixed(2) + '</strong></td><td>' +
                '<button class="btn-sm" onclick="empAction(' + e.id + ', \'absence\')">غياب</button> ' +
                '<button class="btn-sm" onclick="empAction(' + e.id + ', \'advance\')">سلفة</button> ' +
                '<button class="btn-sm" style="background:#16a34a;color:#fff" onclick="empAction(' + e.id + ', \'pay\')">صرف</button> ' +
                '<button class="btn-sm" style="background:#dc2626;color:#fff" onclick="empAction(' + e.id + ', \'delete\')">حذف</button></td></tr>';
        }).join('');
    }
}

// تركيب زرار البحث الزمني في شاشة التقارير تلقائياً
(function mountTimeSearchBtn() {
    const repGrid = document.querySelector('#reports .quick-launch-grid');
    if (repGrid && !document.getElementById('btnTimeSearchReport')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btnTimeSearchReport';
        btn.className = 'ql-btn';
        btn.style.borderColor = '#2563eb';
        btn.style.background = '#eff6ff';
        btn.innerHTML = '⏰ البحث باليوم والشهر والسنة والساعة';
        btn.onclick = openAdvancedTimeSearchReport;
        repGrid.insertBefore(btn, repGrid.firstChild);
    }
})();



if (currentUserRole) {
    applyRolePermissionsAndShowApp();
} else {
    document.getElementById('loginOverlay').style.display = 'flex';
    const inp = document.getElementById('loginPasswordInput');
    if (inp) inp.focus();
}
// ==========================================
// قفل تسلسل أرقام الفواتير النهائي (يمنع أي رقم غير مسجل إلا بزرار + جديد)
// ==========================================
function isLedgerSavedInInvoices(mode, pageNum) {
    const invType = modeToTypeMap[mode];
    return (invoices || []).some(function(inv) {
        return inv.type === invType &&
               String(inv.ledger).trim() === String(pageNum).trim() &&
               (inv.items || []).length > 0;
    });
}

function getNextStrictLedger(mode) {
    let n = 1;
    while (isLedgerSavedInInvoices(mode, n)) {
        n++;
    }
    return n;
}

window.handleLedgerChange = function(mode) {
    const ledgerInput = document.getElementById(mode + 'Ledger');
    if (!ledgerInput) return;

    const currentOpen = String(activePageNum[mode] || '1');
    const typedVal = ledgerInput.value.trim();

    if (typedVal === '') return;

    const num = parseInt(typedVal, 10);
    if (isNaN(num) || num < 1) {
        ledgerInput.value = currentOpen;
        return;
    }

    if (String(num) === currentOpen) return;

    if (isLedgerSavedInInvoices(mode, num)) {
        loadPageToCart(mode);
    } else {
        ledgerInput.value = currentOpen;
    }
};

window.startNewPage = function(mode) {
    const ledgerInput = document.getElementById(mode + 'Ledger');
    if (!ledgerInput) return;

    if ((carts[mode] || []).length === 0) {
        alert('⚠️ الفاتورة الحالية فارغة! أضف أصنافاً فيها أولاً قبل الضغط على (+ جديد).');
        return;
    }

    const nextNum = getNextStrictLedger(mode);
    activePageNum[mode] = String(nextNum);
    localStorage.setItem('erp_open_page_' + mode, String(nextNum));

    ledgerInput.max = nextNum;
    ledgerInput.value = nextNum;

    carts[mode] = [];
    document.getElementById(mode + 'Party').value = '';
    if (document.getElementById(mode + 'Paid')) document.getElementById(mode + 'Paid').value = '';
    if (document.getElementById(mode + 'InvDiscCash')) document.getElementById(mode + 'InvDiscCash').value = '0';
    renderCart(mode);
};

// تفعيل القفل اللحظي وتثبيت رقم الفاتورة المفتوحة عند الريفرش
['sale', 'purchase', 'saleReturn', 'purchaseReturn'].forEach(function(m) {
    const el = document.getElementById(m + 'Ledger');
    if (el) {
        const nextMax = getNextStrictLedger(m);
        const savedOpen = parseInt(localStorage.getItem('erp_open_page_' + m), 10);
        const targetPage = (!isNaN(savedOpen) && savedOpen >= 1 && savedOpen <= nextMax) ? savedOpen : nextMax;

        el.max = nextMax;
        el.value = targetPage;
        loadPageToCart(m);

        el.oninput = function() { window.handleLedgerChange(m); };
        el.onchange = function() { window.handleLedgerChange(m); };
    }
});

function zeroProductStock(code) {
    if (currentUserRole !== 'admin') return alert('🔒 هذا الإجراء متاح للمدير فقط!');
    const prod = products.find(function(p) { return String(p.code) === String(code); });
    if (!prod || !confirm('⚠️ هل تريد تصفير رصيد الصنف "' + prod.name + '" في المخزن الرئيسي والفرعي ليصبح (0)؟')) return;
    prod.stockMain = 0;
    prod.stockSub = 0;
    saveAll();
}

function zeroPartyBalance(id) {
    if (currentUserRole !== 'admin') return alert('🔒 هذا الإجراء متاح للمدير فقط!');
    const party = parties.find(function(p) { return p.id === id; });
    if (!party || !confirm('⚠️ هل تريد تصفير رصيد "' + party.name + '" ليصبح (0.00 ج.م)؟')) return;
    party.balance = 0;
    saveAll();
}

// ==========================================
// نظام دليل العملاء المستقل تماماً (بدون أي ربط بالفواتير)
// ==========================================
let clientsDirectory = JSON.parse(localStorage.getItem('erp_clients_directory')) || [];

function saveClientsDirectory() {
    localStorage.setItem('erp_clients_directory', JSON.stringify(clientsDirectory));
    renderClientsDirectory();
}

window.addClientToDirectory = function() {
    const name = document.getElementById('dir_name').value.trim();
    if (!name) return alert('⚠️ أدخل اسم العميل أولاً!');

    const balance = parseFloat(document.getElementById('dir_balance').value) || 0;
    const address = document.getElementById('dir_address').value.trim() || '-';
    const phone = document.getElementById('dir_phone').value.trim() || '-';
    const route = document.getElementById('dir_route').value.trim() || '-';
    const rep = document.getElementById('dir_rep').value.trim() || '-';

    clientsDirectory.unshift({
        id: Date.now(),
        name: name,
        balance: balance,
        address: address,
        phone: phone,
        route: route,
        rep: rep
    });

    ['dir_name', 'dir_balance', 'dir_address', 'dir_phone', 'dir_route', 'dir_rep'].forEach(function(id) {
        document.getElementById(id).value = '';
    });

    saveClientsDirectory();
};

window.editClientDirectoryItem = function(id) {
    const c = clientsDirectory.find(function(x) { return x.id === id; });
    if (!c) return;

    const newName = prompt('اسم العميل:', c.name);
    if (!newName) return;
    const newBal = parseFloat(prompt('الرصيد:', c.balance));
    if (isNaN(newBal)) return;
    const newAddr = prompt('العنوان:', c.address);
    const newPhone = prompt('رقم التليفون:', c.phone);
    const newRoute = prompt('الخط:', c.route);
    const newRep = prompt('المندوب:', c.rep);

    c.name = newName.trim();
    c.balance = newBal;
    c.address = (newAddr || '-').trim();
    c.phone = (newPhone || '-').trim();
    c.route = (newRoute || '-').trim();
    c.rep = (newRep || '-').trim();

    saveClientsDirectory();
};

window.deleteClientDirectoryItem = function(id) {
    if (!confirm('⚠️ هل تريد حذف هذا العميل من الدليل؟')) return;
    clientsDirectory = clientsDirectory.filter(function(x) { return x.id !== id; });
    saveClientsDirectory();
};

window.renderClientsDirectory = function() {
    const tbody = document.getElementById('clientsDirectoryBody');
    if (!tbody) return;

    const q = (document.getElementById('dir_search') ? document.getElementById('dir_search').value : '').trim().toLowerCase();
    const filtered = clientsDirectory.filter(function(c) {
        return !q ||
            c.name.toLowerCase().indexOf(q) !== -1 ||
            c.address.toLowerCase().indexOf(q) !== -1 ||
            c.phone.toLowerCase().indexOf(q) !== -1 ||
            c.route.toLowerCase().indexOf(q) !== -1 ||
            c.rep.toLowerCase().indexOf(q) !== -1;
    });

    tbody.innerHTML = filtered.map(function(c) {
        return '<tr>' +
            '<td><strong>' + c.name + '</strong></td>' +
            '<td><strong style="color:#1e3a8a;">' + (parseFloat(c.balance) || 0).toFixed(2) + ' ج.م</strong></td>' +
            '<td>' + c.address + '</td>' +
            '<td>' + c.phone + '</td>' +
            '<td>' + c.route + '</td>' +
            '<td><strong>' + c.rep + '</strong></td>' +
            '<td><button class="btn-primary" style="padding:4px 8px;" onclick="editClientDirectoryItem(' + c.id + ')">✏️</button></td>' +
            '<td><button class="btn-clear" style="padding:4px 8px;" onclick="deleteClientDirectoryItem(' + c.id + ')">🗑️</button></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="8" style="color:#64748b; padding:15px;">لا توجد بيانات مسجلة.</td></tr>';
};

window.exportClientsDirCSV = function() {
    const rows = clientsDirectory.map(function(c) {
        return ['"' + c.name + '"', c.balance, '"' + c.address + '"', c.phone, '"' + c.route + '"', '"' + c.rep + '"'].join(',');
    });
    const blob = new Blob(['\uFEFFاسم العميل,الرصيد,العنوان,رقم التليفون,الخط,المندوب\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'دليل_العملاء.csv';
    a.click();
};

renderClientsDirectory();

// ==========================================
// كليك يمين مباشر: العام - الشهر - الإجمالي + خانة بحث
// ==========================================
const ARABIC_MONTH_NAMES = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

(function bindDirectLedgerContextMenu() {
    const tabLedgerConfig = [
        { tabId: 'sales', invType: 'مبيعات', label: '📘 أستاذ المبيعات' },
        { tabId: 'purchases', invType: 'مشتريات', label: '📗 أستاذ المشتريات' },
        { tabId: 'saleReturns', invType: 'مرتجع مبيعات', label: '📙 أستاذ مرتجع المبيعات' },
        { tabId: 'purchaseReturns', invType: 'مرتجع مشتريات', label: '📕 أستاذ مرتجع المشتريات' }
    ];

    tabLedgerConfig.forEach(function(cfg) {
        const btn = document.querySelector('.tab-btn[onclick*="\'' + cfg.tabId + '\'"]');
        if (!btn) return;

        btn.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            openDirectMasterLedger(cfg.invType, cfg.label);
        });
    });
})();

window.openDirectMasterLedger = function(invType, titleLabel) {
    const targetInvs = (invoices || []).filter(function(inv) { return inv.type === invType; });
    const summaryMap = {};

    targetInvs.forEach(function(inv) {
        const clean = normalizeArabicDigits(inv.date);
        const parts = clean.split(/[\/\-]/);
        const monthNum = parseInt(parts[1], 10) || 1;
        const yearStr = parts[2] ? parts[2].trim() : String(new Date().getFullYear());
        const key = yearStr + '_' + String(monthNum).padStart(2, '0');

        if (!summaryMap[key]) {
            summaryMap[key] = {
                year: yearStr,
                monthName: ARABIC_MONTH_NAMES[monthNum - 1] || ('شهر ' + monthNum),
                total: 0
            };
        }
        summaryMap[key].total += (parseFloat(inv.total) || 0);
    });

    const sortedKeys = Object.keys(summaryMap).sort().reverse();
    const rowsHtml = sortedKeys.map(function(k, idx) {
        const item = summaryMap[k];
        const rowBg = idx % 2 === 0 ? '#ffffff' : '#f1f5f9';
        return '<tr style="background:' + rowBg + '; border-bottom: 3px solid #1e3a8a;">' +
            '<td style="padding:14px 10px; font-size:1.1rem;"><strong>' + item.year + '</strong></td>' +
            '<td style="padding:14px 10px; font-size:1.15rem; color:#0f172a;"><strong>' + item.monthName + '</strong></td>' +
            '<td style="padding:14px 10px;"><strong style="color:#16a34a; font-size:1.2rem;">' + item.total.toFixed(2) + '</strong></td>' +
        '</tr>';
    }).join('');

    const searchHtml =
        '<div style="margin-bottom:12px;">' +
            '<input type="text" id="directLedgerSearchInp" placeholder="🔍 ابحث بالعام أو الشهر (مثال: 2026 أو أغسطس)..." oninput="filterDirectMasterLedgerRows()" style="width:100%; padding:10px 12px; font-size:1rem; border:2px solid #1e3a8a; border-radius:8px;">' +
        '</div>';

    const bodyHtml = searchHtml +
        '<table style="border-collapse:collapse; width:100%; border:2px solid #1e3a8a;">' +
            '<thead><tr style="border-bottom:3px solid #1e3a8a;"><th style="padding:12px;">العام</th><th style="padding:12px;">الشهر</th><th style="padding:12px;">الإجمالي</th></tr></thead>' +
            '<tbody id="directLedgerTbody">' + (rowsHtml || '<tr><td colspan="3" style="color:#64748b; padding:15px;">لا توجد بيانات مسجلة بعد.</td></tr>') + '</tbody>' +
        '</table>';

    openUniversalModal(titleLabel, '', '', bodyHtml);
};

window.filterDirectMasterLedgerRows = function() {
    const q = normalizeArabicDigits(document.getElementById('directLedgerSearchInp').value).toLowerCase();
    document.querySelectorAll('#directLedgerTbody tr').forEach(function(tr) {
        const txt = normalizeArabicDigits(tr.innerText).toLowerCase();
        tr.style.display = (!q || txt.indexOf(q) !== -1) ? '' : 'none';
    });
};
// ==========================================
// كليك يمين على العملاء والموردين -> دليل العملاء ودليل الموردين بنفس تصميم أستاذ المبيعات
// ==========================================
let standaloneDirData = JSON.parse(localStorage.getItem('erp_standalone_dir_v2')) || {
    customer: [],
    supplier: []
};

function saveStandaloneDirData() {
    localStorage.setItem('erp_standalone_dir_v2', JSON.stringify(standaloneDirData));
}

(function bindDirectoryContextMenus() {
    const custBtn = document.querySelector('.tab-btn[onclick*="\'customers\'"]');
    if (custBtn) {
        custBtn.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            openStandaloneDirectoryModal('customer', '📋 دليل العملاء');
        });
    }

    const suppBtn = document.querySelector('.tab-btn[onclick*="\'suppliers\'"]');
    if (suppBtn) {
        suppBtn.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            openStandaloneDirectoryModal('supplier', '📋 دليل الموردين');
        });
    }
})();

window.openStandaloneDirectoryModal = function(dirType, titleLabel) {
    const labelPerson = dirType === 'customer' ? 'العميل' : 'المورد';

    const bodyHtml =
        '<div style="display:flex; gap:8px; flex-wrap:wrap; background:#f8fafc; padding:12px; border-radius:10px; border:2px solid #1e3a8a; margin-bottom:12px;">' +
            '<input type="text" id="sdir_name" placeholder="اسم ' + labelPerson + '..." style="flex:1.5; min-width:140px;">' +
            '<input type="number" id="sdir_balance" placeholder="الرصيد..." style="flex:1; min-width:100px;">' +
            '<input type="text" id="sdir_address" placeholder="العنوان..." style="flex:1.5; min-width:140px;">' +
            '<input type="text" id="sdir_phone" placeholder="رقم التليفون..." style="flex:1; min-width:120px;">' +
            '<input type="text" id="sdir_route" placeholder="الخط..." style="flex:1; min-width:100px;">' +
            '<input type="text" id="sdir_rep" placeholder="المندوب..." style="flex:1; min-width:110px;">' +
            '<button type="button" class="btn-save" onclick="addStandaloneDirItem(\'' + dirType + '\')">➕ إضافة</button>' +
        '</div>' +
        '<div style="margin-bottom:12px;">' +
            '<input type="text" id="sdir_searchInp" placeholder="🔍 ابحث بالاسم، التليفون، العنوان، الخط، أو المندوب..." oninput="renderStandaloneDirRows(\'' + dirType + '\')" style="width:100%; padding:10px 12px; font-size:1rem; border:2px solid #1e3a8a; border-radius:8px;">' +
        '</div>' +
        '<table style="border-collapse:collapse; width:100%; border:2px solid #1e3a8a;">' +
            '<thead><tr style="border-bottom:3px solid #1e3a8a;">' +
                '<th style="padding:12px;">اسم ' + labelPerson + '</th>' +
                '<th style="padding:12px;">الرصيد</th>' +
                '<th style="padding:12px;">العنوان</th>' +
                '<th style="padding:12px;">رقم التليفون</th>' +
                '<th style="padding:12px;">الخط</th>' +
                '<th style="padding:12px;">المندوب</th>' +
                '<th style="padding:12px;">تعديل</th>' +
                '<th style="padding:12px;">حذف</th>' +
            '</tr></thead>' +
            '<tbody id="sdir_tbody"></tbody>' +
        '</table>';

    openUniversalModal(titleLabel, '', '', bodyHtml);
    renderStandaloneDirRows(dirType);
};

window.addStandaloneDirItem = function(dirType) {
    const name = document.getElementById('sdir_name').value.trim();
    if (!name) return alert('⚠️ أدخل الاسم أولاً!');

    standaloneDirData[dirType].unshift({
        id: Date.now(),
        name: name,
        balance: parseFloat(document.getElementById('sdir_balance').value) || 0,
        address: document.getElementById('sdir_address').value.trim() || '-',
        phone: document.getElementById('sdir_phone').value.trim() || '-',
        route: document.getElementById('sdir_route').value.trim() || '-',
        rep: document.getElementById('sdir_rep').value.trim() || '-'
    });

    ['sdir_name', 'sdir_balance', 'sdir_address', 'sdir_phone', 'sdir_route', 'sdir_rep'].forEach(function(id) {
        document.getElementById(id).value = '';
    });

    saveStandaloneDirData();
    renderStandaloneDirRows(dirType);
};

window.editStandaloneDirItem = function(dirType, id) {
    const item = standaloneDirData[dirType].find(function(x) { return x.id === id; });
    if (!item) return;

    const newName = prompt('الاسم:', item.name);
    if (!newName) return;
    const newBal = parseFloat(prompt('الرصيد:', item.balance));
    if (isNaN(newBal)) return;
    const newAddr = prompt('العنوان:', item.address);
    const newPhone = prompt('رقم التليفون:', item.phone);
    const newRoute = prompt('الخط:', item.route);
    const newRep = prompt('المندوب:', item.rep);

    item.name = newName.trim();
    item.balance = newBal;
    item.address = (newAddr || '-').trim();
    item.phone = (newPhone || '-').trim();
    item.route = (newRoute || '-').trim();
    item.rep = (newRep || '-').trim();

    saveStandaloneDirData();
    renderStandaloneDirRows(dirType);
};

window.deleteStandaloneDirItem = function(dirType, id) {
    if (!confirm('⚠️ هل تريد حذف هذا السجل نهائياً؟')) return;
    standaloneDirData[dirType] = standaloneDirData[dirType].filter(function(x) { return x.id !== id; });
    saveStandaloneDirData();
    renderStandaloneDirRows(dirType);
};

window.renderStandaloneDirRows = function(dirType) {
    const tbody = document.getElementById('sdir_tbody');
    if (!tbody) return;

    const q = normalizeArabicDigits(document.getElementById('sdir_searchInp') ? document.getElementById('sdir_searchInp').value : '').toLowerCase();
    const list = (standaloneDirData[dirType] || []).filter(function(item) {
        const fullTxt = normalizeArabicDigits(item.name + ' ' + item.address + ' ' + item.phone + ' ' + item.route + ' ' + item.rep).toLowerCase();
        return !q || fullTxt.indexOf(q) !== -1;
    });

    tbody.innerHTML = list.map(function(item, idx) {
        const rowBg = idx % 2 === 0 ? '#ffffff' : '#f1f5f9';
        return '<tr style="background:' + rowBg + '; border-bottom: 3px solid #1e3a8a;">' +
            '<td style="padding:14px 8px; font-size:1.1rem;"><strong>' + item.name + '</strong></td>' +
            '<td style="padding:14px 8px;"><strong style="color:#16a34a; font-size:1.15rem;">' + (parseFloat(item.balance) || 0).toFixed(2) + '</strong></td>' +
            '<td style="padding:14px 8px; font-size:1.05rem;">' + item.address + '</td>' +
            '<td style="padding:14px 8px; font-size:1.05rem;"><strong>' + item.phone + '</strong></td>' +
            '<td style="padding:14px 8px; font-size:1.05rem;"><strong>' + item.route + '</strong></td>' +
            '<td style="padding:14px 8px; font-size:1.05rem;"><strong>' + item.rep + '</strong></td>' +
            '<td style="padding:14px 6px;"><button type="button" class="btn-primary" style="padding:5px 9px;" onclick="editStandaloneDirItem(\'' + dirType + '\', ' + item.id + ')">✏️</button></td>' +
            '<td style="padding:14px 6px;"><button type="button" class="btn-clear" style="padding:5px 9px;" onclick="deleteStandaloneDirItem(\'' + dirType + '\', ' + item.id + ')">🗑️</button></td>' +
        '</tr>';
    }).join('') || '<tr><td colspan="8" style="color:#64748b; padding:15px;">لا توجد بيانات مسجلة بعد.</td></tr>';
};
// ==========================================
// محرك التسريع الفائق للبيانات الضخمة (عرض أول 120 صنف + بحث فوري في أقل من ثانية)
// ==========================================
window.filterInventory = function() {
    const tbody = document.getElementById('inventoryBody');
    if (!tbody) return;

    const query = (document.getElementById('inventorySearch') ? document.getElementById('inventorySearch').value : '').trim().toLowerCase();
    const whFilter = document.getElementById('inventoryWhFilter') ? document.getElementById('inventoryWhFilter').value : 'all';
    const isAdmin = currentUserRole === 'admin';

    const rowsHtml = [];
    const totalProducts = (products || []).length;

    for (let i = 0; i < totalProducts; i++) {
        const p = products[i];
        const mainQ = parseFloat(p.stockMain) || 0;
        const subQ = parseFloat(p.stockSub) || 0;
        const totQ = mainQ + subQ;

        if (whFilter === 'main' && mainQ <= 0) continue;
        if (whFilter === 'sub' && subQ <= 0) continue;
        if (whFilter === 'low' && totQ > 5) continue;

        if (query) {
            const codeMatch = String(p.code || '').toLowerCase().indexOf(query) !== -1;
            const nameMatch = String(p.name || '').toLowerCase().indexOf(query) !== -1;
            if (!codeMatch && !nameMatch) continue;
        }

        const safeName = String(p.name || '').replace(/'/g, "\\'");
        const rowBg = totQ <= 5 ? 'background:#fef2f2;' : '';

        rowsHtml.push(
            '<tr style="' + rowBg + '">' +
                '<td>' + p.code + '</td>' +
                '<td><strong>' + p.name + '</strong></td>' +
                '<td>' + mainQ + '</td>' +
                '<td>' + subQ + '</td>' +
                '<td><strong style="color:' + (totQ <= 5 ? '#dc2626' : '#1e3a8a') + ';">' + totQ + '</strong></td>' +
                (isAdmin ? '<td>' + (p.buyPrice || 0).toFixed(2) + '</td>' : '') +
                '<td>' + (p.wholesalePrice || p.sellPrice || 0).toFixed(2) + '</td>' +
                '<td><strong>' + (p.sellPrice || 0).toFixed(2) + '</strong></td>' +
                '<td><button class="btn-save" style="padding:4px 8px;" onclick="printProductBarcode(\'' + p.code + '\', \'' + safeName + '\', ' + Math.max(1, totQ) + ')">🏷️</button></td>' +
                '<td><button class="btn-primary" style="padding:4px 8px; background:#0f4c81;" onclick="openProductMovementCard(\'' + p.code + '\')">📊</button></td>' +
                (isAdmin ? '<td><button class="btn-primary" style="padding:4px 8px;" title="تعديل" onclick="editInventoryItem(\'' + p.code + '\')">✏️</button> <button class="btn-sm" style="background:#f59e0b; color:#fff; padding:4px 7px;" title="تصفير الرصيد" onclick="zeroProductStock(\'' + p.code + '\')">0</button></td>' : '') +
                (isAdmin ? '<td><button class="btn-clear" style="padding:4px 8px;" title="حذف الصنف" onclick="deleteInventoryItem(\'' + p.code + '\')">🗑️</button></td>' : '') +
            '</tr>'
        );

        // يتوقف فوراً عند 120 صنف لفتح الشاشة في أجزاء من الثانية
        if (rowsHtml.length >= 120) break;
    }

    tbody.innerHTML = rowsHtml.join('') || '<tr><td colspan="12" style="color:#64748b; padding:15px;">لا توجد أصناف مطابقة.</td></tr>';
};

// تحديث قائمة الاقتراحات بذكاء عند الكتابة فقط (أول 40 صنف مطابق) لمنع ثقل المتصفح
['sale_name', 'purchase_name', 'saleReturn_name', 'purchaseReturn_name', 'opening_name', 'transfer_name', 'waste_name'].forEach(function(inpId) {
    const inp = document.getElementById(inpId);
    if (!inp) return;
    inp.addEventListener('input', function() {
        const dl = document.getElementById('productsDatalist');
        if (!dl) return;
        const val = this.value.trim().toLowerCase();
        const opts = [];
        for (let i = 0; i < (products || []).length; i++) {
            if (!val || String(products[i].name).toLowerCase().indexOf(val) !== -1) {
                opts.push('<option value="' + products[i].name + '">');
                if (opts.length >= 40) break;
            }
        }
        dl.innerHTML = opts.join('');
    });
});

// ==========================================
// كليك يمين على زرار "أرصدة المخزن" -> يفتح محضر الجرد + زرار الطباعة
// ==========================================
document.addEventListener('contextmenu', function(e) {
    const clickedBtn = e.target.closest('button');
    if (!clickedBtn) return;

    const btnText = (clickedBtn.innerText || '').trim();
    if (btnText.indexOf('أرصدة المخزن') !== -1 || clickedBtn.id === 'btnInvStockView') {
        e.preventDefault();
        openStocktakingModal();
    }
});

window.openStocktakingModal = function() {
    const isAdmin = currentUserRole === 'admin';
    const colGroupHtml = isAdmin
        ? '<colgroup><col style="width:5%;"><col style="width:8%;"><col style="width:27%;"><col style="width:8%;"><col style="width:8%;"><col style="width:10%;"><col style="width:12%;"><col style="width:10%;"><col style="width:12%;"></colgroup>'
        : '<colgroup><col style="width:6%;"><col style="width:10%;"><col style="width:36%;"><col style="width:11%;"><col style="width:11%;"><col style="width:12%;"><col style="width:14%;"></colgroup>';

    const toolbar =
        '<div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center; background:#f8fafc; padding:10px; border-radius:10px; border:1px solid #cbd5e1; margin-bottom:10px;">' +
            '<input type="text" id="stkSearchInp" placeholder="🔍 ابحث في محضر الجرد بالاسم أو الكود..." oninput="renderStocktakingBody()" style="flex:2; min-width:180px;">' +
            '<select id="stkWhFilter" onchange="renderStocktakingBody()" style="flex:1; min-width:140px;">' +
                '<option value="all">كل المخازن (رئيسي + فرعي)</option>' +
                '<option value="main">المخزن الرئيسي فقط</option>' +
                '<option value="sub">المخزن الفرعي فقط</option>' +
                '<option value="nonzero">الأصناف المتوفرة فقط (أكبر من 0)</option>' +
            '</select>' +
            '<button type="button" class="btn-save" onclick="printStocktakingSheet()">🖨️ طباعة محضر الجرد</button>' +
        '</div>' +
        '<div id="stkSummaryBar" style="display:flex; gap:14px; flex-wrap:wrap; justify-content:space-around; background:#eff6ff; padding:10px; border-radius:8px; font-weight:bold; border:1px solid #93c5fd;"></div>';

    const bodyHtml =
        '<div id="stkPrintWrapper">' +
            '<table style="border-collapse:collapse; width:100%; table-layout:fixed; border:2px solid #000;">' +
                colGroupHtml +
                '<thead><tr style="background:#e2e8f0; border-bottom:2.5px solid #000;">' +
                    '<th style="border:1.5px solid #000; padding:6px 2px;">م</th>' +
                    '<th style="border:1.5px solid #000; padding:6px 2px;">الكود</th>' +
                    '<th style="border:1.5px solid #000; padding:6px 4px;">اسم الصنف</th>' +
                    '<th style="border:1.5px solid #000; padding:6px 2px;">رئيسي</th>' +
                    '<th style="border:1.5px solid #000; padding:6px 2px;">فرعي</th>' +
                    '<th style="border:1.5px solid #000; padding:6px 2px;">الدفتر</th>' +
                   '<th style="border:1.5px solid #000; padding:6px 2px;">الجرد الفعلي</th>' +
                    (isAdmin ? '<th style="border:1.5px solid #000; padding:6px 2px;">التكلفة</th>' : '') +
                    (isAdmin ? '<th style="border:1.5px solid #000; padding:6px 2px;">الإجمالي</th>' : '') +
                '</tr></thead>' +
                '<tbody id="stkTbody"></tbody>' +
            '</table>' +
        '</div>';

    openUniversalModal('📋 محضر جرد المخزن', 'تاريخ الجرد: ' + new Date().toLocaleDateString('ar-EG'), toolbar, bodyHtml);
    renderStocktakingBody();
};

window.printStocktakingSheet = function() {
    setDynamicPageRule(
        '@page { size: A4 portrait; margin: 4mm !important; }' +
        'html, body, #printArea { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 0 !important; }' +
        '#printArea table { width: 100% !important; table-layout: fixed !important; border-collapse: collapse !important; }' +
        '#printArea th { font-size: 11px !important; font-weight: 900 !important; padding: 6px 2px !important; border: 1.5px solid #000 !important; word-wrap: break-word !important; }' +
        '#printArea td { font-size: 11px !important; font-weight: bold !important; padding: 6px 2px !important; border: 1px solid #000 !important; word-wrap: break-word !important; }'
    );

    const summaryHtml = document.getElementById('stkSummaryBar') ? document.getElementById('stkSummaryBar').innerHTML : '';
    const tableHtml = document.getElementById('stkPrintWrapper') ? document.getElementById('stkPrintWrapper').innerHTML : '';

    let printDiv = document.getElementById('printArea') || Object.assign(document.createElement('div'), { id: 'printArea' });
    document.body.appendChild(printDiv);

    printDiv.innerHTML =
        '<div style="width:100%; padding:6px; border:2.5px solid #000; box-sizing:border-box; font-family:Tahoma, Arial, sans-serif; color:#000; direction:rtl;">' +
            '<div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #000; padding-bottom:6px; margin-bottom:6px;">' +
                '<div><h1 style="margin:0; font-size:19px; font-weight:900;">' + COMPANY_INFO.name + '</h1><p style="margin:2px 0 0 0; font-size:11px;">إدارة: <strong>' + COMPANY_INFO.owner + '</strong> | ت: <strong>' + COMPANY_INFO.phone + '</strong></p></div>' +
                '<div style="text-align:center; background:#0f172a; color:#fff; padding:5px 12px; border-radius:6px;"><div style="font-size:14px; font-weight:900;">📋 محضر جرد المخزن</div><div style="font-size:11px;">' + new Date().toLocaleDateString('ar-EG') + '</div></div>' +
            '</div>' +
            '<div style="display:flex; justify-content:space-around; flex-wrap:wrap; gap:6px; border:1.5px solid #000; padding:5px; background:#f1f5f9; font-size:11px; font-weight:bold; margin-bottom:6px;">' +
                summaryHtml +
            '</div>' +
            tableHtml +
            '<div style="display:flex; justify-content:space-between; margin-top:16px; padding:6px 12px; font-weight:900; font-size:13px;">' +
                '<span>توقيع أمين المخزن: ..............................</span>' +
                '<span>اعتماد المدير: ..............................</span>' +
            '</div>' +
        '</div>';

    setTimeout(function() { window.print(); }, 150);
};


// ==========================================
// نظام النسخ الاحتياطي الشامل واستعادة كل بيانات البرنامج 100%
// ==========================================
window.exportFullBackup = function() {
    const fullSystemSnapshot = {
        backupVersion: 'ELJOKER_PRO_FULL_V3',
        exportedAt: new Date().toLocaleString('ar-EG'),
        storageDump: {}
    };

    // سحب كل مفاتيح البرنامج المحفوظة في المتصفح بالكامل بدون استثناء
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.indexOf('erp_') === 0) {
            fullSystemSnapshot.storageDump[key] = localStorage.getItem(key);
        }
    }

    const blob = new Blob([JSON.stringify(fullSystemSnapshot, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const safeShopName = (COMPANY_INFO.name || 'النظام').replace(/[\\\/:*?"<>|]/g, '_');
    a.download = 'نسخة_كاملة_' + safeShopName + '_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
};

window.importFullBackup = function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(ev) {
        try {
            const parsed = JSON.parse(ev.target.result);

            if (!confirm('⚠️ تنبيه: سيتم استبدال البيانات الحالية بكل البيانات الموجودة داخل ملف النسخة الاحتياطية (الأصناف، الفواتير، العملاء، الموردين، الخزينة، الدليل، والإعدادات). هل تريد المتابعة؟')) {
                e.target.value = '';
                return;
            }

            // الحالة 1: النسخة الشاملة الجديدة (تمسح القديم وتنزل كل المفاتيح بدقة 100%)
            if (parsed && parsed.storageDump && typeof parsed.storageDump === 'object') {
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && k.indexOf('erp_') === 0) keysToRemove.push(k);
                }
                keysToRemove.forEach(function(k) { localStorage.removeItem(k); });

                Object.keys(parsed.storageDump).forEach(function(k) {
                    localStorage.setItem(k, parsed.storageDump[k]);
                });

                alert('✅ تم استعادة النسخة الاحتياطية الكاملة بنجاح! سيتم إعادة تحميل البرنامج الآن لتطبيق جميع البيانات.');
                location.reload();
                return;
            }

            // الحالة 2: دعم أي ملف نسخة احتياطية قديمة
            if (parsed.company) localStorage.setItem('erp_company_info', JSON.stringify(parsed.company));
            if (parsed.products) localStorage.setItem('erp_products', JSON.stringify(parsed.products));
            if (parsed.invoices) localStorage.setItem('erp_invoices', JSON.stringify(parsed.invoices));
            if (parsed.parties) localStorage.setItem('erp_parties', JSON.stringify(parsed.parties));
            if (parsed.treasury) localStorage.setItem('erp_treasury', JSON.stringify(parsed.treasury));
            if (parsed.employees) localStorage.setItem('erp_employees', JSON.stringify(parsed.employees));
            if (parsed.wasteRecords) localStorage.setItem('erp_waste_records', JSON.stringify(parsed.wasteRecords));
            if (parsed.openingRecords) localStorage.setItem('erp_opening_records', JSON.stringify(parsed.openingRecords));
            if (parsed.stockTransfers) localStorage.setItem('erp_stock_transfers', JSON.stringify(parsed.stockTransfers));
            if (parsed.installments) localStorage.setItem('erp_installments', JSON.stringify(parsed.installments));

            alert('✅ تم استعادة البيانات بنجاح! سيتم تحديث البرنامج الآن.');
            location.reload();
        } catch (err) {
            alert('❌ عذراً، هذا الملف غير صالح أو تالف!');
        }
    };
    reader.readAsText(file);
};

// ==========================================
// إضافة زر "تحميل نموذج إكسيل فاضي" + "استيراد إكسيل" جوه نافذة الإعدادات
// ==========================================
window.downloadInventoryExcelTemplate = function() {
    const headers = ['الكود', 'اسم الصنف', 'الرئيسي', 'الفرعي', 'سعر الشراء', 'سعر الجملة', 'سعر البيع'];
    const sampleRow = ['1001', '"مثال: شاي العروسة 250 جم"', '50', '10', '45', '48', '52'];
    const csvContent = '\uFEFF' + headers.join(',') + '\n' + sampleRow.join(',') + '\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'نموذج_إدخال_الأصناف_إكسيل.csv';
    a.click();
};

const _origOpenSettingsModal = openSystemSettingsModal;
window.openSystemSettingsModal = function() {
    _origOpenSettingsModal();

    const modalBody = document.getElementById('uModalBody');
    if (modalBody && !document.getElementById('settingsExcelBox')) {
        const excelBox = document.createElement('div');
        excelBox.id = 'settingsExcelBox';
        excelBox.style.cssText = 'margin-top:14px; padding:12px; background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px;';
        excelBox.innerHTML =
            '<div style="font-weight:bold; color:#166534; margin-bottom:8px;">📊 تأسيس المخزن لأول مرة عبر الإكسيل (Excel):</div>' +
            '<div style="display:flex; gap:10px; flex-wrap:wrap;">' +
                '<button type="button" class="btn-save" style="background:#15803d;" onclick="downloadInventoryExcelTemplate()">📄 تحميل ملف إكسيل نموذج (للتعبئة)</button>' +
                '<button type="button" class="btn-primary" style="background:#0369a1;" onclick="document.getElementById(\'settingsExcelImpInp\').click()">📥 استيراد ملف الإكسيل للمخزن</button>' +
                '<input type="file" id="settingsExcelImpInp" accept=".csv" style="display:none;" onchange="importInventoryCSV(event)">' +
            '</div>' +
            '<div style="font-size:0.8rem; color:#475569; margin-top:6px;">* حمّل النموذج، املأ الأصناف والأسعار في الإكسيل واحفظه بصيغة CSV (UTF-8)، ثم اضغط استيراد.</div>';
        modalBody.appendChild(excelBox);
    }
};
// ==========================================
// تحديث تصدير ونموذج واستيراد إكسيل المخزن بإضافة عمود "الإجمالي"
// ==========================================
window.downloadInventoryExcelTemplate = function() {
    const headers = ['الكود', 'اسم الصنف', 'الرئيسي', 'الفرعي', 'الإجمالي', 'سعر الشراء', 'سعر الجملة', 'سعر البيع'];
    const sampleRow = ['1001', '"مثال: شاي العروسة 250 جم"', '50', '10', '60', '45', '48', '52'];
    const csvContent = '\uFEFF' + headers.join(',') + '\n' + sampleRow.join(',') + '\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'نموذج_إدخال_الأصناف_إكسيل.csv';
    a.click();
};

window.exportInventoryToExcelCSV = function() {
    const headers = ['الكود', 'اسم الصنف', 'الرئيسي', 'الفرعي', 'الإجمالي', 'سعر الشراء', 'سعر الجملة', 'سعر البيع'];
    const rows = (products || []).map(function(p) {
        const mainQ = parseFloat(p.stockMain) || 0;
        const subQ = parseFloat(p.stockSub) || 0;
        const totQ = mainQ + subQ;
        return [
            p.code,
            '"' + String(p.name || '').replace(/"/g, '""') + '"',
            mainQ,
            subQ,
            totQ,
            p.buyPrice || 0,
            p.wholesalePrice || p.sellPrice || 0,
            p.sellPrice || 0
        ].join(',');
    });

    const blob = new Blob(['\uFEFF' + headers.join(',') + '\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'المخزن_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
};

window.importInventoryCSV = function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        const lines = ev.target.result.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) return alert('⚠️ الملف فارغ!');

        // التعرف التلقائي إذا كان الملف يحتوي على عمود "الإجمالي" (8 أعمدة) أو قديم (7 أعمدة)
        const headerCols = lines[0].split(',').map(function(h) { return h.trim(); });
        const hasTotalCol = headerCols.indexOf('الإجمالي') !== -1;

        for (let i = 1; i < lines.length; i++) {
            const c = lines[i].split(',');
            if (!c[1]) continue;

            const code = c[0].trim() || String(1000 + i);
            const name = c[1].replace(/^"|"$/g, '').trim();
            let qM = parseFloat(c[2]) || 0;
            const qS = parseFloat(c[3]) || 0;

            let buy = 0, whole = 0, sell = 0;
            if (hasTotalCol) {
                const qTot = parseFloat(c[4]) || 0;
                // إذا كتب المستخدم في الإجمالي وترك الرئيسي والفرعي صفر، نضع الإجمالي في الرئيسي تلقائياً
                if (qM === 0 && qS === 0 && qTot > 0) qM = qTot;
                buy = parseFloat(c[5]) || 0;
                whole = parseFloat(c[6]) || 0;
                sell = parseFloat(c[7]) || 0;
            } else {
                buy = parseFloat(c[4]) || 0;
                whole = parseFloat(c[5]) || 0;
                sell = parseFloat(c[6]) || 0;
            }

            const ex = products.find(function(p) { return String(p.code) === code; });
            if (ex) {
                ex.name = name;
                ex.stockMain += qM;
                ex.stockSub += qS;
                ex.buyPrice = buy;
                ex.wholesalePrice = whole;
                ex.sellPrice = sell;
            } else {
                products.push({
                    code: code,
                    name: name,
                    stockMain: qM,
                    stockSub: qS,
                    buyPrice: buy,
                    avgCost: buy,
                    wholesalePrice: whole,
                    sellPrice: sell
                });
            }
        }
        saveAll();
        e.target.value = '';
        alert('✅ تم استيراد الأصناف من الإكسيل بنجاح!');
    };
    reader.readAsText(file);
};

// ==========================================
// نظام قفل التفعيل وحماية حقوق الملكية (Device-Locked Activation)
// ==========================================
(function enforceSystemActivation() {
    function getOrCreateDeviceId() {
        let devId = localStorage.getItem('erp_unique_device_id');
        if (!devId) {
            const raw = navigator.userAgent + '|' + screen.width + 'x' + screen.height + '|' + (navigator.hardwareConcurrency || 2) + '|' + Math.floor(10000 + Math.random() * 89999);
            let hash = 0;
            for (let i = 0; i < raw.length; i++) {
                hash = ((hash << 5) - hash) + raw.charCodeAt(i);
                hash |= 0;
            }
            devId = 'JK-' + Math.abs(hash).toString(36).toUpperCase().slice(0, 6);
            localStorage.setItem('erp_unique_device_id', devId);
        }
        return devId;
    }

    function computeExpectedKey(devId) {
        const secretSalt = 'ELJOKER_NABIL_2026_PRO_KEY';
        const combo = devId.trim().toUpperCase() + '#' + secretSalt;
        let h1 = 5381, h2 = 52711;
        for (let i = 0; i < combo.length; i++) {
            const ch = combo.charCodeAt(i);
            h1 = ((h1 << 5) + h1) ^ ch;
            h2 = ((h2 << 5) + h2) + ch;
        }
        const part1 = (Math.abs(h1) >>> 0).toString(16).toUpperCase().padStart(6, '0').slice(0, 6);
        const part2 = (Math.abs(h2) >>> 0).toString(16).toUpperCase().padStart(6, '0').slice(0, 6);
        return 'ACT-' + part1 + '-' + part2;
    }

    const deviceId = getOrCreateDeviceId();
    const expectedKey = computeExpectedKey(deviceId);
    const savedKey = localStorage.getItem('erp_activated_license_key');

    if (savedKey === expectedKey) return;

    const lockOverlay = document.createElement('div');
    lockOverlay.id = 'activationLockScreen';
    lockOverlay.style.cssText = 'position:fixed; inset:0; z-index:9999999; background:linear-gradient(135deg, #020617, #1e3a8a); display:flex; justify-content:center; align-items:center; padding:15px; font-family:Tahoma, Arial, sans-serif; direction:rtl;';
    lockOverlay.innerHTML =
        '<div style="background:#fff; width:100%; max-width:440px; padding:28px; border-radius:16px; text-align:center; box-shadow:0 25px 50px rgba(0,0,0,0.6); border:3px solid #38bdf8;">' +
            '<div style="font-size:3rem; margin-bottom:8px;">🔐</div>' +
            '<h2 style="margin:0 0 6px 0; color:#0f172a; font-size:1.5rem;">تفعيل نسخة البرنامج</h2>' +
            '<p style="color:#475569; font-size:0.92rem; margin-bottom:16px;">هذه النسخة محمية. أرسل كود الجهاز التالي للدعم الفني للحصول على كود التفعيل:</p>' +
            '<div style="background:#f1f5f9; border:2px dashed #1e3a8a; padding:12px; border-radius:10px; margin-bottom:16px;">' +
                '<div style="font-size:0.8rem; color:#64748b; font-weight:bold;">كود تعريف الجهاز (Device ID):</div>' +
                '<div id="devIdDisplay" style="font-size:1.6rem; font-weight:900; color:#1e3a8a; letter-spacing:2px; margin:6px 0;">' + deviceId + '</div>' +
                '<button type="button" onclick="navigator.clipboard.writeText(\'' + deviceId + '\'); alert(\'✅ تم نسخ كود الجهاز!\');" style="background:#0284c7; color:#fff; border:none; padding:5px 14px; border-radius:6px; cursor:pointer; font-weight:bold;">📋 نسخ كود الجهاز</button>' +
            '</div>' +
            '<input type="text" id="licenseKeyInput" placeholder="أدخل كود التفعيل هنا (ACT-XXXXXX-XXXXXX)..." style="width:100%; padding:12px; font-size:1.05rem; text-align:center; font-weight:bold; border:2px solid #94a3b8; border-radius:10px; margin-bottom:12px; direction:ltr;">' +
            '<button type="button" id="activateNowBtn" style="width:100%; padding:13px; background:#16a34a; color:#fff; border:none; border-radius:10px; font-size:1.1rem; font-weight:900; cursor:pointer;">✅ تفعيل البرنامج الآن</button>' +
            '<div id="actErrMsg" style="color:#dc2626; font-weight:bold; margin-top:10px; font-size:0.9rem;"></div>' +
        '</div>';

    document.body.appendChild(lockOverlay);

    document.getElementById('activateNowBtn').onclick = function() {
        const entered = document.getElementById('licenseKeyInput').value.trim().toUpperCase();
        if (entered === expectedKey) {
            localStorage.setItem('erp_activated_license_key', expectedKey);
            alert('🎉 تم تفعيل البرنامج بنجاح على هذا الجهاز مدى الحياة!');
            lockOverlay.remove();
        } else {
            document.getElementById('actErrMsg').innerText = '❌ كود التفعيل غير صحيح! تأكد من الكود وحاول مرة أخرى.';
        }
    };
})();
