document.querySelectorAll(".menu-item[data-value]").forEach(function (item) {
  item.addEventListener("click", function () {
    item.closest(".place-field").querySelector("input").value = item.dataset.value;
  });
});


document.getElementById("swapBtn").addEventListener("click", function () {
  const from = document.getElementById("fromInput");
  const to = document.getElementById("toInput");
  const temp = from.value;
  from.value = to.value;
  to.value = temp;
});


document.getElementById("oneway").addEventListener("change", function () {
  document.getElementById("returnPart").classList.add("d-none");
});
document.getElementById("roundtrip").addEventListener("change", function () {
  document.getElementById("returnPart").classList.remove("d-none");
});


document.querySelectorAll('[data-bs-toggle="tab"]').forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".tab-pane").forEach(function (p) {
    p.classList.remove("show", "active");
    });
    document.querySelectorAll(".nav-pills .nav-link").forEach(function (b) {
      b.classList.remove("active");
    });
    document.querySelector(btn.dataset.bsTarget).classList.add("show", "active");
    btn.classList.add("active");
  });
});


var checkIn = document.getElementById("checkIn");
var checkOut = document.getElementById("checkOut");

if (checkIn && checkOut) {
  var today = new Date().toISOString().split("T")[0];
  checkIn.min = today;
  checkOut.min = today;


  [checkIn, checkOut].forEach(function (input) {
    input.addEventListener("click", function () {
      try { input.showPicker(); } catch (error) {}
    });
  });

  checkIn.addEventListener("change", function () {
    checkOut.min = checkIn.value;
    if (checkOut.value && checkOut.value < checkIn.value) {
      checkOut.value = "";
    }
  });
}


document.getElementById("flightsSearch").addEventListener("click", function () {
  var params = new URLSearchParams({
    from: document.getElementById("fromInput").value,
    to: document.getElementById("toInput").value,
    depart: document.getElementById("departDate").value,
    ret: document.getElementById("oneway").checked ? "" : document.getElementById("returnDate").value,
    adults: document.getElementById("adults").value,
    cabin: document.getElementById("cabin").value,
    direct: document.getElementById("direct").checked ? "1" : "0",
    pay: document.getElementById("payment").value
  });
  window.location.href = "flights.html?" + params.toString();
});




document.getElementById("hotelsSearch").addEventListener("click", function () {
  var params = new URLSearchParams({
    dest: document.getElementById("hotelDest").value,
    checkin: document.getElementById("checkIn").value,
    checkout: document.getElementById("checkOut").value,
    guests: document.getElementById("hotelGuests").value,
    cancel: document.getElementById("freeCancel").checked ? "1" : "0"
    
  });
  window.location.href = "hotel.html?" + params.toString();
});