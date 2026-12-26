// ==UserScript==
// @name         QQKF · 航班历史助手
// @namespace    https://github.com/USCCG/qqkf
// @version      1.1.0
// @description  从手动选中的 Flightradar24 或 FlightAware 历史行补全航班草稿
// @match        https://usccg.github.io/qqkf/*
// @match        https://www.flightradar24.com/data/flights/*
// @match        https://www.flightaware.com/live/flight/*
// @match        https://flightaware.com/live/flight/*
// @run-at       document-start
// @noframes
// @grant        GM_openInTab
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// ==/UserScript==

/* global GM_openInTab, GM_setValue, GM_deleteValue, GM_addValueChangeListener, GM_removeValueChangeListener */

// Authored by LLM, model GPT-6
function calendarDay(text) {
	const match = /\b(\d{1,2})[ -]([a-z]{3})[ -](\d{4})\b/i.exec(text);
	if (!match) return text.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
	const month =
		'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(match[2].toLowerCase()) +
		1;
	if (month) return [match[3], String(month).padStart(2, '0'), match[1].padStart(2, '0')].join('-');
}

// Authored by LLM, model GPT-6
function clock(text) {
	const parts = /\b(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(text);
	if (!parts) return '';
	let hour = Number(parts[1]);
	if (parts[3]) hour = (hour % 12) + (parts[3].toUpperCase() === 'PM' ? 12 : 0);
	return String(hour).padStart(2, '0') + ':' + parts[2];
}

// Authored by LLM, model GPT-6
function airport(cell) {
	const link = cell.querySelector('a');
	// On narrow layouts FR24 places the code in a separate responsive badge.
	for (const part of cell.querySelectorAll('a span')) {
		if (!part.children.length && /^[A-Z]{3}$/.test(part.textContent)) return part.textContent;
	}
	const label = cell.innerText;
	return (
		/\(([A-Z]{3,4})(?:\s*\/|\))/.exec(label)?.[1] ||
		/\/airports\/([a-z]{3})(?:[/?#]|$)/i.exec(link?.href)?.[1]?.toUpperCase() ||
		/^[A-Z]{3,4}$/.exec(label.trim())?.[0]
	);
}

// Authored by LLM, model GPT-6
function readRow(row, fr24) {
	const cells = [...row.querySelectorAll(':scope > td, :scope > [role="cell"]')];
	const date = calendarDay(cells[0]?.innerText || '');
	if (!date || cells.length < (fr24 ? 9 : 7) || /cancelled|canceled|diverted/i.test(row.innerText))
		return;
	if (fr24 ? !/landed/i.test(cells[8].innerText) : !/\d+:\d\d/.test(cells[6].innerText)) return;
	const plane = cells[fr24 ? 3 : 1];
	const type = /\b[A-Z0-9]{3,4}\b/.exec(plane.innerText)?.[0] || '';
	const registration =
		plane.querySelectorAll('a')[1]?.innerText.trim() ||
		/\(([A-Z0-9-]{3,12})\)/.exec(plane.innerText)?.[1] ||
		'';
	const from = airport(cells[fr24 ? 1 : 2]);
	const to = airport(cells[fr24 ? 2 : 3]);
	if (!from || !to) return;
	const departure = clock(cells[fr24 ? 6 : 4].innerText);
	const arrival = clock(cells[fr24 ? 8 : 5].innerText);
	const timed =
		!fr24 ||
		confirm(`确认 ${from} ${departure} 和 ${to} ${arrival} 都是机场当地时间？取消将跳过时间。`);
	return {
		Date: date,
		From: from,
		To: to,
		'Aircraft type': type,
		Registration: registration,
		'Departure time (local)': timed ? departure : '',
		'Arrival time (local)': timed ? arrival : ''
	};
}

const detailURL =
	/^https:\/\/(?:www\.)?flightaware\.com\/live\/flight\/([A-Z0-9]{3,8})\/history\/\d{8}\/\d{4}Z\/([A-Z0-9]{3,4})\/([A-Z0-9]{3,4})\/?$/i;

// Match the date printed at departure. The UTC date in the link can be a different day.
// Authored by LLM, model GPT-6
function showLinks(panel, flight, day) {
	const seen = new Set();
	for (const anchor of document.querySelectorAll('tr td:first-child a[href*="/history/"]')) {
		if (!anchor.getClientRects().length || calendarDay(anchor.innerText) !== day) continue;
		const match = detailURL.exec(anchor.href);
		if (!match || match[1].toUpperCase() !== flight || seen.has(anchor.href)) continue;
		seen.add(anchor.href);
		const link = document.createElement('a');
		link.style.cssText =
			'display:block;padding:10px;color:#1748a8;background:white;font:15px sans-serif';
		link.textContent = `${day} · ${match[2]} → ${match[3]} · 详情`;
		link.href = anchor.href + location.hash;
		panel.prepend(link);
	}
	if (!seen.size) {
		const hint = document.createElement('div');
		hint.style.cssText = 'background:white;color:#333;padding:6px';
		hint.textContent = `当前列表未找到 ${day} 的详情链接`;
		panel.prepend(hint);
	}
}

// Authored by LLM, model GPT-6
function readDetail() {
	const summary = document.querySelector('.flightPageSummaryBlock');
	const active = document.querySelector('.flightPageDataRowActive[data-type="past"]');
	if (!summary || (!active && !/arrived at/i.test(summary.innerText))) return;
	const [origin, destination] = summary.querySelectorAll('.flightPageSummaryAirportCode');
	const from = origin?.innerText.trim();
	const to = destination?.innerText.trim();
	const date = calendarDay(
		summary.querySelector('.flightPageSummaryDepartureDay')?.innerText || ''
	);
	if (!date || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return;
	const plane = active?.querySelector('.flightPageActivityLogData.optional')?.innerText.trim();
	const numbers = /^([A-Z0-9]{2}\d{1,4}[A-Z]?)\s+\(([A-Z]{3}\d{1,4}[A-Z]?)\)/i.exec(document.title);
	return {
		// Use the passenger-facing designator when the title explicitly pairs both codes.
		'Flight number':
			numbers && location.pathname.includes('/' + numbers[2] + '/') ? numbers[1] : '',
		Date: date,
		From: from,
		To: to,
		'Aircraft type': /^[A-Z0-9]{3,4}$/.test(plane) ? plane : '',
		'Departure time (local)': clock(
			summary.querySelector('.flightPageSummaryTimes .flightPageSummaryOrigin')?.innerText || ''
		),
		'Arrival time (local)': clock(
			summary.querySelector('.flightPageSummaryTimes .flightPageSummaryDestination')?.innerText ||
				''
		)
	};
}

// Edited by LLM, model GPT-6
function pickRow(channel, flight, day) {
	const fr24 = location.hostname.endsWith('flightradar24.com');
	const detail = !fr24 && detailURL.test(location.origin + location.pathname);
	const panel = document.createElement('div');
	panel.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483647';
	const button = document.createElement('button');
	button.type = 'button';
	button.style.cssText =
		'border:0;border-radius:24px;background:#1748a8;color:white;padding:12px 18px;font:15px sans-serif;cursor:pointer';
	let picking = false;
	button.textContent = detail ? `QQKF · 导入 ${flight}` : `QQKF · 选择 ${flight} ${day}`;
	panel.append(button);
	document.body.append(panel);
	if (!fr24 && !detail && day) showLinks(panel, flight, day);

	// Authored by LLM, model GPT-6
	function send(result) {
		if (!location.pathname.toUpperCase().split('/').includes(flight))
			return alert('航班号已变，请从 QQKF 重新打开。');
		if (!result) return alert('无法识别这条记录，请选择英文版页面中已完成的航班。');
		if (day && result.Date !== day) return alert('日期不一致，请选择 ' + day);
		GM_setValue(channel, result);
		// Authored by LLM, model GPT-6
		setTimeout(() => GM_deleteValue(channel), 30000);
		picking = false;
		button.textContent = '已发送 · 请回 QQKF 核对';
	}
	// Authored by LLM, model GPT-6
	button.onclick = (event) => {
		if (!event.isTrusted) return;
		if (detail) return send(readDetail());
		picking = !picking;
		button.textContent = picking ? '请点选一条航班记录 · 取消' : `QQKF · 选择 ${flight} ${day}`;
	};
	if (detail) return;
	// Read just the row picked by the user, even when a table was rendered after page load.
	// Edited by LLM, model GPT-6
	document.addEventListener(
		'click',
		(event) => {
			if (!picking || !event.isTrusted || event.target === button) return;
			const row = event.target.closest('tr, [role="row"]');
			if (!row) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			send(readRow(row, fr24));
		},
		true
	);
}

// Separate review buttons survive the form reset after saving the first of two flights.
const pending = new Map();
const batchListeners = [];
let showPending;

// Authored by LLM, model GPT-6
function openDetails() {
	const text = prompt('粘贴 1–2 条 FlightAware 航班详情链接，用空格或换行分开。');
	if (!text?.trim()) return;
	const urls = [...new Set(text.trim().split(/\s+/))];
	// Authored by LLM, model GPT-6
	if (urls.length > 2 || !urls.every((url) => detailURL.test(url)))
		return alert('请输入一或两条完整的 FlightAware HTTPS 航班详情链接。');
	if (pending.size && !confirm('清除尚未填入的候选航班？')) return;
	pending.clear();
	showPending();
	for (const id of batchListeners.splice(0)) GM_removeValueChangeListener(id);
	for (const url of urls) {
		const flight = detailURL.exec(url)[1].toUpperCase();
		const key = 'qqkf-' + crypto.randomUUID();
		// Authored by LLM, model GPT-6
		const id = GM_addValueChangeListener(key, (channel, previous, result, remote) => {
			if (!remote || !result) return;
			GM_deleteValue(channel);
			pending.set(url, { ...result, 'Flight number': result['Flight number'] || flight });
			showPending();
		});
		batchListeners.push(id);
		GM_openInTab(`${url}#${key}/${flight}/`, { active: url === urls[0] });
	}
}

// Edited by LLM, model GPT-6
function install() {
	if (!/^\/qqkf\/add\/?$/.test(location.pathname)) return;
	if (document.querySelector('input[data-qqkf]')) return;
	const inputs = {};
	for (const label of document.querySelectorAll('main form label[for]')) {
		if (label.control) inputs[label.textContent.trim()] = label.control;
	}
	const number = inputs['Flight number'];
	if (!number) return;
	number.dataset.qqkf = '1';
	const tools = document.createElement('div');
	number.parentElement.after(tools);
	const status = document.createElement('p');
	status.setAttribute('role', 'status');
	// Authored by LLM, model GPT-6
	function fill(result) {
		for (const field of ['Flight number', 'Date', 'From', 'To']) {
			if (inputs[field].value && result[field] && inputs[field].value !== result[field]) {
				status.textContent = '航班号、日期或机场不同，请先保存当前记录。';
				return;
			}
		}
		for (const [field, value] of Object.entries(result)) {
			const input = inputs[field];
			if (!input || !value || input.value) continue;
			input.value = value;
			input.dispatchEvent(new Event('input', { bubbles: true }));
		}
		status.textContent = '已补全空白项，请核对机场、当地时间和隐私选项后再保存。';
		return true;
	}

	const queue = document.createElement('div');
	// Authored by LLM, model GPT-6
	showPending = () => {
		queue.replaceChildren();
		for (const [url, item] of pending) {
			const use = document.createElement('button');
			use.type = 'button';
			use.className = 'small';
			use.textContent = `${item['Flight number']} · ${item.Date} · ${item.From} → ${item.To}`;
			// Authored by LLM, model GPT-6
			use.onclick = () => {
				if (fill(item)) {
					pending.delete(url);
					showPending();
				}
			};
			queue.append(use);
		}
	};
	showPending();

	// Edited by LLM, model GPT-6
	async function lookup(fr24) {
		const original = number.value;
		const day = inputs.Date.value;
		const match = /^([A-Z0-9]{2}|[A-Z]{3}) ?0*(\d{1,4}[A-Z]?)$/.exec(original.trim().toUpperCase());
		if (!match) return (status.textContent = '请先输入航班号，例如 BA7。');
		let code = match[1];
		if (code.length !== (fr24 ? 2 : 3)) {
			const response = await fetch('/qqkf/data/airlines.json');
			const choices = new Map();
			for (const [iata, icao, name] of await response.json()) {
				if ((fr24 ? icao : iata) === code && iata && icao) choices.set(fr24 ? iata : icao, name);
			}
			const first = choices.keys().next().value;
			if (!first)
				return (status.textContent = fr24 ? '请使用 IATA 航班号。' : '请使用 ICAO 航班号。');
			if (choices.size > 1) {
				let options = '';
				for (const [id, name] of choices) options += `\n${id}  ${name}`;
				code = prompt('请选择航司代码' + options, first)
					?.trim()
					.toUpperCase();
				if (!choices.has(code)) return;
			} else code = first;
		}
		if (!number.isConnected || number.value !== original) return;
		const flight = code + match[2];
		const page = fr24
			? 'https://www.flightradar24.com/data/flights/' + flight.toLowerCase()
			: 'https://www.flightaware.com/live/flight/' + flight + '/history';
		const channel = 'qqkf-' + crypto.randomUUID();
		if (listener !== undefined) GM_removeValueChangeListener(listener);
		// Edited by LLM, model GPT-6
		listener = GM_addValueChangeListener(channel, async (key, previous, result, remote) => {
			if (!remote || !result) return;
			GM_deleteValue(key);
			if (result.From.length === 4 || result.To.length === 4) {
				try {
					const response = await fetch('/qqkf/data/airports.json');
					for (const airport of await response.json()) {
						if (result.From === airport[8]) result.From = airport[0];
						if (result.To === airport[8]) result.To = airport[0];
					}
				} catch {
					return (status.textContent = '机场表不可用，请重试。');
				}
				if (result.From.length !== 3 || result.To.length !== 3)
					return (status.textContent = '无法转换机场代码。');
			}
			if (!number.isConnected || number.value !== original)
				return (status.textContent = '航班号已变，已忽略旧结果。');
			// A route lookup always belongs to the number as originally typed.
			delete result['Flight number'];
			fill(result);
		});
		GM_openInTab(`${page}#${channel}/${flight}/${day}`, { active: true });
		status.textContent =
			day && !fr24
				? '点击匹配日期的详情链接，或在历史表里选一行。'
				: '在历史页点 QQKF，再选择一条记录。';
	}
	for (const name of ['FR24', 'FlightAware', 'FA 链接']) {
		const button = document.createElement('button');
		button.className = 'border small';
		button.type = 'button';
		button.textContent = name;
		// Edited by LLM, model GPT-6
		button.onclick = async () => {
			try {
				if (name === 'FA 链接') openDetails();
				else await lookup(name === 'FR24');
			} catch {
				status.textContent = '无法打开历史页，请检查网络和油猴权限。';
			}
		};
		tools.append(button);
	}
	tools.append(queue, status);
}

let listener;
if (location.hostname === 'usccg.github.io') {
	new MutationObserver(install).observe(document, { childList: true, subtree: true });
	install();
} else {
	const request = /^#(qqkf-[a-f0-9-]{36})\/([A-Z0-9]{3,8})\/(\d{4}-\d\d-\d\d|)$/.exec(
		location.hash
	);
	if (request) {
		// Authored by LLM, model GPT-6
		const start = () => pickRow(request[1], request[2], request[3]);
		if (document.readyState !== 'loading') start();
		else document.addEventListener('DOMContentLoaded', start, { once: true });
	}
}
