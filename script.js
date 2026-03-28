
const APP_KEY = "fuelStationSystemV1";

function deepClone(obj){ return JSON.parse(JSON.stringify(obj)); }
function todayISO(){ return new Date().toISOString().slice(0,10); }
function nowTime(){ return new Date().toLocaleString("ar-IQ"); }
function formatNum(v){
  const n = Number(v || 0);
  return new Intl.NumberFormat("ar-IQ").format(Math.round(n));
}
function money(v){ return formatNum(v) + " د.ع"; }
function byId(id){ return document.getElementById(id); }
function qs(sel,root=document){ return root.querySelector(sel); }
function qsa(sel,root=document){ return [...root.querySelectorAll(sel)]; }
function uid(prefix="id"){ return prefix + "_" + Math.random().toString(36).slice(2,9); }
function sum(arr,fn=(x)=>Number(x||0)){ return arr.reduce((a,b)=>a+fn(b),0); }

const defaultData = {
  meta:{name:"نظام محطة الوقود", createdAt: nowTime()},
  users:[
    {id:"u_admin", username:"admin", password:"1234", role:"admin", displayName:"المحاسب"},
    {id:"u_manager", username:"manager", password:"1234", role:"manager", displayName:"المدير"},
    {id:"u_p1", username:"pump1", password:"1234", role:"worker", displayName:"مضخة بانزين 1", pumpId:"p1"},
    {id:"u_p2", username:"pump2", password:"1234", role:"worker", displayName:"مضخة بانزين 2", pumpId:"p2"},
    {id:"u_p3", username:"pump3", password:"1234", role:"worker", displayName:"مضخة بانزين 3", pumpId:"p3"},
    {id:"u_p4", username:"pump4", password:"1234", role:"worker", displayName:"مضخة بانزين 4", pumpId:"p4"},
    {id:"u_p5", username:"pump5", password:"1234", role:"worker", displayName:"مضخة محسن 1", pumpId:"p5"},
    {id:"u_p6", username:"pump6", password:"1234", role:"worker", displayName:"مضخة محسن 2", pumpId:"p6"},
    {id:"u_p7", username:"pump7", password:"1234", role:"worker", displayName:"مضخة كاز 1", pumpId:"p7"},
    {id:"u_p8", username:"pump8", password:"1234", role:"worker", displayName:"مضخة كاز 2", pumpId:"p8"}
  ],
  pricesHistory:[
    {id:uid("price"), startDate:todayISO(), regular:460, premium:865, diesel:410, dieselCommercialProfit:35}
  ],
  pumps:[
    {id:"p1", name:"بانزين 1", fuelType:"regular", username:"pump1"},
    {id:"p2", name:"بانزين 2", fuelType:"regular", username:"pump2"},
    {id:"p3", name:"بانزين 3", fuelType:"regular", username:"pump3"},
    {id:"p4", name:"بانزين 4", fuelType:"regular", username:"pump4"},
    {id:"p5", name:"محسن 1", fuelType:"premium", username:"pump5"},
    {id:"p6", name:"محسن 2", fuelType:"premium", username:"pump6"},
    {id:"p7", name:"زيت الغاز 1", fuelType:"diesel", username:"pump7"},
    {id:"p8", name:"زيت الغاز 2", fuelType:"diesel", username:"pump8"}
  ],
  employees:[
    {id:"e1", name:"عامل بانزين 1", pumpId:"p1"},
    {id:"e2", name:"عامل بانزين 2", pumpId:"p2"},
    {id:"e3", name:"عامل بانزين 3", pumpId:"p3"},
    {id:"e4", name:"عامل بانزين 4", pumpId:"p4"},
    {id:"e5", name:"عامل محسن 1", pumpId:"p5"},
    {id:"e6", name:"عامل محسن 2", pumpId:"p6"},
    {id:"e7", name:"عامل كاز 1", pumpId:"p7"},
    {id:"e8", name:"عامل كاز 2", pumpId:"p8"}
  ],
  sessions:[],
  debtCustomers:[
    {id:"c1", groupName:"علاء", name:"علاء المرشدي", phone:""},
    {id:"c2", groupName:"احمد رباع", name:"زيد ميثم", phone:""},
    {id:"c3", groupName:"مأثر عليا", name:"زبون متفرقة", phone:""}
  ],
  debtEntries:[
    {id:uid("debt"), customerId:"c1", type:"debt", qty:100, amount:42000, date:todayISO(), note:"دين افتتاحي"},
    {id:uid("debt"), customerId:"c1", type:"payment", qty:0, amount:10000, date:todayISO(), note:"تسديد"},
    {id:uid("debt"), customerId:"c2", type:"debt", qty:150, amount:63000, date:todayISO(), note:"بيع آجل"}
  ],
  expenses:[
    {id:uid("exp"), date:todayISO(), title:"مصروف تجريبي", amount:15000, note:""}
  ],
  externalProfits:[
    {id:uid("out"), date:todayISO(), title:"ربح خارج عداد", amount:10000, note:""}
  ],
  dailyClosures:[],
  settings:{
    stationName:"محطة وقود النوار الحديثة",
    archivePrefix:"RPT",
    currency:"IQD"
  }
};

function loadData(){
  const raw = localStorage.getItem(APP_KEY);
  if(!raw){
    saveData(defaultData);
    return deepClone(defaultData);
  }
  try{
    const data = JSON.parse(raw);
    return data;
  }catch(e){
    saveData(defaultData);
    return deepClone(defaultData);
  }
}
function saveData(data){
  localStorage.setItem(APP_KEY, JSON.stringify(data));
}
function resetSystem(){
  saveData(defaultData);
}
function getCurrentPriceMap(data, date=todayISO()){
  const all = [...(data.pricesHistory || [])].sort((a,b)=> String(a.startDate).localeCompare(String(b.startDate)));
  let current = all[0] || {regular:460,premium:865,diesel:410,dieselCommercialProfit:35};
  all.forEach(item => { if(String(item.startDate) <= String(date)) current = item; });
  return current;
}
function getFuelPrice(data, fuelType, date=todayISO()){
  const map = getCurrentPriceMap(data, date);
  return Number(map[fuelType] || 0);
}
function getPump(data,pumpId){ return data.pumps.find(p => p.id===pumpId); }
function getUser(data,username,password,role){
  return data.users.find(u => u.username===username && u.password===password && (!role || u.role===role));
}
function getSessionKey(date,shift){ return `${date}_${shift}`; }
function ensureSession(data,date,shift){
  let found = data.sessions.find(s => s.key===getSessionKey(date,shift));
  if(found) return found;
  found = {
    id:uid("session"),
    key:getSessionKey(date,shift),
    date, shift,
    status:"open",
    createdAt: nowTime(),
    notes:"",
    pumpEntries: data.pumps.map(p => ({
      pumpId:p.id,
      openingReading: getAutoOpening(data,p.id,date,shift),
      closingReading:null,
      fuelType:p.fuelType,
      deliveredCash:0,
      deliveredElectronic:0,
      deliveredDebt:0,
      directExpense:0,
      commercialQty:0,
      commercialProfit:0,
      outsideMeterProfit:0,
      employeeName:(data.employees.find(e=>e.pumpId===p.id)||{}).name || "",
      updatedAt:null
    })),
    cashSafeRows:[]
  };
  data.sessions.push(found);
  return found;
}
function previousShift(date,shift){
  if(shift === "evening") return {date, shift:"morning"};
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate()-1);
  return {date:d.toISOString().slice(0,10), shift:"evening"};
}
function getAutoOpening(data,pumpId,date,shift){
  const prev = previousShift(date,shift);
  const prevSession = data.sessions.find(s => s.key===getSessionKey(prev.date,prev.shift));
  const prevEntry = prevSession?.pumpEntries.find(p => p.pumpId===pumpId);
  return Number(prevEntry?.closingReading || 0);
}
function calcPumpEntry(data, entry, date=todayISO()){
  const price = getFuelPrice(data, entry.fuelType, date);
  const opening = Number(entry.openingReading || 0);
  const closing = Number(entry.closingReading || 0);
  const liters = Math.max(0, closing - opening);
  const sales = liters * price;
  const deliveredCash = Number(entry.deliveredCash || 0);
  const deliveredElectronic = Number(entry.deliveredElectronic || 0);
  const deliveredDebt = Number(entry.deliveredDebt || 0);
  const directExpense = Number(entry.directExpense || 0);
  const outsideMeterProfit = Number(entry.outsideMeterProfit || 0);
  const commercialProfit = entry.fuelType === "diesel" ? Number(entry.commercialProfit || 0) : 0;
  const deliveredTotal = deliveredCash + deliveredElectronic + deliveredDebt;
  const remaining = sales + commercialProfit + outsideMeterProfit - deliveredTotal - directExpense;
  return {price, opening, closing, liters, sales, deliveredCash, deliveredElectronic, deliveredDebt, deliveredTotal, directExpense, commercialProfit, outsideMeterProfit, remaining};
}
function getDebtSummary(data, customerId){
  const rows = data.debtEntries.filter(d => d.customerId===customerId);
  const debt = sum(rows.filter(r=>r.type==="debt"), r=>r.amount);
  const payment = sum(rows.filter(r=>r.type==="payment"), r=>r.amount);
  return {debt,payment,balance:debt-payment, rows};
}
function getAllDebtSummary(data){
  const byCustomer = data.debtCustomers.map(c => ({...c, ...getDebtSummary(data,c.id)}));
  return {
    totalDebt: sum(byCustomer, x=>x.debt),
    totalPayment: sum(byCustomer, x=>x.payment),
    totalBalance: sum(byCustomer, x=>x.balance),
    byCustomer
  };
}
function sessionMetrics(data, session){
  const rows = session.pumpEntries.map(entry => ({entry, calc:calcPumpEntry(data, entry, session.date)}));
  const liters = sum(rows, r=>r.calc.liters);
  const sales = sum(rows, r=>r.calc.sales);
  const deliveredCash = sum(rows, r=>r.calc.deliveredCash);
  const deliveredElectronic = sum(rows, r=>r.calc.deliveredElectronic);
  const deliveredDebt = sum(rows, r=>r.calc.deliveredDebt);
  const directExpense = sum(rows, r=>r.calc.directExpense);
  const outsideMeterProfit = sum(rows, r=>r.calc.outsideMeterProfit);
  const commercialProfit = sum(rows, r=>r.calc.commercialProfit);
  const remaining = sum(rows, r=>r.calc.remaining);
  return {rows, liters, sales, deliveredCash, deliveredElectronic, deliveredDebt, directExpense, outsideMeterProfit, commercialProfit, remaining};
}
function dayMetrics(data,date){
  const morning = ensureSession(data,date,"morning");
  const evening = ensureSession(data,date,"evening");
  const m = sessionMetrics(data,morning);
  const e = sessionMetrics(data,evening);
  const expenses = data.expenses.filter(x=>x.date===date);
  const externalProfits = data.externalProfits.filter(x=>x.date===date);
  const debtPayments = data.debtEntries.filter(d=>d.date===date && d.type==="payment");
  const debtSales = data.debtEntries.filter(d=>d.date===date && d.type==="debt");
  const expenseTotal = sum(expenses, x=>x.amount);
  const externalProfitTotal = sum(externalProfits, x=>x.amount);
  const totalSales = m.sales + e.sales;
  const totalLiters = m.liters + e.liters;
  const deliveredCash = m.deliveredCash + e.deliveredCash;
  const deliveredElectronic = m.deliveredElectronic + e.deliveredElectronic;
  const deliveredDebt = m.deliveredDebt + e.deliveredDebt;
  const commercialProfit = m.commercialProfit + e.commercialProfit;
  const outsideMeterProfit = m.outsideMeterProfit + e.outsideMeterProfit + externalProfitTotal;
  const debtPaymentTotal = sum(debtPayments, x=>x.amount);
  const debtSalesTotal = sum(debtSales, x=>x.amount);
  const dailyProfit = commercialProfit + outsideMeterProfit - expenseTotal;
  const closure = data.dailyClosures.find(x=>x.date===date);
  return {morning, evening, m, e, expenses, externalProfits, debtPayments, debtSales, expenseTotal, externalProfitTotal, totalSales, totalLiters, deliveredCash, deliveredElectronic, deliveredDebt, commercialProfit, outsideMeterProfit, debtPaymentTotal, debtSalesTotal, dailyProfit, closure};
}
function setMessage(el, text, type="success"){
  if(!el) return;
  el.className = type==="error" ? "error-box" : type==="note" ? "note" : "success-box";
  el.textContent = text;
}
function exportJsonBackup(){
  const data = loadData();
  const blob = new Blob([JSON.stringify(data,null,2)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "fuel-station-backup.json";
  a.click();
}
function importJsonBackup(file, cb){
  const reader = new FileReader();
  reader.onload = e => {
    try{
      const parsed = JSON.parse(e.target.result);
      saveData(parsed);
      cb(true);
    }catch(err){
      cb(false);
    }
  };
  reader.readAsText(file,"utf-8");
}


let state = loadData();
let activeDate = todayISO();
let activeShift = "morning";

function refreshAll(){
  state = loadData();
  renderHeader();
  renderKPIs();
  renderShiftEditor();
  renderPrices();
  renderDebts();
  renderExpenses();
  renderReports();
  renderUsers();
}
function renderHeader(){
  byId("todayDate").value = activeDate;
  byId("activeShift").value = activeShift;
  const prices = getCurrentPriceMap(state, activeDate);
  byId("stationNameText").textContent = state.settings.stationName;
  byId("priceQuick").innerHTML = `
    <span class="badge blue">العادي: ${money(prices.regular)}</span>
    <span class="badge green">المحسن: ${money(prices.premium)}</span>
    <span class="badge orange">الكاز: ${money(prices.diesel)}</span>
    <span class="badge">ربح التجاري/لتر: ${money(prices.dieselCommercialProfit)}</span>
  `;
}
function renderKPIs(){
  const dm = dayMetrics(state, activeDate);
  const debt = getAllDebtSummary(state);
  byId("kpis").innerHTML = `
    <div class="card kpi"><div class="label">إجمالي اللترات اليوم</div><div class="value">${formatNum(dm.totalLiters)}</div></div>
    <div class="card kpi"><div class="label">إجمالي المبيعات</div><div class="value">${money(dm.totalSales)}</div></div>
    <div class="card kpi"><div class="label">الواصل نقداً</div><div class="value">${money(dm.deliveredCash)}</div></div>
    <div class="card kpi"><div class="label">إجمالي الديون القائمة</div><div class="value">${money(debt.totalBalance)}</div></div>
    <div class="card kpi"><div class="label">الأرباح خارج العداد + التجاري</div><div class="value">${money(dm.outsideMeterProfit + dm.commercialProfit)}</div></div>
    <div class="card kpi"><div class="label">مصاريف اليوم</div><div class="value">${money(dm.expenseTotal)}</div></div>
  `;
}
function renderShiftEditor(){
  const session = ensureSession(state, activeDate, activeShift);
  saveData(state);
  const metrics = sessionMetrics(state, session);
  byId("shiftNameLabel").textContent = activeShift === "morning" ? "الصباحي" : "المسائي";
  byId("shiftStatus").innerHTML = session.status === "closed" ? `<span class="badge green">مقفلة</span>` : `<span class="badge orange">مفتوحة</span>`;
  byId("shiftTable").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>المضخة</th>
          <th>النوع</th>
          <th>العامل</th>
          <th>الافتتاحي</th>
          <th>الختامي</th>
          <th>اللترات</th>
          <th>سعر اللتر</th>
          <th>المبيعات</th>
          <th>واصل نقدي</th>
          <th>الكتروني</th>
          <th>دين</th>
          <th>خارج عداد</th>
          <th>ربح تجاري</th>
          <th>مصروف مباشر</th>
          <th>الباقي</th>
        </tr>
      </thead>
      <tbody>
      ${metrics.rows.map(r => `
        <tr>
          <td>${getPump(state,r.entry.pumpId).name}</td>
          <td>${fuelName(r.entry.fuelType)}</td>
          <td><input data-kind="employeeName" data-id="${r.entry.pumpId}" value="${r.entry.employeeName || ""}" ${session.status==="closed"?"disabled":""}></td>
          <td><input type="number" data-kind="openingReading" data-id="${r.entry.pumpId}" value="${r.entry.openingReading ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td><input type="number" data-kind="closingReading" data-id="${r.entry.pumpId}" value="${r.entry.closingReading ?? ""}" ${session.status==="closed"?"disabled":""}></td>
          <td>${formatNum(r.calc.liters)}</td>
          <td>${money(r.calc.price)}</td>
          <td>${money(r.calc.sales)}</td>
          <td><input type="number" data-kind="deliveredCash" data-id="${r.entry.pumpId}" value="${r.entry.deliveredCash ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td><input type="number" data-kind="deliveredElectronic" data-id="${r.entry.pumpId}" value="${r.entry.deliveredElectronic ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td><input type="number" data-kind="deliveredDebt" data-id="${r.entry.pumpId}" value="${r.entry.deliveredDebt ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td><input type="number" data-kind="outsideMeterProfit" data-id="${r.entry.pumpId}" value="${r.entry.outsideMeterProfit ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td>${r.entry.fuelType==="diesel" ? `<input type="number" data-kind="commercialProfit" data-id="${r.entry.pumpId}" value="${r.entry.commercialProfit ?? 0}" ${session.status==="closed"?"disabled":""}>` : "-"}</td>
          <td><input type="number" data-kind="directExpense" data-id="${r.entry.pumpId}" value="${r.entry.directExpense ?? 0}" ${session.status==="closed"?"disabled":""}></td>
          <td><span class="${r.calc.remaining < 0 ? 'badge red' : 'badge blue'}">${money(r.calc.remaining)}</span></td>
        </tr>`).join("")}
      </tbody>
    </table>
  `;
  byId("shiftSummary").innerHTML = `
    <div class="badge blue">اللترات: ${formatNum(metrics.liters)}</div>
    <div class="badge green">المبيعات: ${money(metrics.sales)}</div>
    <div class="badge">واصل نقدي: ${money(metrics.deliveredCash)}</div>
    <div class="badge">الكتروني: ${money(metrics.deliveredElectronic)}</div>
    <div class="badge">ديون: ${money(metrics.deliveredDebt)}</div>
    <div class="badge orange">ربح تجاري: ${money(metrics.commercialProfit)}</div>
    <div class="badge orange">خارج عداد: ${money(metrics.outsideMeterProfit)}</div>
    <div class="badge red">باقي: ${money(metrics.remaining)}</div>
  `;
  qsa("#shiftTable input").forEach(input => {
    input.addEventListener("change", e => {
      const entry = session.pumpEntries.find(p => p.pumpId===e.target.dataset.id);
      entry[e.target.dataset.kind] = e.target.value === "" ? null : Number.isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value);
      entry.updatedAt = nowTime();
      saveData(state);
      renderShiftEditor();
      renderKPIs();
      renderReports();
    });
  });
}
function renderPrices(){
  const rows = [...state.pricesHistory].sort((a,b)=> String(b.startDate).localeCompare(String(a.startDate)));
  byId("pricesTable").innerHTML = `
    <table>
      <thead><tr><th>تاريخ السريان</th><th>العادي</th><th>المحسن</th><th>الكاز</th><th>ربح الكاز التجاري / لتر</th></tr></thead>
      <tbody>
      ${rows.map(r => `
        <tr>
          <td>${r.startDate}</td>
          <td>${money(r.regular)}</td>
          <td>${money(r.premium)}</td>
          <td>${money(r.diesel)}</td>
          <td>${money(r.dieselCommercialProfit)}</td>
        </tr>`).join("")}
      </tbody>
    </table>
  `;
}
function renderDebts(){
  const summary = getAllDebtSummary(state);
  byId("debtStats").innerHTML = `
    <div class="badge">إجمالي الديون: ${money(summary.totalDebt)}</div>
    <div class="badge green">إجمالي التسديد: ${money(summary.totalPayment)}</div>
    <div class="badge red">الرصيد القائم: ${money(summary.totalBalance)}</div>
  `;
  byId("customersTable").innerHTML = `
    <table>
      <thead><tr><th>المجموعة</th><th>الزبون</th><th>إجمالي الدين</th><th>إجمالي التسديد</th><th>الرصيد</th></tr></thead>
      <tbody>
      ${summary.byCustomer.map(c => `
        <tr>
          <td>${c.groupName || "-"}</td>
          <td>${c.name}</td>
          <td>${money(c.debt)}</td>
          <td>${money(c.payment)}</td>
          <td><span class="${c.balance>0?'badge red':'badge green'}">${money(c.balance)}</span></td>
        </tr>`).join("")}
      </tbody>
    </table>
  `;
  const entries = [...state.debtEntries].sort((a,b)=> String(b.date).localeCompare(String(a.date)));
  byId("debtEntriesTable").innerHTML = `
    <table>
      <thead><tr><th>التاريخ</th><th>الزبون</th><th>النوع</th><th>كمية/لتر</th><th>المبلغ</th><th>ملاحظة</th></tr></thead>
      <tbody>
      ${entries.map(r => {
        const c = state.debtCustomers.find(x=>x.id===r.customerId) || {};
        return `<tr>
          <td>${r.date}</td>
          <td>${c.name || "-"}</td>
          <td>${r.type==="debt" ? '<span class="badge red">دين</span>' : '<span class="badge green">تسديد</span>'}</td>
          <td>${formatNum(r.qty)}</td>
          <td>${money(r.amount)}</td>
          <td>${r.note || ""}</td>
        </tr>`;
      }).join("")}
      </tbody>
    </table>
  `;
  byId("customerSelect").innerHTML = state.debtCustomers.map(c=>`<option value="${c.id}">${c.groupName} / ${c.name}</option>`).join("");
}
function renderExpenses(){
  byId("expenseTable").innerHTML = `
    <table>
      <thead><tr><th>التاريخ</th><th>التفصيل</th><th>المبلغ</th><th>الملاحظة</th></tr></thead>
      <tbody>
      ${[...state.expenses].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x => `
        <tr><td>${x.date}</td><td>${x.title}</td><td>${money(x.amount)}</td><td>${x.note || ""}</td></tr>
      `).join("")}
      </tbody>
    </table>
  `;
  byId("outsideProfitTable").innerHTML = `
    <table>
      <thead><tr><th>التاريخ</th><th>التفصيل</th><th>المبلغ</th><th>الملاحظة</th></tr></thead>
      <tbody>
      ${[...state.externalProfits].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x => `
        <tr><td>${x.date}</td><td>${x.title}</td><td>${money(x.amount)}</td><td>${x.note || ""}</td></tr>
      `).join("")}
      </tbody>
    </table>
  `;
}
function renderReports(){
  const dm = dayMetrics(state, activeDate);
  byId("reportSummary").innerHTML = `
    <div class="badge blue">التاريخ: ${activeDate}</div>
    <div class="badge">مبيعات اليوم: ${money(dm.totalSales)}</div>
    <div class="badge">اللترات: ${formatNum(dm.totalLiters)}</div>
    <div class="badge">نقداً: ${money(dm.deliveredCash)}</div>
    <div class="badge">الكتروني: ${money(dm.deliveredElectronic)}</div>
    <div class="badge">تسديد ديون مستلم: ${money(dm.debtPaymentTotal)}</div>
    <div class="badge orange">خارج عداد: ${money(dm.outsideMeterProfit)}</div>
    <div class="badge orange">ربح تجاري: ${money(dm.commercialProfit)}</div>
    <div class="badge red">المصاريف: ${money(dm.expenseTotal)}</div>
  `;
  byId("closuresTable").innerHTML = `
    <table>
      <thead><tr><th>التاريخ</th><th>رقم التقرير</th><th>وقت الإغلاق</th><th>الحالة</th></tr></thead>
      <tbody>
      ${[...state.dailyClosures].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(c => `
        <tr><td>${c.date}</td><td>${c.reportNo}</td><td>${c.closedAt}</td><td><span class="badge green">مؤرشف</span></td></tr>
      `).join("")}
      </tbody>
    </table>
  `;
}
function renderUsers(){
  byId("usersTable").innerHTML = `
    <table>
      <thead><tr><th>نوع الحساب</th><th>اسم العرض</th><th>اسم المستخدم</th><th>مربوط بمضخة</th></tr></thead>
      <tbody>
      ${state.users.map(u => `
        <tr>
          <td>${roleName(u.role)}</td>
          <td>${u.displayName}</td>
          <td>${u.username}</td>
          <td>${u.pumpId ? (getPump(state,u.pumpId)?.name || "-") : "-"}</td>
        </tr>
      `).join("")}
      </tbody>
    </table>
  `;
}
function fuelName(type){
  return type==="regular" ? "عادي" : type==="premium" ? "محسن" : "كاز";
}
function roleName(role){
  return role==="admin" ? "محاسب" : role==="manager" ? "مدير" : "مضخة/عامل";
}
function bindEvents(){
  byId("todayDate").addEventListener("change", e => { activeDate = e.target.value; refreshAll(); });
  byId("activeShift").addEventListener("change", e => { activeShift = e.target.value; refreshAll(); });

  qsa(".nav button").forEach(btn => btn.addEventListener("click", () => {
    qsa(".nav button").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    qsa("[data-section]").forEach(sec => sec.classList.add("hidden"));
    byId(btn.dataset.target).classList.remove("hidden");
  }));

  byId("priceForm").addEventListener("submit", e => {
    e.preventDefault();
    state.pricesHistory.push({
      id:uid("price"),
      startDate:byId("priceDate").value,
      regular:Number(byId("priceRegular").value || 0),
      premium:Number(byId("pricePremium").value || 0),
      diesel:Number(byId("priceDiesel").value || 0),
      dieselCommercialProfit:Number(byId("priceCommercialProfit").value || 0)
    });
    saveData(state);
    e.target.reset();
    renderHeader(); renderPrices(); renderShiftEditor(); renderReports(); renderKPIs();
    setMessage(byId("priceMsg"), "تم حفظ التسعيرة الجديدة بنجاح");
  });

  byId("customerForm").addEventListener("submit", e => {
    e.preventDefault();
    state.debtCustomers.push({
      id:uid("cust"),
      groupName:byId("groupName").value,
      name:byId("customerName").value,
      phone:byId("customerPhone").value
    });
    saveData(state);
    e.target.reset();
    renderDebts();
    setMessage(byId("customerMsg"), "تمت إضافة الزبون");
  });

  byId("debtForm").addEventListener("submit", e => {
    e.preventDefault();
    state.debtEntries.push({
      id:uid("debt"),
      customerId:byId("customerSelect").value,
      type:byId("debtType").value,
      qty:Number(byId("debtQty").value || 0),
      amount:Number(byId("debtAmount").value || 0),
      date:byId("debtDate").value,
      note:byId("debtNote").value
    });
    saveData(state);
    e.target.reset();
    byId("debtDate").value = activeDate;
    renderDebts(); renderReports(); renderKPIs();
    setMessage(byId("debtMsg"), "تم حفظ حركة الدين/التسديد");
  });

  byId("expenseForm").addEventListener("submit", e => {
    e.preventDefault();
    state.expenses.push({
      id:uid("exp"),
      date:byId("expenseDate").value,
      title:byId("expenseTitle").value,
      amount:Number(byId("expenseAmount").value || 0),
      note:byId("expenseNote").value
    });
    saveData(state);
    e.target.reset(); byId("expenseDate").value = activeDate;
    renderExpenses(); renderReports(); renderKPIs();
    setMessage(byId("expenseMsg"), "تمت إضافة المصروف");
  });

  byId("outsideForm").addEventListener("submit", e => {
    e.preventDefault();
    state.externalProfits.push({
      id:uid("out"),
      date:byId("outsideDate").value,
      title:byId("outsideTitle").value,
      amount:Number(byId("outsideAmount").value || 0),
      note:byId("outsideNote").value
    });
    saveData(state);
    e.target.reset(); byId("outsideDate").value = activeDate;
    renderExpenses(); renderReports(); renderKPIs();
    setMessage(byId("outsideMsg"), "تم حفظ الربح خارج العداد");
  });

  byId("closeShiftBtn").addEventListener("click", () => {
    const session = ensureSession(state, activeDate, activeShift);
    session.status = "closed";
    session.closedAt = nowTime();
    saveData(state);
    refreshAll();
    setMessage(byId("shiftMsg"), "تم قفل الوردية وحفظ بياناتها");
  });

  byId("reopenShiftBtn").addEventListener("click", () => {
    const session = ensureSession(state, activeDate, activeShift);
    session.status = "open";
    saveData(state);
    refreshAll();
    setMessage(byId("shiftMsg"), "تمت إعادة فتح الوردية");
  });

  byId("closeDayBtn").addEventListener("click", () => {
    const existing = state.dailyClosures.find(x => x.date===activeDate);
    const reportNo = `${state.settings.archivePrefix}-${activeDate.replaceAll("-","")}`;
    if(existing){
      existing.closedAt = nowTime();
      existing.reportNo = reportNo;
    }else{
      state.dailyClosures.push({id:uid("closure"), date:activeDate, reportNo, closedAt:nowTime()});
    }
    saveData(state);
    renderReports();
    buildPrintableReport();
    setMessage(byId("reportMsg"), "تم أرشفة اليوم وتجهيز التقرير للطباعة/PDF");
  });

  byId("printReportBtn").addEventListener("click", () => {
    buildPrintableReport();
    window.print();
  });

  byId("exportBackupBtn").addEventListener("click", exportJsonBackup);
  byId("importBackup").addEventListener("change", e => {
    const file = e.target.files[0];
    if(!file) return;
    importJsonBackup(file, ok => {
      if(ok){
        state = loadData();
        refreshAll();
        setMessage(byId("backupMsg"), "تم استيراد النسخة الاحتياطية بنجاح");
      }else{
        setMessage(byId("backupMsg"), "فشل استيراد الملف", "error");
      }
    });
  });
  byId("resetBtn").addEventListener("click", () => {
    if(confirm("هل أنت متأكد من إعادة النظام إلى البيانات التجريبية؟")){
      resetSystem();
      state = loadData();
      refreshAll();
      setMessage(byId("backupMsg"), "تمت إعادة تهيئة النظام");
    }
  });
}
function buildPrintableReport(){
  const dm = dayMetrics(state, activeDate);
  const debt = getAllDebtSummary(state);
  const closure = state.dailyClosures.find(x=>x.date===activeDate);
  const reportNo = closure?.reportNo || `${state.settings.archivePrefix}-${activeDate.replaceAll("-","")}`;
  const mRows = sessionMetrics(state, dm.morning).rows;
  const eRows = sessionMetrics(state, dm.evening).rows;
  byId("printArea").innerHTML = `
    <div id="printArea" class="print-shell">
      <h2>${state.settings.stationName}</h2>
      <p>تقرير يومي شامل للقاصة والعدادات والديون</p>
      <div class="inline">
        <span>رقم التقرير: <strong>${reportNo}</strong></span>
        <span>التاريخ: <strong>${activeDate}</strong></span>
        <span>وقت الإصدار: <strong>${nowTime()}</strong></span>
      </div>

      <h3 style="margin-top:18px;">ملخص اليوم</h3>
      <table class="print-table">
        <tr><th>إجمالي اللترات</th><th>إجمالي المبيعات</th><th>واصل نقداً</th><th>الكتروني</th><th>ديون اليوم</th><th>تسديد ديون اليوم</th></tr>
        <tr><td>${formatNum(dm.totalLiters)}</td><td>${money(dm.totalSales)}</td><td>${money(dm.deliveredCash)}</td><td>${money(dm.deliveredElectronic)}</td><td>${money(dm.debtSalesTotal)}</td><td>${money(dm.debtPaymentTotal)}</td></tr>
      </table>

      <h3 style="margin-top:18px;">القاصة الصباحية</h3>
      ${printSessionTable(mRows)}

      <h3 style="margin-top:18px;">القاصة المسائية</h3>
      ${printSessionTable(eRows)}

      <h3 style="margin-top:18px;">المصاريف والأرباح المباشرة</h3>
      <table class="print-table">
        <tr><th>مصروفات اليوم</th><th>أرباح خارج العداد</th><th>ربح الكاز التجاري</th><th>الرصيد القائم للديون</th></tr>
        <tr><td>${money(dm.expenseTotal)}</td><td>${money(dm.outsideMeterProfit)}</td><td>${money(dm.commercialProfit)}</td><td>${money(debt.totalBalance)}</td></tr>
      </table>

      <h3 style="margin-top:18px;">المصروفات المسجلة</h3>
      <table class="print-table">
        <thead><tr><th>التفصيل</th><th>المبلغ</th><th>ملاحظة</th></tr></thead>
        <tbody>
          ${dm.expenses.length ? dm.expenses.map(x=>`<tr><td>${x.title}</td><td>${money(x.amount)}</td><td>${x.note || ""}</td></tr>`).join("") : `<tr><td colspan="3">لا توجد مصروفات</td></tr>`}
        </tbody>
      </table>

      <h3 style="margin-top:18px;">الأرباح خارج العداد</h3>
      <table class="print-table">
        <thead><tr><th>التفصيل</th><th>المبلغ</th><th>ملاحظة</th></tr></thead>
        <tbody>
          ${dm.externalProfits.length ? dm.externalProfits.map(x=>`<tr><td>${x.title}</td><td>${money(x.amount)}</td><td>${x.note || ""}</td></tr>`).join("") : `<tr><td colspan="3">لا توجد أرباح خارج العداد</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}
function printSessionTable(rows){
  return `<table class="print-table">
    <thead><tr><th>المضخة</th><th>الافتتاحي</th><th>الختامي</th><th>اللترات</th><th>المبيعات</th><th>واصل نقدي</th><th>الكتروني</th><th>دين</th><th>خارج عداد</th><th>ربح تجاري</th><th>الباقي</th></tr></thead>
    <tbody>
      ${rows.map(r=>`
        <tr>
          <td>${getPump(state,r.entry.pumpId).name}</td>
          <td>${formatNum(r.calc.opening)}</td>
          <td>${formatNum(r.calc.closing)}</td>
          <td>${formatNum(r.calc.liters)}</td>
          <td>${money(r.calc.sales)}</td>
          <td>${money(r.calc.deliveredCash)}</td>
          <td>${money(r.calc.deliveredElectronic)}</td>
          <td>${money(r.calc.deliveredDebt)}</td>
          <td>${money(r.calc.outsideMeterProfit)}</td>
          <td>${money(r.calc.commercialProfit)}</td>
          <td>${money(r.calc.remaining)}</td>
        </tr>`).join("")}
    </tbody>
  </table>`;
}


let data = loadData();
let currentUser = null;
function renderWorker(){
  const user = currentUser;
  const pump = getPump(data, user.pumpId);
  const date = byId("workerDate").value || todayISO();
  const shift = byId("workerShift").value || "morning";
  const session = ensureSession(data, date, shift);
  saveData(data);
  const entry = session.pumpEntries.find(x=>x.pumpId===pump.id);
  const calc = calcPumpEntry(data, entry, date);
  const prices = getCurrentPriceMap(data, date);
  byId("workerHeaderName").textContent = user.displayName;
  byId("pumpName").textContent = pump.name;
  byId("fuelType").textContent = pump.fuelType==="regular"?"عادي":pump.fuelType==="premium"?"محسن":"كاز";
  byId("priceType").textContent = money(calc.price);
  byId("openReading").textContent = formatNum(calc.opening);
  byId("closeReading").textContent = formatNum(calc.closing);
  byId("litersSold").textContent = formatNum(calc.liters);
  byId("salesAmount").textContent = money(calc.sales);
  byId("cashDelivered").textContent = money(calc.deliveredCash);
  byId("electronicDelivered").textContent = money(calc.deliveredElectronic);
  byId("debtDelivered").textContent = money(calc.deliveredDebt);
  byId("outsideProfit").textContent = money(calc.outsideMeterProfit);
  byId("commercialProfit").textContent = money(calc.commercialProfit);
  byId("remainingAmount").textContent = money(calc.remaining);
  byId("shiftStatusWorker").innerHTML = session.status==="closed" ? `<span class="badge green">هذه الوردية مقفلة من الإدارة</span>` : `<span class="badge orange">الوردية مفتوحة وتُحدَّث من الإدارة</span>`;
  byId("workerDateLabel").textContent = date;
  byId("workerShiftLabel").textContent = shift==="morning"?"الصباحي":"المسائي";

  byId("workerTable").innerHTML = `
    <table>
      <thead><tr><th>البند</th><th>القيمة</th></tr></thead>
      <tbody>
        <tr><td>العداد الافتتاحي</td><td>${formatNum(calc.opening)}</td></tr>
        <tr><td>العداد الختامي</td><td>${formatNum(calc.closing)}</td></tr>
        <tr><td>المجموع / لتر</td><td>${formatNum(calc.liters)}</td></tr>
        <tr><td>المبيعات / دينار</td><td>${money(calc.sales)}</td></tr>
        <tr><td>واصل نقداً للإدارة</td><td>${money(calc.deliveredCash)}</td></tr>
        <tr><td>الكتروني</td><td>${money(calc.deliveredElectronic)}</td></tr>
        <tr><td>دين</td><td>${money(calc.deliveredDebt)}</td></tr>
        <tr><td>خارج عداد</td><td>${money(calc.outsideMeterProfit)}</td></tr>
        <tr><td>ربح كاز تجاري</td><td>${money(calc.commercialProfit)}</td></tr>
        <tr><td>المتبقي / الفرق</td><td>${money(calc.remaining)}</td></tr>
      </tbody>
    </table>
  `;
}


let adminEventsBound = false;
let appMode = null;

function showScreen(mode){
  appMode = mode;
  byId("loginScreen").classList.toggle("hidden", mode !== "login");
  byId("adminApp").classList.toggle("hidden", mode !== "admin");
  byId("workerApp").classList.toggle("hidden", mode !== "worker");
}

function logoutToLogin(){
  showScreen("login");
  byId("password").value = "";
  setMessage(byId("loginMsg"), "تم تسجيل الخروج بنجاح");
}

function initAdmin(user){
  byId("currentUserText").textContent = user.displayName;
  qsa(".nav button").forEach(b=>b.classList.remove("active"));
  if(qsa(".nav button")[0]) qsa(".nav button")[0].classList.add("active");
  qsa("[data-section]").forEach((sec, i) => sec.classList.toggle("hidden", i !== 0));
  byId("todayDate").value = activeDate;
  byId("activeShift").value = activeShift;
  byId("debtDate").value = activeDate;
  byId("expenseDate").value = activeDate;
  byId("outsideDate").value = activeDate;
  byId("priceDate").value = activeDate;
  if(!adminEventsBound){
    bindEvents();
    byId("logoutAdminBtn").addEventListener("click", logoutToLogin);
    adminEventsBound = true;
  }
  refreshAll();
  showScreen("admin");
}

function initWorker(user){
  currentUser = user;
  byId("workerDate").value = todayISO();
  if(!byId("workerDate").dataset.bound){
    byId("workerDate").addEventListener("change", renderWorker);
    byId("workerShift").addEventListener("change", renderWorker);
    byId("logoutWorkerBtn").addEventListener("click", logoutToLogin);
    byId("workerDate").dataset.bound = "1";
  }
  renderWorker();
  showScreen("worker");
}

document.addEventListener("DOMContentLoaded", () => {
  showScreen("login");
  byId("workerDate").value = todayISO();
  byId("loginForm").addEventListener("submit", e => {
    e.preventDefault();
    const username = byId("username").value.trim();
    const password = byId("password").value.trim();
    const dataNow = loadData();
    const user = getUser(dataNow, username, password);
    if(!user){
      setMessage(byId("loginMsg"), "بيانات الدخول غير صحيحة", "error");
      return;
    }
    setMessage(byId("loginMsg"), "تم تسجيل الدخول");
    if(["admin","manager"].includes(user.role)){
      initAdmin(user);
    }else if(user.role === "worker"){
      data = dataNow;
      initWorker(user);
    }
  });
  byId("demoBtn").addEventListener("click", () => {
    byId("username").value = "admin";
    byId("password").value = "1234";
  });
});
