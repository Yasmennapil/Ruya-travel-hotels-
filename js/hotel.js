var API_KEY = "a5363b8f18msh1efbfa194ec18d1p159a84jsn0d971d612c30";
var API_HOST = "booking-com15.p.rapidapi.com";
var API_BASE = "https://" + API_HOST + "/api/v1/hotels/";
var CURRENCY = "EGP";
var CACHE_HOURS = 24;

var KNOWN_DEST = {
  "Cairo": { id: "-290692", type: "CITY" }
};

var FALLBACK = [
  { name: "Nile View Hotel", stars: 4, price: 2800, rating: 4.5, cancel: 1, img: "./img/hotel1.jpg", amenities: "wifi,pool,breakfast" },
  { name: "City Inn", stars: 3, price: 1200, rating: 3.8, cancel: 0, img: "./img/hotel2.jpg", amenities: "wifi" },
  { name: "Grand Palace Resort", stars: 5, price: 4900, rating: 4.9, cancel: 1, img: "./img/hotel3.jpg", amenities: "wifi,pool,breakfast,parking" }
];

var params = new URLSearchParams(window.location.search);
var list = document.getElementById("hotelsList");
var cards = [];
var sortMode = "recommended";
var currency = CURRENCY;
var usingApi = false;

function fmt(n) { return Number(n).toLocaleString("en-US"); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

document.getElementById("hotelDest").value = params.get("dest") || "";
document.getElementById("checkIn").value = params.get("checkin") || "";
document.getElementById("checkOut").value = params.get("checkout") || "";
if (params.get("guests")) document.getElementById("hotelGuests").value = params.get("guests");
if (params.get("rooms")) document.getElementById("hotelRooms").value = params.get("rooms");
document.getElementById("freeCancel").checked = params.get("cancel") === "1";

function updateBanner() {
  var dest = document.getElementById("hotelDest").value.trim();
  document.getElementById("routeTitle").textContent = dest ? "Hotels in " + dest : "Hotels";

  var parts = [];
  if (document.getElementById("checkIn").value && document.getElementById("checkOut").value) {
    parts.push(document.getElementById("checkIn").value + " → " + document.getElementById("checkOut").value);
  }
  parts.push(document.getElementById("hotelGuests").value);
  parts.push(document.getElementById("hotelRooms").value + (Number(document.getElementById("hotelRooms").value) > 1 ? " Rooms" : " Room"));
  document.getElementById("routeInfo").textContent = parts.join(" · ");
  document.getElementById("cancelBadge").classList.toggle("d-none", !document.getElementById("freeCancel").checked);
}

document.querySelectorAll('[data-bs-toggle="menu"]').forEach(function (input) {
  var box = input.parentElement;
  var menu = box.querySelector(".menu");
  menu.style.display = "none";

  input.addEventListener("focus", function () { menu.style.display = "block"; });

  menu.querySelectorAll(".menu-item").forEach(function (btn) {
    btn.addEventListener("click", function () {
      input.value = btn.dataset.value;
      menu.style.display = "none";
    });
  });

  document.addEventListener("click", function (e) {
    if (!box.contains(e.target)) menu.style.display = "none";
  });
});

var noResults = document.createElement("div");
noResults.className = "bg-white border rounded-4 p-4 text-center d-none";
noResults.textContent = "No hotels match your filters.";
list.parentNode.appendChild(noResults);

var notice = document.createElement("div");
notice.className = "fs-sm mb-2 d-none";
list.parentNode.insertBefore(notice, list);

function setNotice(text) {
  notice.textContent = text || "";
  notice.classList.toggle("d-none", !text);
}

function checkedValues(name) {
  return Array.from(document.querySelectorAll('input[name="' + name + '"]:checked'))
    .map(function (i) { return i.value; });
}

function applyAll() {
  var stars = checkedValues("stars");
  var amenities = checkedValues("amenity");
  var maxPrice = Number(document.getElementById("priceRange").value);
  var minRating = Number(document.querySelector('input[name="rating"]:checked').value);
  var cancelOnly = document.getElementById("freeCancel").checked;

  document.getElementById("priceValue").textContent = fmt(maxPrice);

  var visible = [];
  cards.forEach(function (card) {
    var ok = true;
    if (stars.length && stars.indexOf(card.dataset.stars) === -1) ok = false;
    if (Number(card.dataset.price) > maxPrice) ok = false;
    if (Number(card.dataset.rating) < minRating) ok = false;
    if (cancelOnly && card.dataset.cancel !== "1") ok = false;

    var have = card.dataset.amenities ? card.dataset.amenities.split(",") : [];
    amenities.forEach(function (a) { if (have.indexOf(a) === -1) ok = false; });

    card.classList.toggle("d-none", !ok);
    if (ok) visible.push(card);
  });

  var sorted = visible.slice();
  if (sortMode === "cheapest") {
    sorted.sort(function (a, b) { return a.dataset.price - b.dataset.price; });
  } else if (sortMode === "top") {
    sorted.sort(function (a, b) { return b.dataset.rating - a.dataset.rating; });
  }
  sorted.forEach(function (card) { list.appendChild(card); });

  noResults.classList.toggle("d-none", visible.length > 0);
  updateTabs(visible);
  updateBanner();
}

function updateTabs(visible) {
  var tabs = document.querySelectorAll("#sortTabs .sort-tab small");
  if (!visible.length) {
    tabs.forEach(function (t) { t.textContent = "—"; });
    return;
  }
  var cheapest = visible.slice().sort(function (a, b) { return a.dataset.price - b.dataset.price; })[0];
  var top = visible.slice().sort(function (a, b) { return b.dataset.rating - a.dataset.rating; })[0];
  var rec = visible.slice().sort(function (a, b) { return cards.indexOf(a) - cards.indexOf(b); })[0];

  function label(c) { return currency + " " + fmt(c.dataset.price) + " · " + c.dataset.rating + " ★"; }
  tabs[0].textContent = label(rec);
  tabs[1].textContent = label(cheapest);
  tabs[2].textContent = label(top);
}

var modes = ["recommended", "cheapest", "top"];
document.querySelectorAll("#sortTabs .sort-tab").forEach(function (tab, i) {
  tab.addEventListener("click", function () {
    document.querySelectorAll("#sortTabs .sort-tab").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");
    sortMode = modes[i];
    applyAll();
  });
});

document.querySelectorAll("#filters input").forEach(function (input) {
  input.addEventListener("input", applyAll);
});
document.getElementById("freeCancel").addEventListener("change", applyAll);

document.getElementById("resetFilters").addEventListener("click", function (e) {
  e.preventDefault();
  document.querySelectorAll('#filters input[type="checkbox"]').forEach(function (i) { i.checked = false; });
  document.querySelector('input[name="rating"][value="0"]').checked = true;
  document.getElementById("priceRange").value = document.getElementById("priceRange").max;
  applyAll();
});

document.getElementById("searchBtn").addEventListener("click", function () {
  var p = new URLSearchParams({
    dest: document.getElementById("hotelDest").value,
    checkin: document.getElementById("checkIn").value,
    checkout: document.getElementById("checkOut").value,
    guests: document.getElementById("hotelGuests").value,
    rooms: document.getElementById("hotelRooms").value,
    cancel: document.getElementById("freeCancel").checked ? "1" : "0"
  });
  window.location.href = "hotel.html?" + p.toString();
});

function ratingWord(r) {
  if (r >= 4.5) return "Excellent";
  if (r >= 4) return "Very good";
  if (r >= 3.5) return "Good";
  return "Fair";
}

function amenityIcons(csv) {
  var map = {
    wifi: '<span class="me-2"><i class="fa-solid fa-wifi"></i> Wi-Fi</span>',
    pool: '<span class="me-2"><i class="fa-solid fa-person-swimming"></i> Pool</span>',
    breakfast: '<span class="me-2"><i class="fa-solid fa-mug-hot"></i> Breakfast</span>',
    parking: '<span><i class="fa-solid fa-square-parking"></i> Parking</span>'
  };
  return csv ? csv.split(",").map(function (a) { return map[a] || ""; }).join("") : "";
}

function cardHTML(h, city) {
  var starsHtml = "";
  for (var i = 0; i < h.stars; i++) starsHtml += '<i class="fa-solid fa-star"></i>';
  var sep = h.stars ? " · " : "";

  return '' +
    '<div class="hotel-card bg-white border rounded-4 p-3"' +
    ' data-name="' + esc(h.name) + '" data-city="' + esc(city) + '"' +
    ' data-price="' + h.price + '" data-stars="' + h.stars + '" data-rating="' + h.rating + '"' +
    ' data-amenities="' + esc(h.amenities) + '" data-cancel="' + h.cancel + '">' +
    '<div class="row align-items-center g-3">' +
      '<div class="col-12 md:col-3"><img src="' + esc(h.img) + '" alt="' + esc(h.name) + '" class="w-100 rounded-3 hotel-img"></div>' +
      '<div class="col-12 md:col-6">' +
        '<div class="fs-lg fw-semibold">' + esc(h.name) + '</div>' +
        '<div class="fs-sm mb-1">' + starsHtml + sep + esc(city) + '</div>' +
        '<div class="fs-sm">' + amenityIcons(h.amenities) + '</div>' +
        (h.cancel ? '<div class="fs-sm fw-semibold mt-2"><i class="fa-solid fa-circle-check"></i> Free cancellation</div>' : '') +
      '</div>' +
      '<div class="col-12 md:col-3 md:text-end text-center">' +
        '<div class="fs-sm fw-semibold mb-1">' + h.rating + ' ★ ' + ratingWord(h.rating) + '</div>' +
        '<div class="fs-xl fw-semibold">' + esc(currency) + ' ' + fmt(h.price) + '</div>' +
        '<div class="fs-sm mb-2">per night</div>' +
        '<button type="button" class="btn-solid stylesearch fs-lg fw-semibold rounded-pill px-5">Select</button>' +
      '</div>' +
    '</div></div>';
}

function renderHotels(hotels, city) {
  list.innerHTML = hotels.map(function (h) { return cardHTML(h, city); }).join("");
  cards = Array.from(list.querySelectorAll(".hotel-card"));

  var max = 500;
  hotels.forEach(function (h) { if (h.price > max) max = h.price; });
  var top = Math.ceil(max / 500) * 500;
  document.getElementById("priceRange").max = top;
  document.getElementById("priceRange").value = top;

  var group = document.getElementById("amenitiesGroup");
  if (group) group.classList.toggle("d-none", usingApi);
  var cur = document.getElementById("priceCur");
  if (cur) cur.textContent = currency;

  applyAll();
}
function apiGet(endpoint, query) {
  var url = API_BASE + endpoint + "?" + new URLSearchParams(query).toString();
  return fetch(url, {
    method: "GET",
    headers: { "x-rapidapi-key": API_KEY, "x-rapidapi-host": API_HOST }
  }).then(function (res) {
    if (!res.ok) throw new Error("API error " + res.status);
    return res.json();
  });
}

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

function getDest(city) {
  if (KNOWN_DEST[city]) return Promise.resolve(KNOWN_DEST[city]);

  var saved = readCache("dest:" + city);
  if (saved) return Promise.resolve(saved);

  return apiGet("searchDestination", { query: city }).then(function (json) {
    var first = json.data && json.data[0];
    if (!first) throw new Error("No destination");
    var dest = { id: String(first.dest_id), type: String(first.search_type).toUpperCase() };
    writeCache("dest:" + city, dest);
    return dest;
  });
}

function nightsBetween(a, b) {
  var n = Math.round((new Date(b) - new Date(a)) / 86400000);
  return n > 0 ? n : 1;
}

function mapApiHotel(item, nights, rooms) {
  var p = item.property || {};
  var label = item.accessibilityLabel || "";
  var gross = p.priceBreakdown && p.priceBreakdown.grossPrice;
  if (!p.name || !gross) return null;

  if (gross.currency) currency = gross.currency;
  var total = Number(gross.value);
  var rating5 = p.reviewScore ? Math.round((p.reviewScore / 2) * 10) / 10 : 0;

  return {
    name: p.name,
    stars: Number(p.propertyClass) || 0,
    price: Math.round(total / nights / rooms),
    rating: rating5,
    cancel: /free cancellation/i.test(label) ? 1 : 0,
    img: (p.photoUrls && p.photoUrls[0]) || "./img/5.png",
    amenities: ""
  };
}

function useFallback(city, message) {
  usingApi = false;
  currency = CURRENCY;
  setNotice(message);
  renderHotels(FALLBACK, city || "Cairo");
}

function cleanCity(text) {
  return text.replace(/\s*\(.*\)/, "").trim();
}

function loadHotels() {
  var city = cleanCity(document.getElementById("hotelDest").value);
  var checkin = document.getElementById("checkIn").value;
  var checkout = document.getElementById("checkOut").value;

  if (!city || !checkin || !checkout) {
    useFallback(city, "Choose a destination and dates to see live prices. Showing sample hotels.");
    return;
  }

  var guests = parseInt(document.getElementById("hotelGuests").value) || 2;
  var rooms = parseInt(document.getElementById("hotelRooms").value) || 1;
  var nights = nightsBetween(checkin, checkout);
  var cacheKey = "hotels:" + [city, checkin, checkout, guests, rooms, CURRENCY].join("|");

  var cached = readCache(cacheKey);
  if (cached) {
    usingApi = true;
    currency = cached.currency;
    setNotice("");
    renderHotels(cached.hotels, city);
    return;
  }

  list.innerHTML = '<div class="bg-white border rounded-4 p-4 text-center">Loading hotels...</div>';
  cards = [];

  getDest(city)
  .then(function (dest) {
   return apiGet("searchHotels", {
    dest_id: dest.id,
    search_type: dest.type,
    arrival_date: checkin,
        departure_date: checkout,
        adults: guests,
        room_qty: rooms,
        currency_code: CURRENCY
      });
   })
  .then(function (json) {
      var items = (json.data && json.data.hotels) || [];
      var hotels = items.map(function (it) { return mapApiHotel(it, nights, rooms); })
                        .filter(function (h) { return h; });
      if (!hotels.length) throw new Error("Empty");

      usingApi = true;
      writeCache(cacheKey, { hotels: hotels, currency: currency });
      setNotice(currency !== CURRENCY ? "Prices shown in " + currency : "");
      renderHotels(hotels, city);
    })
.catch(function (err) {
 console.warn("Hotels API failed:", err);
 useFallback(city, "Live prices are unavailable right now. Showing sample hotels.");
    });
}

loadHotels();

var hotelDlg = document.createElement("dialog");
hotelDlg.style.cssText = "border:none;border-radius:20px;padding:0;max-width:480px;width:92%;box-shadow:0 10px 40px rgba(0,0,0,.3)";
document.body.appendChild(hotelDlg);

hotelDlg.addEventListener("click", function (e) {
  if (e.target === hotelDlg) hotelDlg.close();
});

function hotelEsc(s) {
  var d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function hotelRow(label, value) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #eee">' +
    '<span style="color:#666">' + label + '</span><strong style="text-align:right">' + value + '</strong></div>';
}

function findHotelCard(btn) {
  var el = btn.parentElement;
  while (el && el !== document.body) {
    var parent = el.parentElement;
    if (parent && parent.children.length > 1 &&
        el.querySelectorAll("button").length === 1 &&
        el.querySelector("img, h1, h2, h3, h4, h5, h6") &&
        el.textContent.trim().length > 30) {
      return el;
    }
    el = parent;
  }
  return btn.parentElement;
}

function openHotelDialog(btn) {
  var card = findHotelCard(btn);

  var copy = card.cloneNode(true);
  copy.querySelectorAll("button, a.btn, script").forEach(function (b) { b.remove(); });
  copy.removeAttribute("id");
  copy.classList.remove("d-none");
  copy.style.cssText = "margin:0 0 12px;border:1px solid #eee;border-radius:12px;padding:10px;max-height:260px;overflow:auto";
  copy.querySelectorAll("img").forEach(function (img) {
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    img.style.maxHeight = "140px";
    img.style.objectFit = "cover";
  });

  var destInput = document.getElementById("hotelDest");
  var dest = destInput ? destInput.value : "";
  var dates = document.querySelectorAll('input[type="date"]');
  var checkin = dates[0] ? dates[0].value : "";
  var checkout = dates[1] ? dates[1].value : "";
  var nights = "";
  if (checkin && checkout) {
    var n = Math.round((new Date(checkout) - new Date(checkin)) / 86400000);
    if (n > 0) nights = n + (n === 1 ? " night" : " nights");
  }

  hotelDlg.innerHTML = '<div style="padding:24px">' +
    '<h4 style="margin:0 0 4px">Review your stay</h4>' +
    '<p style="margin:0 0 12px;color:#666">Check the details before you confirm.</p>' +
    '<div id="hotelCopy"></div>' +
    (dest ? hotelRow("Destination", hotelEsc(dest)) : "") +
    (checkin ? hotelRow("Check-in", hotelEsc(checkin)) : "") +
    (checkout ? hotelRow("Check-out", hotelEsc(checkout)) : "") +
    (nights ? hotelRow("Length of stay", nights) : "") +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid #eee">' +
    '<span style="color:#666">Payment method</span>' +
    '<select id="hotelPay" class="form-control w-auto"><option>Cash payment</option><option>Bank transfer</option></select></div>' +
    '<div style="display:flex;gap:10px;margin-top:16px">' +
    '<button type="button" id="hotelCancel" class="btn btn-outline-secondary rounded-pill px-4">Cancel</button>' +
    '<button type="button" id="hotelConfirm" class="btn-solid stylesearch fw-semibold rounded-pill px-5 flex-grow-1">Confirm booking</button>' +
    '</div></div>';

  document.getElementById("hotelCopy").appendChild(copy);
  document.getElementById("hotelCancel").addEventListener("click", function () { hotelDlg.close(); });
  document.getElementById("hotelConfirm").addEventListener("click", function () {
    var chosen = document.getElementById("hotelPay").value;
    var payNote = chosen === "Bank transfer"
      ? "Please transfer the amount within 24 hours. We will send you the bank details."
      : "You will pay in cash when you complete your booking.";
    hotelDlg.innerHTML = '<div style="padding:32px;text-align:center">' +
      '<i class="fa-solid fa-circle-check" style="font-size:3rem;color:#198754"></i>' +
      '<h4 style="margin:16px 0 8px">Booking request received</h4>' +
      '<p style="color:#666;margin-bottom:4px">Payment method: <strong>' + hotelEsc(chosen) + '</strong></p>' +
      '<p style="color:#666">' + payNote + '</p>' +
      '<button type="button" id="hotelClose" class="btn-solid stylesearch fw-semibold rounded-pill px-5">Close</button></div>';
    document.getElementById("hotelClose").addEventListener("click", function () { hotelDlg.close(); });
  });
  hotelDlg.showModal();
}

document.addEventListener("click", function (e) {
  var btn = e.target.closest("button, a");
  if (!btn || hotelDlg.contains(btn)) return;
  if (/^select$/i.test(btn.textContent.trim())) {
    e.preventDefault();
    openHotelDialog(btn);
  }
});