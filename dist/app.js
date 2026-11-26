'use strict';

const search = document.querySelector('#search');
const arrival = document.querySelector('#arrival');
const departure = document.querySelector('#departure');
const guests = document.querySelector('#guests');
const result = document.querySelector('#result');
const resultCopy = document.querySelector('#result-copy');
const rooms = [...document.querySelectorAll('.room')];
const reservation = document.querySelector('#reservation');
const summary = document.querySelector('#summary');
const saveForm = document.querySelector('#save-form');
const saved = document.querySelector('#saved');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#nav');
const capacity = {standard: 2, comfort: 2, family: 4};
const dateFormat = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
const storageKey = 'lankon-trip';

let selectedRoom;
let searchActive = false;

function moscowToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts();
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key).value).join('-');
}

function nextDate(value) {
  const day = new Date(value);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

function updateDates() {
  arrival.min = moscowToday();
  departure.min = nextDate(arrival.validity.valid ? arrival.value : arrival.min);
  if (arrival.validity.valid && departure.value < departure.min) departure.value = departure.min;
}

function guestLabel(count) {
  return count + (count === 1 ? ' гость' : count < 5 ? ' гостя' : ' гостей');
}

function tripDates() {
  return `с ${dateFormat.format(new Date(arrival.value))} по ${dateFormat.format(new Date(departure.value))}`;
}

function nightLabel() {
  const count = (Date.parse(departure.value) - Date.parse(arrival.value)) / 86400000;
  const last = count % 10;
  const teens = count % 100 >= 11 && count % 100 <= 14;
  return count + (teens ? ' ночей' : last === 1 ? ' ночь' : last >= 2 && last <= 4 ? ' ночи' : ' ночей');
}

function refreshRooms() {
  const count = Number(guests.value);
  const matches = rooms.filter(room => capacity[room.dataset.room] >= count);
  rooms.forEach(room => { room.hidden = !matches.includes(room); });
  result.hidden = false;
  resultCopy.textContent = matches.length
    ? `${guestLabel(count)} · ${nightLabel()} · ${tripDates()}`
    : `В демонстрационном списке нет номера на ${count} гостей. Укажите до 4 гостей.`;
}

function restoreTrip() {
  try {
    const trip = JSON.parse(localStorage.getItem(storageKey));
    if (!trip || trip.arrival < arrival.min || trip.departure <= trip.arrival) return;
    if (!capacity[trip.room] || Number(trip.guests) < 1 || Number(trip.guests) > capacity[trip.room]) return;
    arrival.value = trip.arrival;
    departure.value = trip.departure;
    guests.value = trip.guests;
    if (!guests.value) guests.value = '2';
  } catch {
    // The booking demo remains usable without local storage.
  }
}

arrival.value = moscowToday();
departure.value = nextDate(arrival.value);
updateDates();
restoreTrip();
if (!arrival.validity.valid) arrival.value = moscowToday();
updateDates();

arrival.addEventListener('change', () => {
  updateDates();
  if (searchActive && search.checkValidity()) refreshRooms();
});
[departure, guests].forEach(field => field.addEventListener('change', () => {
  if (searchActive && search.checkValidity()) refreshRooms();
}));

search.addEventListener('submit', event => {
  event.preventDefault();
  arrival.min = moscowToday();
  if (!search.reportValidity()) return;
  searchActive = true;
  refreshRooms();
  document.querySelector('#room-title').focus({preventScroll: true});
  document.querySelector('#rooms').scrollIntoView();
});

document.querySelector('#reset').addEventListener('click', () => {
  rooms.forEach(room => { room.hidden = false; });
  result.hidden = true;
  searchActive = false;
  rooms[0].querySelector('button').focus({preventScroll: true});
});

rooms.forEach(room => room.querySelector('button').addEventListener('click', () => {
  arrival.min = moscowToday();
  if (!search.reportValidity()) return;
  const count = Number(guests.value);
  if (capacity[room.dataset.room] < count) {
    search.requestSubmit();
    return;
  }
  selectedRoom = room.dataset.room;
  summary.textContent = `${room.querySelector('h3').textContent} · ${guestLabel(count)} · ${nightLabel()} ${tripDates()}.`;
  saved.hidden = true;
  reservation.showModal();
}));

saveForm.addEventListener('submit', event => {
  event.preventDefault();
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      arrival: arrival.value, departure: departure.value, guests: guests.value, room: selectedRoom
    }));
    saved.textContent = 'Параметры поездки сохранены в этом браузере.';
  } catch {
    saved.textContent = 'Браузер не разрешил сохранить параметры. Разрешите локальное хранилище и повторите попытку.';
  }
  saved.hidden = false;
});

document.querySelector('#close').addEventListener('click', () => reservation.close());
reservation.addEventListener('click', event => {
  if (event.target === reservation) reservation.close();
});

const serviceDialog = document.querySelector('#service-dialog');
const serviceImage = document.querySelector('#service-dialog-image');
const serviceTitle = document.querySelector('#service-dialog-title');
const serviceDetails = document.querySelector('#service-dialog-details');

document.querySelectorAll('[data-service]').forEach(trigger => {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    const service = document.querySelector(`#${trigger.dataset.service}`);
    const image = service.querySelector('img');
    serviceTitle.textContent = service.querySelector('.service-title').textContent;
    serviceImage.src = image.src;
    serviceImage.alt = image.alt;
    serviceDetails.replaceChildren(document.querySelector(`#${trigger.dataset.service}-details`).content.cloneNode(true));
    serviceDialog.showModal();
  });
});

document.querySelector('#service-close').addEventListener('click', () => serviceDialog.close());
serviceDialog.addEventListener('click', event => {
  if (event.target === serviceDialog) serviceDialog.close();
});

const offerDialog = document.querySelector('#offer-dialog');
const offerImage = document.querySelector('#offer-dialog-image');
const offerTitle = document.querySelector('#offer-dialog-title');
const offerDetails = document.querySelector('#offer-dialog-details');

document.querySelectorAll('[data-offer]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const offer = trigger.closest('.offer');
    const image = offer.querySelector('img');
    offerTitle.textContent = offer.querySelector('h3').textContent;
    offerImage.src = image.src;
    offerImage.alt = image.alt;
    offerDetails.replaceChildren(document.querySelector(`#${trigger.dataset.offer}-offer`).content.cloneNode(true));
    offerDialog.showModal();
  });
});

document.querySelector('#offer-close').addEventListener('click', () => offerDialog.close());
offerDialog.addEventListener('click', event => {
  if (event.target === offerDialog) offerDialog.close();
});
document.querySelector('.offer-book').addEventListener('click', () => offerDialog.close());

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
