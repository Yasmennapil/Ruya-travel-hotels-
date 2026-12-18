var API_KEY = "80c4732a35msh8a9bb4af9680016p10ab2ejsn200d203f398d";
var API_HOST = "booking-com15.p.rapidapi.com";
var API_BASE = "https://" + API_HOST + "/api/v1/flights/";
var CURRENCY = "EGP";
var CACHE_HOURS = 24;

var params = new URLSearchParams(window.location.search);
var list = document.getElementById("flightsList");
var priceRange = document.getElementById("priceRange");
var cards = Array.from(list.querySelectorAll(".flight-card"));
var sortMode = 0;
var currency = CURRENCY;

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

document.getElementById("fromInput").value = params.get("from") || "";
document.getElementById("toInput").value = params.get("to") || "";
document.getElementById("departDate").value = params.get("depart") || "";
document.getElementById("returnDate").value = params.get("ret") || "";
if (params.get("adults")) document.getElementById("adults").value = params.get("adults");
if (params.get("cabin")) document.getElementById("cabin").value = params.get("cabin");
document.getElementById("direct").checked = params.get("direct") === "1";
if (params.has("ret") && !params.get("ret")) document.getElementById("oneway").checked = true;

function toggleReturn() {
  document.getElementById("returnPart").classList.toggle("d-none", document.getElementById("oneway").checked);
}
document.querySelectorAll('input[name="trip"]').forEach(function (r) {
  r.addEventListener("change", toggleReturn);
});
toggleReturn();

document.getElementById("searchBtn").addEventListener("click", function () {
  var p = new URLSearchParams({
    from: document.getElementById("fromInput").value,
    to: document.getElementById("toInput").value,
    depart: document.getElementById("departDate").value,
    ret: document.getElementById("oneway").checked ? "" : document.getElementById("returnDate").value,
    adults: document.getElementById("adults").value,
    cabin: document.getElementById("cabin").value,
    direct: document.getElementById("direct").checked ? "1" : "0",
    pay: params.get("pay") || ""
  });
  window.location.href = "flights.html?" + p.toString();
});

document.querySelectorAll(".menu-item[data-value]").forEach(function (item) {
  item.addEventListener("click", function () {
    item.closest(".position-relative").querySelector("input").value = item.dataset.value;
  });
});

if (params.get("from") && params.get("to")) {
  document.getElementById("routeTitle").textContent = params.get("from") + " → " + params.get("to");
}
var info = [];
if (params.get("depart")) info.push(params.get("depart"));
if (params.get("adults")) info.push(params.get("adults"));
if (params.get("cabin")) info.push(params.get("cabin"));
if (info.length) document.getElementById("routeInfo").textContent = info.join(" · ");

function updateDirectBadge() {
  document.getElementById("directBadge").classList.toggle("d-none", !document.getElementById("direct").checked);
}
updateDirectBadge();


[[200, 8], [370, 6], [165, 13]].forEach(function (d, i) {
  if (cards[i]) {
    cards[i].dataset.duration = d[0];
    cards[i].dataset.hour = d[1];
  }
});

var notice = document.createElement("div");
notice.className = "fs-sm mb-2";
list.parentNode.insertBefore(notice, list);

function checked(name) {
  return Array.from(document.querySelectorAll('input[name="' + name + '"]:checked'))
    .map(function (i) { return i.value; });
}

function timeName(h) {
  if (h >= 6 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18) return "evening";
  return "night";
}

function duration(min) {
  return Math.floor(min / 60) + "h " + (min % 60) + "m";
}

function applyAll() {
  var stops = checked("stops");
  var airlines = checked("airline").map(function (a) { return a.toLowerCase(); });
  var times = checked("time");
  document.getElementById("priceValue").textContent = Number(priceRange.value).toLocaleString("en-US");

  var visible = cards.filter(function (c) {
    var d = c.dataset;
    var ok = (!stops.length || stops.includes(d.stops)) &&
      (!airlines.length || airlines.includes((d.airline || "").toLowerCase())) &&
      (!times.length || times.includes(timeName(Number(d.hour)))) &&
      Number(d.price) <= Number(priceRange.value) &&
      (!document.getElementById("direct").checked || d.stops === "0");
    c.classList.toggle("d-none", !ok);
    return ok;
  });

  function sortBy(key) {
    return visible.slice().sort(function (a, b) { return a.dataset[key] - b.dataset[key]; });
  }
  var groups = [visible, sortBy("price"), sortBy("duration")];
  groups[sortMode].forEach(function (c) { list.appendChild(c); });

  document.querySelectorAll(".sort-tab small").forEach(function (small, i) {
    var c = groups[i][0];
    small.textContent = c
      ? currency + " " + Number(c.dataset.price).toLocaleString("en-US") + " · " + duration(Number(c.dataset.duration))
      : "—";
  });
}

document.querySelectorAll(".sort-tab").forEach(function (tab, i) {
  tab.addEventListener("click", function () {
    document.querySelector(".sort-tab.active").classList.remove("active");
    tab.classList.add("active");
    sortMode = i;
    applyAll();
  });
});

document.querySelectorAll("#filters input").forEach(function (i) {
  i.addEventListener("input", applyAll);
});

document.getElementById("direct").addEventListener("change", function () {
  updateDirectBadge();
  applyAll();
});

document.getElementById("resetFilters").addEventListener("click", function (e) {
  e.preventDefault();
  document.querySelectorAll("#filters input[type='checkbox']").forEach(function (c) { c.checked = false; });
  priceRange.value = priceRange.max;
  applyAll();
});

function readCache(key) {
  try {
    var raw = JSON.parse(localStorage.getItem(key));
    if (raw && Date.now() - raw.time < CACHE_HOURS * 3600 * 1000) return raw.data;
  } catch (e) {}
  return null;
}

function writeCache(key, data) {
  try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), data: data })); } catch (e) {}
}

// Api
function code(text) {
  var m = (text || "").match(/\(([A-Z]{3})\)/);
  return m ? m[1] : "";
}

function toFlight(offer) {
  var seg = offer.segments[0];
  var price = offer.priceBreakdown.total;
  var carrier = seg.legs[0].carriersData[0];
  currency = price.currencyCode;
  return {
    airline: carrier.name,
    logo: carrier.logo || (carrier.code ? "https://r-xx.bstatic.com/data/airlines_logo/" + carrier.code + ".png" : ""),
    price: Math.round(price.units + (price.nanos || 0) / 1e9),
    stops: seg.legs.length - 1,
    duration: Math.round(seg.totalTime / 60),
    from: seg.departureAirport.code,
    to: seg.arrivalAirport.code,
    depart: seg.departureTime.slice(11, 16),
    arrive: seg.arrivalTime.slice(11, 16)
  };
}

function cardHTML(f) {
  var stopText = f.stops === 0 ? "Direct" : f.stops + " stop(s)";
  var logoHTML = f.logo
    ? '<img src="' + esc(f.logo) + '" alt="' + esc(f.airline) + '" style="height:40px;max-width:90px;object-fit:contain" onerror="this.style.display=\'none\'">'
    : '<i class="fa-solid fa-plane fs-2xl"></i>';

  return '<div class="flight-card bg-white border rounded-4 p-3" data-airline="' + esc(f.airline) +
    '" data-price="' + f.price + '" data-stops="' + Math.min(f.stops, 2) +
    '" data-duration="' + f.duration + '" data-hour="' + Number(f.depart.slice(0, 2)) + '">' +
    '<div class="row align-items-center g-3">' +
    '<div class="col-12 md:col-2 text-center">' + logoHTML +
    '<div class="fs-sm fw-semibold">' + esc(f.airline) + '</div></div>' +
    '<div class="col-12 md:col-6"><div class="d-flex align-items-center justify-content-between">' +
    '<div class="text-center"><div class="fs-lg fw-semibold">' + esc(f.depart) + '</div><div class="fs-sm">' + esc(f.from) + '</div></div>' +
    '<div class="flex-grow-1 text-center px-3"><div class="fs-sm">' + duration(f.duration) + '</div><hr class="my-1"><div class="fs-sm">' + stopText + '</div></div>' +
    '<div class="text-center"><div class="fs-lg fw-semibold">' + esc(f.arrive) + '</div><div class="fs-sm">' + esc(f.to) + '</div></div>' +
    '</div></div>' +
    '<div class="col-12 md:col-4 md:text-end text-center">' +
    '<div class="fs-xl fw-semibold mb-2">' + esc(currency) + ' ' + f.price.toLocaleString("en-US") + '</div>' +
    '<button type="button" class="btn-solid stylesearch fs-lg fw-semibold rounded-pill px-5">Select</button>' +
    '</div></div></div>';
}

function render(flights) {
  list.innerHTML = flights.map(cardHTML).join("");
  cards = Array.from(list.querySelectorAll(".flight-card"));
  var max = Math.max.apply(null, flights.map(function (f) { return f.price; }));
  priceRange.min = 0;
  priceRange.max = Math.ceil(max / 500) * 500;
  priceRange.value = priceRange.max;
  applyAll();
}

function loadFlights() {
  var from = code(document.getElementById("fromInput").value);
  var to = code(document.getElementById("toInput").value);
  var depart = document.getElementById("departDate").value;
  var ret = document.getElementById("oneway").checked ? "" : document.getElementById("returnDate").value;
  applyAll();

  if (!from || !to || from === to || !depart || (ret && ret < depart)) {
    notice.textContent = "Choose two cities and valid dates. Showing sample flights.";
    return;
  }

  var query = {
    fromId: from + ".AIRPORT",
    toId: to + ".AIRPORT",
    departDate: depart,
    adults: parseInt(document.getElementById("adults").value) || 1,
    cabinClass: document.getElementById("cabin").value.replace(" Class", "").replace(" ", "_").toUpperCase(),
    currency_code: CURRENCY
  };
  if (ret) query.returnDate = ret;
  var url = API_BASE + "searchFlights?" + new URLSearchParams(query).toString();

  var cached = readCache(url);
  if (cached) {
    currency = cached.currency;
    notice.textContent = "";
    render(cached.flights);
    return;
  }

  notice.textContent = "Loading flights...";
  fetch(url, { headers: { "x-rapidapi-key": API_KEY, "x-rapidapi-host": API_HOST } })
    .then(function (res) {
      if (!res.ok) throw new Error("API error " + res.status);
      return res.json();
    })
    .then(function (json) {
      console.log("Flights API response:", json);
      var offers = (json.data && json.data.flightOffers) || [];
      if (!offers.length) throw new Error("Empty");

      var flights = [];
      offers.forEach(function (o) {
        try { flights.push(toFlight(o)); } catch (e) { console.warn("Skipped offer:", e); }
      });
      if (!flights.length) throw new Error("No valid offers");

      writeCache(url, { currency: currency, flights: flights });
      notice.textContent = "";
      render(flights);
    })
    .catch(function (err) {
      console.warn("Flights API failed:", err);
      notice.textContent = "Live prices are unavailable. Showing sample flights.";
    });
}

loadFlights();

var dlg = document.createElement("dialog");
dlg.style.cssText = "border:none;border-radius:20px;padding:0;max-width:460px;width:92%;box-shadow:0 10px 40px rgba(0,0,0,.3)";
document.body.appendChild(dlg);

dlg.addEventListener("click", function (e) {
  if (e.target === dlg) dlg.close();
});

function row(label, value) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #eee">' +
    '<span style="color:#666">' + label + '</span><strong style="text-align:right">' + value + '</strong></div>';
}

function openFlightDialog(card) {
  var d = card.dataset;

  var times = card.querySelectorAll(".fs-lg");
  function txt(el) { return el ? el.textContent.trim() : ""; }
  var departTime = txt(times[0]), departAirport = times[0] ? txt(times[0].nextElementSibling) : "";
  var arriveTime = txt(times[1]), arriveAirport = times[1] ? txt(times[1].nextElementSibling) : "";

  var stopsNum = Number(d.stops);
  var stopsText = stopsNum === 0 ? "Direct" : (stopsNum >= 2 ? "2+ stops" : "1 stop");
  var isOneWay = document.getElementById("oneway").checked;

  var pay = params.get("pay") === "Bank transfer" ? "Bank transfer" : "Cash payment";

  var html = '<div style="padding:24px">' +
    '<h4 style="margin:0 0 4px">Review your flight</h4>' +
    '<p style="margin:0 0 12px;color:#666">Check the details before you confirm.</p>' +
    row("Airline", esc(d.airline || "")) +
    row("From", esc(document.getElementById("fromInput").value)) +
    row("To", esc(document.getElementById("toInput").value)) +
    row("Departure", esc(document.getElementById("departDate").value) + " · " + esc(departTime) + " " + esc(departAirport)) +
    row("Arrival", esc(arriveTime) + " " + esc(arriveAirport)) +
    (isOneWay ? "" : row("Return date", esc(document.getElementById("returnDate").value))) +
    row("Duration", duration(Number(d.duration))) +
    row("Stops", stopsText) +
    row("Passengers", esc(document.getElementById("adults").value)) +
    row("Cabin", esc(document.getElementById("cabin").value)) +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid #eee">' +
    '<span style="color:#666">Payment method</span>' +
    '<select id="dlgPay" class="form-control w-auto">' +
    '<option' + (pay === "Cash payment" ? " selected" : "") + '>Cash payment</option>' +
    '<option' + (pay === "Bank transfer" ? " selected" : "") + '>Bank transfer</option>' +
    '</select></div>' +
    '<div style="display:flex;justify-content:space-between;padding:14px 0 4px;font-size:1.2rem">' +
    '<span>Total</span><strong>' + esc(currency) + ' ' + Number(d.price).toLocaleString("en-US") + '</strong></div>' +
    '<div style="display:flex;gap:10px;margin-top:16px">' +
    '<button type="button" id="dlgCancel" class="btn btn-outline-secondary rounded-pill px-4">Cancel</button>' +
    '<button type="button" id="dlgConfirm" class="btn-solid stylesearch fw-semibold rounded-pill px-5 flex-grow-1">Confirm booking</button>' +
    '</div></div>';

  dlg.innerHTML = html;
  document.getElementById("dlgCancel").addEventListener("click", function () { dlg.close(); });
  document.getElementById("dlgConfirm").addEventListener("click", function () {
    var chosen = document.getElementById("dlgPay").value;
    var payNote = chosen === "Bank transfer"
      ? "Please transfer the amount within 24 hours. We will send you the bank details."
      : "You will pay in cash when you complete your booking.";
    dlg.innerHTML = '<div style="padding:32px;text-align:center">' +
      '<i class="fa-solid fa-circle-check" style="font-size:3rem;color:#198754"></i>' +
      '<h4 style="margin:16px 0 8px">Booking request received</h4>' +
      '<p style="color:#666;margin-bottom:4px">Payment method: <strong>' + esc(chosen) + '</strong></p>' +
      '<p style="color:#666">' + payNote + '</p>' +
      '<button type="button" id="dlgClose" class="btn-solid stylesearch fw-semibold rounded-pill px-5">Close</button></div>';
    document.getElementById("dlgClose").addEventListener("click", function () { dlg.close(); });
  });
  dlg.showModal();
}

list.addEventListener("click", function (e) {
  var btn = e.target.closest("button");
  var card = btn && btn.closest(".flight-card");
  if (card) openFlightDialog(card);
});